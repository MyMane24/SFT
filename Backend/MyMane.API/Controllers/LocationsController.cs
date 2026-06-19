using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Data;
using MyMane.API.Models;

namespace MyMane.API.Controllers;

[Route("api/locations")]
[ApiController]
public class LocationsController : ControllerBase
{
    private readonly AppDbContext _db;

    public LocationsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var items = await _db.Locations.AsNoTracking().ToListAsync();
        return Ok(items);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var item = await _db.Locations.FindAsync(id);
        if (item == null) return NotFound();
        return Ok(item);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] Location location)
    {
        _db.Locations.Add(location);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = location.Id }, location);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, [FromBody] Location location)
    {
        var existing = await _db.Locations.FindAsync(id);
        if (existing == null) return NotFound();

        existing.AddressLine1 = location.AddressLine1;
        existing.AddressLine2 = location.AddressLine2;
        existing.City = location.City;
        existing.State = location.State;
        existing.PinCode = location.PinCode;
        existing.Country = location.Country;

        await _db.SaveChangesAsync();
        return Ok(existing);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var existing = await _db.Locations.FindAsync(id);
        if (existing == null) return NotFound();

        _db.Locations.Remove(existing);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
