using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Data;
using MyMane.API.Models;
using System.IdentityModel.Tokens.Jwt;

namespace MyMane.API.Controllers;

[Route("api/PropertyRequirements")]
[ApiController]
public class PropertyRequirementsController : ControllerBase
{
    private readonly AppDbContext _db;

    public PropertyRequirementsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetRequirements()
    {
        var requirements = await _db.PropertyRequirements
            .Include(r => r.User)
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new
            {
                r.Id,
                r.UserId,
                ContactName = r.User != null ? r.User.FullName : r.GuestName,
                ContactPhone = r.User != null ? r.User.MobileNumber : r.GuestPhone,
                PropertyType = r.PropertyType.ToString(),
                ListingType = r.ListingType.ToString(),
                r.BHK,
                FoodPreference = r.FoodPreference,
                FloorPreference = r.FloorPreference,
                LoanRequired = r.LoanRequired,
                r.MinArea,
                r.MaxArea,
                r.Location,
                r.MinBudget,
                r.MaxBudget,
                r.LeaseAmount,
                r.Description,
                r.CreatedAt,
                IsFulfilled = r.IsFulfilled,
                r.PlotSize,
                r.PlotLength,
                r.PlotWidth,
                r.AgriValue,
                r.AgriUnit,
                r.LandValue,
                r.LandUnit,
                r.LandSize,
                r.IndustrialUse
            })
            .ToListAsync();

        return Ok(requirements);
    }

    [HttpPost]
    public async Task<IActionResult> PostRequirement([FromBody] PostRequirementRequest dto)
    {
        if (dto.UserId == null || dto.UserId == 0)
        {
            if (string.IsNullOrEmpty(dto.GuestName) || string.IsNullOrEmpty(dto.GuestPhone))
                return BadRequest("Guest users must provide Name and Phone Number.");
        }

        var requirement = new PropertyRequirement
        {
            UserId = (dto.UserId == 0) ? null : dto.UserId,
            GuestName = dto.GuestName,
            GuestPhone = dto.GuestPhone,
            PropertyType = dto.PropertyType,
            ListingType = dto.ListingType,
            BHK = dto.BHK,
            FoodPreference = dto.FoodPreference,
            FloorPreference = dto.FloorPreference,
            LoanRequired = dto.LoanRequired,
            MinArea = dto.MinArea,
            MaxArea = dto.MaxArea,
            Location = dto.Location,
            MinBudget = dto.MinBudget,
            MaxBudget = dto.MaxBudget,
            LeaseAmount = dto.LeaseAmount,
            Description = dto.Description,
            PlotSize = dto.PlotSize,
            PlotLength = dto.PlotLength,
            PlotWidth = dto.PlotWidth,
            AgriValue = dto.AgriValue,
            AgriUnit = dto.AgriUnit,
            LandValue = dto.LandValue,
            LandUnit = dto.LandUnit,
            LandSize = dto.LandSize,
            IndustrialUse = dto.IndustrialUse,
            CreatedAt = DateTime.UtcNow,
            IsFulfilled = false
        };

        _db.PropertyRequirements.Add(requirement);
        await _db.SaveChangesAsync();

        return Ok(new { message = "Requirement posted successfully!", id = requirement.Id });
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteRequirement(int id)
    {
        var req = await _db.PropertyRequirements.FindAsync(id);
        if (req == null) return NotFound();

        _db.PropertyRequirements.Remove(req);
        await _db.SaveChangesAsync();
        return Ok(new { message = "Requirement deleted successfully" });
    }

    [HttpPut("{id}/status")]
    public async Task<IActionResult> ToggleStatus(int id)
    {
        var req = await _db.PropertyRequirements.FindAsync(id);
        if (req == null) return NotFound();

        req.IsFulfilled = !req.IsFulfilled;
        await _db.SaveChangesAsync();

        return Ok(new { message = "Status updated", isFulfilled = req.IsFulfilled });
    }

    [Authorize]
    [HttpPut("{id}/link-user")]
    public async Task<IActionResult> LinkUser(int id)
    {
        var userIdClaim = User.Claims.FirstOrDefault(c => c.Type == JwtRegisteredClaimNames.Sub);
        if (userIdClaim == null || !int.TryParse(userIdClaim.Value, out var userId))
            return Unauthorized();

        var req = await _db.PropertyRequirements.FindAsync(id);
        if (req == null) return NotFound();

        req.UserId = userId;
        req.GuestName = null;
        req.GuestPhone = null;
        await _db.SaveChangesAsync();

        return Ok(new { message = "Requirement linked to your account!", id = req.Id });
    }

    public sealed class PostRequirementRequest
    {
        public int? UserId { get; set; }
        public string? GuestName { get; set; }
        public string? GuestPhone { get; set; }
        public PropertyTypeName PropertyType { get; set; }
        public ListingTypeName ListingType { get; set; }
        public string? BHK { get; set; }
        public string? FoodPreference { get; set; }
        public string? FloorPreference { get; set; }
        public string? LoanRequired { get; set; }
        public decimal? MinArea { get; set; }
        public decimal? MaxArea { get; set; }
        public string Location { get; set; } = string.Empty;
        public decimal MinBudget { get; set; }
        public decimal MaxBudget { get; set; }
        public decimal? LeaseAmount { get; set; }
        public string? Description { get; set; }
        public string? PlotSize { get; set; }
        public decimal? PlotLength { get; set; }
        public decimal? PlotWidth { get; set; }
        public decimal? AgriValue { get; set; }
        public string? AgriUnit { get; set; }
        public decimal? LandValue { get; set; }
        public string? LandUnit { get; set; }
        public string? LandSize { get; set; }
        public bool? IndustrialUse { get; set; }
    }
}
