using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane_API.Models;

namespace MyMane_API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class PropertyPreferencesController : ControllerBase
    {
        private readonly MyManeDbContext _context;

        public PropertyPreferencesController(MyManeDbContext context)
        {
            _context = context;
        }

        [HttpPost("bulk")]
        public async Task<IActionResult> BulkInsert([FromBody] List<PropertyPreference> preferences)
        {
            if (preferences == null || !preferences.Any())
                return BadRequest("Preferences list is empty.");

            foreach (var item in preferences)
            {
                item.Property = null;
                item.Preference = null;
            }

            _context.Property_Preferences.AddRange(preferences);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Property preferences saved successfully." });
        }
        [HttpGet("{propertyId}")]
        public async Task<IActionResult> GetByPropertyId(int propertyId)
        {
            var preferences = await _context.Property_Preferences
                .Include(pp => pp.Preference)
                .Where(pp => pp.Property_Id == propertyId)
                .Select(pp => new PropertyPreferenceDTO
                {
                    Property_Id = pp.Property_Id,
                    PreferenceId = pp.PreferenceId,
                    PreferenceName = pp.Preference != null ? pp.Preference.Value : null,
                    Category= pp.Preference != null ? pp.Preference.Category : default
                })
                .ToListAsync();

            if (!preferences.Any())
                return NotFound(new { message = $"No preferences found for Property ID {propertyId}." });

            return Ok(preferences);
        }

        [HttpDelete("byProperty/{propertyId}")]
        public async Task<IActionResult> DeleteByPropertyId(int propertyId)
        {
            var preferences = await _context.Property_Preferences
                .Where(pp => pp.Property_Id == propertyId)
                .ToListAsync();

            if (!preferences.Any())
                return NotFound(new { message = $"No preferences found for Property ID {propertyId}." });

            _context.Property_Preferences.RemoveRange(preferences);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Property preferences deleted successfully." });
        }

    }

}
