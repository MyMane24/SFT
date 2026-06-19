using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Data;
using MyMane.API.Models;

namespace MyMane.API.Controllers;

[Route("api/preferences")]
[ApiController]
public class PreferencesController : ControllerBase
{
    private readonly AppDbContext _db;

    public PreferencesController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var items = await _db.Preferences.AsNoTracking().ToListAsync();
        return Ok(items);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var item = await _db.Preferences.FindAsync(id);
        if (item == null) return NotFound();
        return Ok(item);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] Preference preference)
    {
        _db.Preferences.Add(preference);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = preference.PreferenceId }, preference);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, [FromBody] Preference preference)
    {
        var existing = await _db.Preferences.FindAsync(id);
        if (existing == null) return NotFound();

        if (id != preference.PreferenceId)
            return BadRequest("ID mismatch.");

        existing.Category = preference.Category;
        existing.Value = preference.Value;
        await _db.SaveChangesAsync();
        return Ok(existing);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var existing = await _db.Preferences.FindAsync(id);
        if (existing == null) return NotFound();

        _db.Preferences.Remove(existing);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
