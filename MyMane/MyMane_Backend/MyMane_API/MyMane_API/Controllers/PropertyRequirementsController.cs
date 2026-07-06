using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane_API.Models;
using MyMane_API.Models.DTOs;
using System.IdentityModel.Tokens.Jwt;

namespace MyMane_API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class PropertyRequirementsController : ControllerBase
    {
        private readonly MyManeDbContext _context;

        public PropertyRequirementsController(MyManeDbContext context)
        {
            _context = context;
        }

        // --- NEW: Get All Requirements (Admin) ---
        [HttpGet]
        public async Task<IActionResult> GetRequirements()
        {
            var requirements = await _context.Property_Requirements
                .Include(r => r.User)
                .OrderByDescending(r => r.Created_At)
                .Select(r => new
                {
                    r.Id,
                    r.User_Id,
                    ContactName = r.User != null ? (r.User.Firstname + " " + r.User.Lastname) : r.Guest_Name,
                    ContactPhone = r.User != null ? r.User.Phone : r.Guest_Phone,
                    r.Property_Type,
                    r.Listing_Type,
                    r.BHK,
                    r.Food_Preference,
                    r.Floor_Preference,
                    r.Loan_Required,
                    r.Min_Area,
                    r.Max_Area,
                    r.Location,
                    r.Min_Budget,
                    r.Max_Budget,
                    r.Lease_Amount,
                    r.Description,
                    r.Created_At,
                    r.Is_Fulfilled,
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

        // --- NEW: Delete Requirement ---
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteRequirement(int id)
        {
            var req = await _context.Property_Requirements.FindAsync(id);
            if (req == null) return NotFound();

            _context.Property_Requirements.Remove(req);
            await _context.SaveChangesAsync();
            return Ok(new { message = "Requirement deleted successfully" });
        }

        [HttpPost]
        public async Task<IActionResult> PostRequirement([FromBody] PostRequirementDTO dto)
        {
            // ... (Keep existing Post logic unchanged)
            if (dto.User_Id == null || dto.User_Id == 0)
            {
                if (string.IsNullOrEmpty(dto.Guest_Name) || string.IsNullOrEmpty(dto.Guest_Phone))
                {
                    return BadRequest("Guest users must provide Name and Phone Number.");
                }
            }

            var requirement = new PropertyRequirement
            {
                User_Id = (dto.User_Id == 0) ? null : dto.User_Id,
                Guest_Name = dto.Guest_Name,
                Guest_Phone = dto.Guest_Phone,
                Property_Type = dto.Property_Type,
                Listing_Type = dto.Listing_Type,
                BHK = dto.BHK,
                Food_Preference = dto.Food_Preference,
                Floor_Preference = dto.Floor_Preference,
                Loan_Required = dto.Loan_Required,
                Min_Area = dto.Min_Area,
                Max_Area = dto.Max_Area,
                Location = dto.Location,
                Min_Budget = dto.Min_Budget,
                Max_Budget = dto.Max_Budget,
                Lease_Amount = dto.Lease_Amount,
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
                Created_At = DateTime.UtcNow,
                Is_Fulfilled = false
            };

            _context.Property_Requirements.Add(requirement);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Requirement posted successfully!", id = requirement.Id });
        }

        [HttpPut("{id}/status")]
        public async Task<IActionResult> ToggleStatus(int id)
        {
            var req = await _context.Property_Requirements.FindAsync(id);
            if (req == null) return NotFound();

            // Toggle the boolean
            req.Is_Fulfilled = !req.Is_Fulfilled;

            await _context.SaveChangesAsync();
            return Ok(new { message = "Status updated", isFulfilled = req.Is_Fulfilled });
        }

        [Authorize]
        [HttpPut("{id}/link-user")]
        public async Task<IActionResult> LinkUser(int id)
        {
            var userIdClaim = User.Claims.FirstOrDefault(c => c.Type == JwtRegisteredClaimNames.Sub);
            if (userIdClaim == null || !int.TryParse(userIdClaim.Value, out var userId))
                return Unauthorized();

            var req = await _context.Property_Requirements.FindAsync(id);
            if (req == null) return NotFound();

            req.User_Id = userId;
            req.Guest_Name = null;
            req.Guest_Phone = null;
            await _context.SaveChangesAsync();

            return Ok(new { message = "Requirement linked to your account!", id = req.Id });
        }
    }
}