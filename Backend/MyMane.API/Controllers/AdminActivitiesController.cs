using System.IdentityModel.Tokens.Jwt;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Data;

namespace MyMane.API.Controllers;

[Route("api/admin/activities")]
[Authorize]
[ApiController]
public partial class AdminActivitiesController : ControllerBase
{
    private readonly AppDbContext _db;

    public AdminActivitiesController(AppDbContext db)
    {
        _db = db;
    }

    [GeneratedRegex(@"site visit #?(\d+)")]
    private static partial Regex SiteVisitIdPattern();

    [HttpGet]
    public async Task<IActionResult> GetRecent([FromQuery] int limit = 10)
    {
        if (limit < 1) limit = 1;
        if (limit > 50) limit = 50;

        var query = _db.LegacyActivityLogs
            .AsNoTracking()
            .Where(a => a.Type == "SiteVisit");

        if (User.IsInRole("FieldAssociate"))
        {
            var uid = GetCurrentUserId();
            query = query.Where(a => a.UserId == uid);
        }

        var logs = await query
            .OrderByDescending(a => a.CreatedAt)
            .Take(limit * 2)
            .ToListAsync();

        var enriched = logs
            .Select(log =>
            {
                int? siteVisitId = null;
                var match = SiteVisitIdPattern().Match(log.Message);
                if (match.Success && int.TryParse(match.Groups[1].Value, out var parsedId))
                    siteVisitId = parsedId;
                return (log, siteVisitId);
            })
            .ToList();

        var visitIds = enriched
            .Where(e => e.siteVisitId.HasValue)
            .Select(e => e.siteVisitId!.Value)
            .Distinct()
            .ToList();

        var visits = visitIds.Count != 0
            ? await _db.SiteVisits
                .AsNoTracking()
                .Include(v => v.Lead)
                .Where(v => visitIds.Contains(v.Id))
                .ToDictionaryAsync(v => v.Id)
            : [];

        var result = enriched
            .Select(e =>
            {
                var visit = e.siteVisitId.HasValue ? visits.GetValueOrDefault(e.siteVisitId.Value) : null;
                var lead = visit?.Lead;

                string eventType = "outcome_submitted";
                var msg = e.log.Message;
                if (msg.Contains("Started"))
                    eventType = "visit_started";
                else if (msg.Contains("Completed"))
                    eventType = "visit_completed";

                return new
                {
                    id = e.log.Id,
                    type = e.log.Type,
                    message = e.log.Message,
                    createdAt = e.log.CreatedAt,
                    userId = e.log.UserId,
                    siteVisitId = e.siteVisitId,
                    leadId = lead?.Id,
                    leadName = lead?.Name,
                    visitStatus = visit != null ? visit.Status.ToString() : null,
                    eventType
                };
            })
            .Where(r => r.siteVisitId.HasValue && r.leadId.HasValue)
            .Take(limit)
            .ToList();

        return Ok(result);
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
