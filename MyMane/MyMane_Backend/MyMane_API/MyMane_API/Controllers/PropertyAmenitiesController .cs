using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane_API.Contracts;
using MyMane_API.Models;

namespace MyMane_API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class PropertyAmenitiesController : ControllerBase
    {
        private readonly MyManeDbContext _context;

        public PropertyAmenitiesController(MyManeDbContext context)
        {
            _context = context;
        }

        [HttpPost("bulk")]
        public async Task<IActionResult> BulkInsert([FromBody] List<PropertyAmenity> amenities)
        {
            if (amenities == null || !amenities.Any())
                return BadRequest("Amenities list is empty.");

            // Remove nested property objects if they exist (safety)
            foreach (var item in amenities)
            {
                item.Property = null;
                item.Amenity = null;
            }

            _context.Property_Amenities.AddRange(amenities);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Property amenities saved successfully." });
        }
        [HttpGet("{propertyId}")]
        public async Task<IActionResult> GetByPropertyId(int propertyId)
        {
            var amenities = await _context.Property_Amenities
                .Include(pa => pa.Amenity)
                .Where(pa => pa.Property_Id == propertyId)
                .Select(pa => new
                {
                    pa.Property_Id,
                    pa.Amenity_Id,
                    AmenityName = pa.Amenity != null ? pa.Amenity.Name : null
                })
                .ToListAsync();

            if (!amenities.Any())
                return NotFound(new { message = $"No amenities found for Property ID {propertyId}." });

            return Ok(amenities);
        }

        [HttpDelete("byProperty/{propertyId}")]
        public async Task<IActionResult> DeleteByPropertyId(int propertyId)
        {
            var amenities = await _context.Property_Amenities
                .Where(pa => pa.Property_Id == propertyId)
                .ToListAsync();

            if (!amenities.Any())
                return NotFound(new { message = $"No amenities found for Property ID {propertyId}." });

            _context.Property_Amenities.RemoveRange(amenities);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Property amenities deleted successfully." });
        }
    }


}
