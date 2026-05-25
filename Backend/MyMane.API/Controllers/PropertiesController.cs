using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Contracts;
using MyMane.API.Data;
using MyMane.API.Models;
using System.IdentityModel.Tokens.Jwt;
using MyMane.API.Services;

namespace MyMane.API.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
public sealed class PropertiesController : ControllerBase
{
    private readonly AppDbContext dbContext;
    private readonly ActivityLogService activityLog;

    public PropertiesController(AppDbContext dbContext, ActivityLogService activityLog)
    {
        this.dbContext = dbContext;
        this.activityLog = activityLog;
    }

    private bool IsFieldAssociate => User.IsInRole("FieldAssociate");
    private bool IsOpsHead => User.IsInRole("OpsHead");

    [HttpGet]
    public async Task<ActionResult<IEnumerable<object>>> GetAll(
        [FromQuery] string? search,
        [FromQuery] string? status,
        [FromQuery] string? type,
        [FromQuery] string? locality,
        [FromQuery] decimal? priceMin,
        [FromQuery] decimal? priceMax,
        CancellationToken ct)
    {
        var query = dbContext.Properties.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(p =>
                p.PropertyCode.ToLower().Contains(term) ||
                p.Locality.ToLower().Contains(term) ||
                p.OwnerName.ToLower().Contains(term) ||
                (p.Description != null && p.Description.ToLower().Contains(term)));
        }

        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<PropertyStatus>(status, true, out var ps))
            query = query.Where(p => p.Status == ps);

        if (!string.IsNullOrWhiteSpace(type))
            query = query.Where(p => p.Type == type);

        if (!string.IsNullOrWhiteSpace(locality))
            query = query.Where(p => p.Locality.ToLower().Contains(locality.ToLower()));

        if (priceMin.HasValue)
            query = query.Where(p => p.Price >= priceMin.Value);

        if (priceMax.HasValue)
            query = query.Where(p => p.Price <= priceMax.Value);

        var properties = await query.OrderByDescending(p => p.CreatedAt).ToListAsync(ct);

        var result = properties.Select(p => new
        {
            p.Id,
            p.PropertyCode,
            p.OwnerName,
            OwnerMobile = IsFieldAssociate ? MaskMobile(p.OwnerMobile) : p.OwnerMobile,
            p.Type,
            p.Locality,
            p.Price,
            p.Bedrooms,
            p.AreaSqFt,
            p.Description,
            ExactAddress = IsFieldAssociate ? null : p.ExactAddress,
            p.Latitude,
            p.Longitude,
            p.UrgencyScore,
            p.IsPublished,
            p.Status,
            p.CreatedAt,
            p.UpdatedAt
        });

        return Ok(result);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<object>> GetById(int id, CancellationToken ct)
    {
        var p = await dbContext.Properties.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, ct);
        if (p is null) return NotFound();

        return Ok(new
        {
            p.Id,
            p.PropertyCode,
            p.OwnerName,
            OwnerMobile = IsFieldAssociate ? MaskMobile(p.OwnerMobile) : p.OwnerMobile,
            p.Type,
            p.Locality,
            p.Price,
            p.Bedrooms,
            p.AreaSqFt,
            p.Description,
            ExactAddress = IsFieldAssociate ? null : p.ExactAddress,
            p.Latitude,
            p.Longitude,
            p.UrgencyScore,
            p.IsPublished,
            p.Status,
            p.CreatedAt,
            p.UpdatedAt
        });
    }

    [HttpPost]
    public async Task<ActionResult<Property>> Create(PropertyRequest request, CancellationToken ct)
    {
        var property = new Property
        {
            PropertyCode = $"P-{DateTime.UtcNow:yyyyMMddHHmmssfff}",
            OwnerName = request.OwnerName,
            OwnerMobile = request.OwnerMobile,
            Type = request.Type,
            Locality = request.Locality,
            Price = request.Price,
            Bedrooms = request.Bedrooms,
            AreaSqFt = request.AreaSqFt,
            Description = request.Description,
            ExactAddress = request.ExactAddress,
            Latitude = request.Latitude,
            Longitude = request.Longitude,
            UrgencyScore = request.UrgencyScore,
            Status = PropertyStatus.Draft,
            IsPublished = false
        };

        dbContext.Properties.Add(property);
        await dbContext.SaveChangesAsync(ct);

        await activityLog.LogAsync(GetCurrentUserId(), $"Created property '{property.PropertyCode}'", "Property", property.Id.ToString(), ct);
        return CreatedAtAction(nameof(GetById), new { id = property.Id }, property);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, PropertyRequest request, CancellationToken ct)
    {
        var property = await dbContext.Properties.FirstOrDefaultAsync(p => p.Id == id, ct);
        if (property is null) return NotFound();

        property.OwnerName = request.OwnerName;
        property.OwnerMobile = request.OwnerMobile;
        property.Type = request.Type;
        property.Locality = request.Locality;
        property.Price = request.Price;
        property.Bedrooms = request.Bedrooms;
        property.AreaSqFt = request.AreaSqFt;
        property.Description = request.Description;
        property.ExactAddress = request.ExactAddress;
        property.Latitude = request.Latitude;
        property.Longitude = request.Longitude;
        property.UrgencyScore = request.UrgencyScore;
        property.UpdatedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogAsync(GetCurrentUserId(), $"Updated property '{property.PropertyCode}'", "Property", id.ToString(), ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/publish")]
    [Authorize(Roles = "OpsHead")]
    public async Task<IActionResult> Publish(int id, CancellationToken ct)
    {
        var property = await dbContext.Properties.FirstOrDefaultAsync(p => p.Id == id, ct);
        if (property is null) return NotFound();

        property.IsPublished = true;
        property.Status = PropertyStatus.Published;
        property.UpdatedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogAsync(GetCurrentUserId(), $"Published property '{property.PropertyCode}'", "Property", id.ToString(), ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/verify")]
    [Authorize(Roles = "DocumentationTeam")]
    public async Task<IActionResult> Verify(int id, CancellationToken ct)
    {
        var property = await dbContext.Properties.FirstOrDefaultAsync(p => p.Id == id, ct);
        if (property is null) return NotFound();

        property.Status = PropertyStatus.Verified;
        property.VerifiedById = GetCurrentUserId();
        property.VerifiedAt = DateTime.UtcNow;
        property.UpdatedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogAsync(GetCurrentUserId(), $"Verified property '{property.PropertyCode}'", "Property", id.ToString(), ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/status")]
    [Authorize(Roles = "OpsHead")]
    public async Task<IActionResult> UpdateStatus(int id, PropertyStatusRequest request, CancellationToken ct)
    {
        var property = await dbContext.Properties.FirstOrDefaultAsync(p => p.Id == id, ct);
        if (property is null) return NotFound();

        if (Enum.TryParse<PropertyStatus>(request.Status, true, out var status))
            property.Status = status;

        property.IsPublished = request.IsPublished;
        property.UpdatedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogAsync(GetCurrentUserId(), $"Updated property '{property.PropertyCode}' status to {request.Status}", "Property", id.ToString(), ct);
        return NoContent();
    }

    private static string MaskMobile(string mobile)
    {
        if (string.IsNullOrEmpty(mobile) || mobile.Length < 6) return mobile;
        return mobile[..2] + "****" + mobile[^2..];
    }

    private int GetCurrentUserId() =>
        int.TryParse(User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out var uid) ? uid : 0;
}