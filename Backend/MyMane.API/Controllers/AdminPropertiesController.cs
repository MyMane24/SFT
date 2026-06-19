using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Data;
using MyMane.API.Models;
using MyMane.API.Services.Public;

namespace MyMane.API.Controllers;

[Route("api/admin/properties")]
[Authorize]
[ApiController]
public class AdminPropertiesController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly NotificationService _notificationService;

    public AdminPropertiesController(AppDbContext db, NotificationService notificationService)
    {
        _db = db;
        _notificationService = notificationService;
    }

    public sealed class RejectPropertyRequest
    {
        public string? Reason { get; set; }
    }

    [HttpGet]
    public async Task<IActionResult> GetProperties([FromQuery] PublicPropertyStatus? status = null)
    {
        var query = _db.PublicProperties
            .Include(p => p.PropertyType)
            .Include(p => p.ListingType)
            .AsNoTracking();

        if (status.HasValue)
            query = query.Where(p => p.Status == status.Value);

        var properties = await query.ToListAsync();

        var result = properties.Select(p => new
        {
            p.Id,
            OwnerId = p.OwnerId,
            PropertyType = p.PropertyType?.Name.ToString() ?? "Unknown",
            ListingType = p.ListingType?.Name.ToString() ?? "Unknown",
            p.Status,
            p.IsFeatured,
            p.CreatedAt
        });

        return Ok(result);
    }

    [HttpPut("{id}/approve")]
    public async Task<IActionResult> ApproveProperty(int id)
    {
        var property = await _db.PublicProperties.FindAsync(id);
        if (property == null)
            return NotFound("Property not found");

        if (property.Status == PublicPropertyStatus.Approved)
            return BadRequest("Property is already approved");

        property.Status = PublicPropertyStatus.Approved;
        await _db.SaveChangesAsync();

        if (property.OwnerId.HasValue)
        {
            await _notificationService.CreateNotificationAsync(
                property.OwnerId.Value,
                "Success",
                "Your property listing has been approved and is now live for users to see.",
                property.Id,
                "Property Approved!"
            );
        }

        return Ok(new { message = "Property approved successfully" });
    }

    [HttpPut("{id}/reject")]
    public async Task<IActionResult> RejectProperty(int id, [FromBody] RejectPropertyRequest? request)
    {
        var property = await _db.PublicProperties.FindAsync(id);
        if (property == null)
            return NotFound("Property not found");

        if (property.Status == PublicPropertyStatus.Rejected)
            return BadRequest("Property is already rejected");

        var wasApproved = property.Status == PublicPropertyStatus.Approved;
        property.Status = PublicPropertyStatus.Rejected;
        await _db.SaveChangesAsync();

        if (wasApproved)
            await RemoveSavedItemsForProperty(id);

        if (property.OwnerId.HasValue)
        {
            var reason = request?.Reason?.Trim();
            var message = string.IsNullOrWhiteSpace(reason)
                ? "Your property listing was rejected. Please contact support or check details."
                : $"Your property listing was rejected. Reason: {reason}";

            await _notificationService.CreateNotificationAsync(
                property.OwnerId.Value,
                "Alert",
                message,
                property.Id,
                "Property Rejected"
            );
        }

        return Ok(new { message = "Property rejected successfully" });
    }

    [HttpPut("{id}/sold")]
    public async Task<IActionResult> MarkPropertySold(int id)
    {
        var property = await _db.PublicProperties.FindAsync(id);
        if (property == null)
            return NotFound("Property not found");

        if (property.Status == PublicPropertyStatus.Sold)
            return BadRequest("Property is already marked as sold");

        if (property.Status != PublicPropertyStatus.Approved)
            return BadRequest("Only approved properties can be marked as sold");

        property.Status = PublicPropertyStatus.Sold;
        await _db.SaveChangesAsync();

        await RemoveSavedItemsForProperty(id);

        if (property.OwnerId.HasValue)
        {
            await _notificationService.CreateNotificationAsync(
                property.OwnerId.Value,
                "Info",
                "Your property listing has been marked as sold and removed from public listings.",
                property.Id,
                "Property Marked as Sold"
            );
        }

        return Ok(new { message = "Property marked as sold successfully" });
    }

    [HttpPut("{id}/featured")]
    public async Task<IActionResult> ToggleFeatured(int id)
    {
        var property = await _db.PublicProperties.FindAsync(id);
        if (property == null)
            return NotFound("Property not found");

        property.IsFeatured = !property.IsFeatured;
        await _db.SaveChangesAsync();

        var status = property.IsFeatured ? "added to" : "removed from";
        return Ok(new { message = $"Property {status} featured listings", isFeatured = property.IsFeatured });
    }

    [HttpGet("featured")]
    public async Task<IActionResult> GetFeaturedProperties()
    {
        var properties = await _db.PublicProperties
            .Include(p => p.PropertyType)
            .Include(p => p.ListingType)
            .Where(p => p.IsFeatured)
            .ToListAsync();

        var result = properties.Select(p => new
        {
            p.Id,
            OwnerId = p.OwnerId,
            PropertyType = p.PropertyType?.Name.ToString() ?? "Unknown",
            ListingType = p.ListingType?.Name.ToString() ?? "Unknown",
            p.Status,
            p.IsFeatured,
            p.CreatedAt
        });

        return Ok(result);
    }

    private async Task RemoveSavedItemsForProperty(int propertyId)
    {
        var items = await _db.SavedItems
            .Where(si => si.PropertyId == propertyId)
            .ToListAsync();
        if (items.Count == 0) return;
        _db.SavedItems.RemoveRange(items);
        await _db.SaveChangesAsync();
    }
}
