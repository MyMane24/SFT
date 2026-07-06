using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Contracts;
using MyMane.API.Data;
using MyMane.API.Models;
using System.IdentityModel.Tokens.Jwt;
using MyMane.API.Services;

namespace MyMane.API.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
public sealed class SiteVisitsController : ControllerBase
{
    private readonly AppDbContext dbContext;
    private readonly ActivityLogService activityLog;

    public SiteVisitsController(AppDbContext dbContext, ActivityLogService activityLog)
    {
        this.dbContext = dbContext;
        this.activityLog = activityLog;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<SiteVisit>>> GetAll(
        [FromQuery] int? fieldAssociateId,
        [FromQuery] string? status,
        [FromQuery] DateTime? dateFrom,
        [FromQuery] DateTime? dateTo,
        CancellationToken ct)
    {
        var query = dbContext.SiteVisits
            .Include(v => v.Property)
            .Include(v => v.Lead)
            .Include(v => v.FieldAssociate)
            .AsNoTracking();

        if (User.IsInRole("FieldAssociate"))
        {
            var uid = GetCurrentUserId();
            query = query.Where(v => v.FieldAssociateId == uid);
        }

        if (fieldAssociateId.HasValue)
            query = query.Where(v => v.FieldAssociateId == fieldAssociateId.Value);

        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<SiteVisitStatus>(status, true, out var vs))
            query = query.Where(v => v.Status == vs);

        if (dateFrom.HasValue)
            query = query.Where(v => v.ScheduledAt >= dateFrom.Value);

        if (dateTo.HasValue)
            query = query.Where(v => v.ScheduledAt <= dateTo.Value);

        var visits = await query.OrderByDescending(v => v.ScheduledAt).ToListAsync(ct);
        return Ok(visits);
    }

    [HttpPost]
    public async Task<ActionResult<SiteVisit>> Create(SiteVisitRequest request, CancellationToken ct)
    {
        var visit = new SiteVisit
        {
            PropertyId = request.PropertyId,
            LeadId = request.LeadId,
            FieldAssociateId = request.FieldAssociateId,
            ScheduledAt = DateTime.SpecifyKind(request.ScheduledAt, DateTimeKind.Utc),
            Remarks = request.Remarks,
            Latitude = request.Latitude,
            Longitude = request.Longitude,
            Status = SiteVisitStatus.Scheduled
        };

        dbContext.SiteVisits.Add(visit);

        if (request.LeadId.HasValue)
        {
            var lead = await dbContext.Leads.FirstOrDefaultAsync(l => l.Id == request.LeadId, ct);
            if (lead is not null && lead.Status < LeadStatus.SiteVisitScheduled)
            {
                lead.Status = LeadStatus.SiteVisitScheduled;
                lead.UpdatedAt = DateTime.UtcNow;
            }
        }

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogAsync(GetCurrentUserId(), $"Scheduled site visit for lead {request.LeadId}", "SiteVisit", visit.Id.ToString(), ct);
        return Ok(visit);
    }

    [HttpPatch("{id:int}/start")]
    public async Task<IActionResult> Start(int id, CancellationToken ct)
    {
        var visit = await dbContext.SiteVisits.FirstOrDefaultAsync(v => v.Id == id, ct);
        if (visit is null) return NotFound();

        visit.Status = SiteVisitStatus.InProgress;
        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogAsync(GetCurrentUserId(), $"Started site visit {id}", "SiteVisit", id.ToString(), ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/complete")]
    public async Task<IActionResult> Complete(int id, SiteVisitCompleteRequest request, CancellationToken ct)
    {
        var visit = await dbContext.SiteVisits.FirstOrDefaultAsync(v => v.Id == id, ct);
        if (visit is null) return NotFound();

        visit.Status = SiteVisitStatus.Completed;
        visit.Remarks = request.Remarks ?? visit.Remarks;
        visit.Latitude = request.Latitude ?? visit.Latitude;
        visit.Longitude = request.Longitude ?? visit.Longitude;
        visit.CompletedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(ct);

        if (visit.LeadId.HasValue)
        {
            var lead = await dbContext.Leads.FirstOrDefaultAsync(l => l.Id == visit.LeadId, ct);
            if (lead is not null)
            {
                lead.Status = LeadStatus.VisitCompleted;
                lead.UpdatedAt = DateTime.UtcNow;
                await dbContext.SaveChangesAsync(ct);
            }
        }

        await activityLog.LogAsync(GetCurrentUserId(), $"Completed site visit {id}", "SiteVisit", id.ToString(), ct);
        return NoContent();
    }

    private int GetCurrentUserId() =>
        int.TryParse(User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out var uid) ? uid : 0;
}