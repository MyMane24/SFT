using Microsoft.AspNetCore.Mvc;
using MyMane_API.Contracts;
using MyMane_API.Models;

namespace MyMane_API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class GMapsController : Controller
    {
        private readonly IGMapsRepository _repo;

        public GMapsController(IGMapsRepository repo)
        {
            _repo = repo;
        }

        [HttpGet]
        public async Task<IActionResult> Get()
        {
            try
            {
                var locations = await _repo.GetAllAsync();
                return Ok(locations);
            }
            catch (Exception)
            {
                return StatusCode(500, new { error = "Internal server error" });
            }
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> Get(int id)
        {
            try
            {
                var location = await _repo.GetByIdAsync(id);
                return location != null ? Ok(location) : NotFound(new { error = "Location not found" });
            }
            catch (Exception)
            {
                return StatusCode(500, new { error = "Internal server error" });
            }
        }

        [HttpPost]
        public async Task<IActionResult> Post([FromBody] GMaps gmaps)
        {
            try
            {
                // Validate coordinates
                if (gmaps.Latitude < -90 || gmaps.Latitude > 90)
                    return BadRequest(new { error = "Latitude must be between -90 and 90" });

                if (gmaps.Longitude < -180 || gmaps.Longitude > 180)
                    return BadRequest(new { error = "Longitude must be between -180 and 180" });

                if (string.IsNullOrWhiteSpace(gmaps.LocationName))
                    return BadRequest(new { error = "Location name is required" });

                var created = await _repo.AddAsync(gmaps);
                return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
            }
            catch (Exception)
            {
                return StatusCode(500, new { error = "Internal server error" });
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Put(int id, [FromBody] GMaps gmaps)
        {
            try
            {
                var updated = await _repo.UpdateAsync(id, gmaps);
                return updated != null ? Ok(updated) : NotFound(new { error = "Location not found" });
            }
            catch (Exception)
            {
                return StatusCode(500, new { error = "Internal server error" });
            }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            try
            {
                var deleted = await _repo.DeleteAsync(id);
                return deleted != null ? Ok(deleted) : NotFound(new { error = "Location not found" });
            }
            catch (Exception)
            {
                return StatusCode(500, new { error = "Internal server error" });
            }
        }
    }
}
