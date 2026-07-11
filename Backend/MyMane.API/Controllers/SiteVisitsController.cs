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
    [Authorize(Roles = "OpsHead,Founder,CRS,SalesAssociate,FieldAssociate")]
    public async Task<ActionResult<IEnumerable<SiteVisit>>> GetAll(
        [FromQuery] int? fieldAssociateId,
        [FromQuery] string? status,
        [FromQuery] DateTime? dateFrom,
        [FromQuery] DateTime? dateTo,
        CancellationToken ct)
    {
        var query = dbContext.SiteVisits
            .Include(v => v.SiteVisitProperties)
                .ThenInclude(svp => svp.Property)
            .Include(v => v.Lead)
            .Include(v => v.FieldAssociate)
            .Include(v => v.AssignedBy)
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

    [HttpPost("assign")]
    [Authorize(Roles = "OpsHead,Founder,CRS,SalesAssociate")]
    public async Task<ActionResult<SiteVisit>> Assign(SiteVisitAssignRequest request, CancellationToken ct)
    {
        // Validate lead
        var lead = await dbContext.Leads.FirstOrDefaultAsync(l => l.Id == request.LeadId, ct);
        if (lead is null)
            return BadRequest("Lead not found.");

        // Validate FieldAssociate exists and has correct role
        var fieldAssociate = await dbContext.Users
            .Include(u => u.Role)
            .FirstOrDefaultAsync(u => u.Id == request.FieldAssociateId, ct);
        if (fieldAssociate is null || fieldAssociate.Role?.Name != "FieldAssociate")
            return BadRequest("Assigned user must be a FieldAssociate.");

        // Validate 1-3 unique PropertyIds
        if (request.PropertyIds is null || request.PropertyIds.Count == 0 || request.PropertyIds.Count > 3)
            return BadRequest("Must provide between 1 and 3 property IDs.");

        var distinctIds = request.PropertyIds.Distinct().ToList();
        if (distinctIds.Count != request.PropertyIds.Count)
            return BadRequest("Duplicate property IDs are not allowed.");

        // Validate all properties exist
        var existingProperties = await dbContext.Properties
            .Where(p => distinctIds.Contains(p.Id))
            .ToListAsync(ct);
        if (existingProperties.Count != distinctIds.Count)
        {
            var missing = distinctIds.Except(existingProperties.Select(p => p.Id)).ToList();
            return BadRequest($"Properties not found: {string.Join(", ", missing)}");
        }

        // Validate scheduling is not in the past
        if (request.ScheduledAt < DateTime.UtcNow)
        {
            return BadRequest("Cannot assign a visit to a past date.");
        }

        var assignerId = GetCurrentUserId();

        var visit = new SiteVisit
        {
            LeadId = request.LeadId,
            FieldAssociateId = request.FieldAssociateId,
            ScheduledAt = DateTime.SpecifyKind(request.ScheduledAt, DateTimeKind.Utc),
            MeetingPoint = request.MeetingPoint,
            AssignedById = assignerId,
            AssignedAt = DateTime.UtcNow,
            Remarks = request.Remarks,
            Status = SiteVisitStatus.Assigned
        };

        foreach (var prop in existingProperties)
        {
            visit.SiteVisitProperties.Add(new SiteVisitProperty
            {
                PropertyId = prop.Id
            });
        }

        dbContext.SiteVisits.Add(visit);

        if (lead.Status < LeadStatus.SiteVisitScheduled)
        {
            lead.Status = LeadStatus.SiteVisitScheduled;
            lead.UpdatedAt = DateTime.UtcNow;
        }

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogAsync(assignerId, $"Assigned site visit to {fieldAssociate.FullName} for lead {request.LeadId}", "SiteVisit", visit.Id.ToString(), ct);

        // Reload with includes
        var created = await dbContext.SiteVisits
            .Include(v => v.SiteVisitProperties)
                .ThenInclude(svp => svp.Property)
            .Include(v => v.Lead)
            .Include(v => v.FieldAssociate)
            .Include(v => v.AssignedBy)
            .FirstAsync(v => v.Id == visit.Id, ct);

        return Ok(created);
    }

    [HttpPatch("{id:int}/start")]
    public async Task<IActionResult> Start(int id, CancellationToken ct)
    {
        var uid = GetCurrentUserId();
        var visit = await dbContext.SiteVisits.FirstOrDefaultAsync(v => v.Id == id, ct);
        if (visit is null) return NotFound();

        if (User.IsInRole("FieldAssociate") && visit.FieldAssociateId != uid)
            return Forbid();

        if (visit.Status != SiteVisitStatus.Assigned)
            return BadRequest("Only assigned visits can be started.");

        visit.Status = SiteVisitStatus.InProgress;
        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogAsync(uid, $"Started site visit {id}", "SiteVisit", id.ToString(), ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/complete")]
    public async Task<IActionResult> Complete(int id, SiteVisitCompleteRequest request, CancellationToken ct)
    {
        var uid = GetCurrentUserId();
        var visit = await dbContext.SiteVisits.FirstOrDefaultAsync(v => v.Id == id, ct);
        if (visit is null) return NotFound();

        if (visit.Status != SiteVisitStatus.InProgress)
            return BadRequest("Only in-progress visits can be completed.");

        if (User.IsInRole("FieldAssociate") && visit.FieldAssociateId != uid)
            return Forbid();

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

        await activityLog.LogAsync(uid, $"Completed site visit {id}", "SiteVisit", id.ToString(), ct);
        return NoContent();
    }

    [HttpGet("{id:int}/outcome")]
    [Authorize(Roles = "OpsHead,Founder,CRS,SalesAssociate")]
    public async Task<ActionResult> GetOutcome(int id, CancellationToken ct)
    {
        try
        {
            var visit = await dbContext.SiteVisits
                .Include(v => v.Lead)
                .Include(v => v.FieldAssociate)
                .Include(v => v.AssignedBy)
                .Include(v => v.SiteVisitProperties)
                    .ThenInclude(svp => svp.Property)
                .AsNoTracking()
                .FirstOrDefaultAsync(v => v.Id == id, ct);

            if (visit is null) return NotFound();

            var propertyIds = visit.SiteVisitProperties
                .Select(svp => svp.PropertyId)
                .Where(pid => pid > 0)
                .ToList();

            List<Media> media = [];
            if (propertyIds.Count > 0)
            {
                var allMedia = await dbContext.Media
                    .Where(m => m.PropertyId.HasValue && propertyIds.Contains(m.PropertyId.Value))
                    .OrderByDescending(m => m.IsPrimary)
                    .ThenByDescending(m => m.UploadedAt)
                    .ToListAsync(ct);
                media = allMedia.Where(m => m.MediaType == MediaType.Image).ToList();
            }

            var result = new { visit, media };
            return Ok(result);
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { error = ex.Message, type = ex.GetType().Name });
        }
    }

    private int GetCurrentUserId() =>
        int.TryParse(User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out var uid) ? uid : 0;
}