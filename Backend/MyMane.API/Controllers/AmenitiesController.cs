using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Data;
using MyMane.API.Models;

namespace MyMane.API.Controllers;

[Route("api/amenities")]
[ApiController]
public class AmenitiesController : ControllerBase
{
    private readonly AppDbContext _db;

    public AmenitiesController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var items = await _db.Amenities.AsNoTracking().ToListAsync();
        return Ok(items);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var item = await _db.Amenities.FindAsync(id);
        if (item == null) return NotFound();
        return Ok(item);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] Amenity amenity)
    {
        _db.Amenities.Add(amenity);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = amenity.Id }, amenity);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, [FromBody] Amenity amenity)
    {
        var existing = await _db.Amenities.FindAsync(id);
        if (existing == null) return NotFound();

        existing.Name = amenity.Name;
        await _db.SaveChangesAsync();
        return Ok(existing);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var existing = await _db.Amenities.FindAsync(id);
        if (existing == null) return NotFound();

        _db.Amenities.Remove(existing);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
