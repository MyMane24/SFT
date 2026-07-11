using System.IdentityModel.Tokens.Jwt;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Data;

namespace MyMane.API.Controllers;

[Route("api/admin/activities")]
[Authorize]
[ApiController]
public class AdminActivitiesController : ControllerBase
{
    private readonly AppDbContext _db;

    public AdminActivitiesController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetRecent([FromQuery] int limit = 10)
    {
        if (limit < 1) limit = 1;
        if (limit > 50) limit = 50;

        var query = _db.LegacyActivityLogs
            .AsNoTracking()
            .Where(a => a.Type != "WhatsApp" || !a.IsRead);

        // Field Associates see only their own activity
        if (User.IsInRole("FieldAssociate"))
        {
            var uid = GetCurrentUserId();
            query = query.Where(a => a.UserId == uid);
        }

        var logs = await query
            .OrderByDescending(a => a.CreatedAt)
            .Take(limit)
            .Select(a => new
            {
                id = a.Id,
                type = a.Type,
                message = a.Message,
                createdAt = a.CreatedAt,
                userId = a.UserId,
                propertyId = a.PropertyId,
                phone = a.PhoneNumber,
                isRead = a.IsRead
            })
            .ToListAsync();

        return Ok(logs);
    }

    private int GetCurrentUserId() =>
        int.TryParse(User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out var uid) ? uid : 0;

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteOne(int id)
    {
        var log = await _db.LegacyActivityLogs.FindAsync(id);
        if (log == null) return NotFound();

        _db.LegacyActivityLogs.Remove(log);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("clear")]
    public async Task<IActionResult> ClearAll()
    {
        var logs = await _db.LegacyActivityLogs.ToListAsync();
        if (logs.Count == 0) return NoContent();

        _db.LegacyActivityLogs.RemoveRange(logs);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
