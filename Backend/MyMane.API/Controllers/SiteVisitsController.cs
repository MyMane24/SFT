using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Contracts;
using MyMane.API.Data;
using MyMane.API.Models;
using System.IdentityModel.Tokens.Jwt;
using MyMane.API.Services;
using MyMane.API.Services.Public;

namespace MyMane.API.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
public sealed class SiteVisitsController : ControllerBase
{
    private readonly AppDbContext dbContext;
    private readonly ActivityLogService activityLog;
    private readonly IActivityLogger legacyLogger;

    public SiteVisitsController(AppDbContext dbContext, ActivityLogService activityLog, IActivityLogger legacyLogger)
    {
        this.dbContext = dbContext;
        this.activityLog = activityLog;
        this.legacyLogger = legacyLogger;
    }

    [HttpGet]
    [Authorize(Roles = "OpsHead,Founder,CRS,SalesAssociate,FieldAssociate")]
    public async Task<ActionResult> GetAll(
        [FromQuery] int? page,
        [FromQuery] int? pageSize,
        [FromQuery] string? search,
        [FromQuery] string? sortBy,
        [FromQuery] string? sortDir,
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

        // Capture the query before the status filter to compute cross-status counts
        var countsQuery = query;

        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<SiteVisitStatus>(status, true, out var vs))
            query = query.Where(v => v.Status == vs);

        if (dateFrom.HasValue)
        {
            query = query.Where(v => v.ScheduledAt >= dateFrom.Value);
            countsQuery = countsQuery.Where(v => v.ScheduledAt >= dateFrom.Value);
        }

        if (dateTo.HasValue)
        {
            query = query.Where(v => v.ScheduledAt <= dateTo.Value);
            countsQuery = countsQuery.Where(v => v.ScheduledAt <= dateTo.Value);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(v =>
                (v.Lead != null && v.Lead.Name.ToLower().Contains(term)) ||
                (v.Lead != null && v.Lead.MobileNumber.Contains(term)) ||
                (v.FieldAssociate != null && v.FieldAssociate.FullName.ToLower().Contains(term)) ||
                (v.MeetingPoint != null && v.MeetingPoint.ToLower().Contains(term)) ||
                (v.Remarks != null && v.Remarks.ToLower().Contains(term)));
        }

        var ordered = sortBy?.ToLowerInvariant() switch
        {
            "scheduledat" => sortDir == "asc" ? query.OrderBy(v => v.ScheduledAt) : query.OrderByDescending(v => v.ScheduledAt),
            "status" => sortDir == "asc" ? query.OrderBy(v => v.Status) : query.OrderByDescending(v => v.Status),
            _ => query.OrderByDescending(v => v.ScheduledAt)
        };

        if (!page.HasValue && !pageSize.HasValue)
        {
            var all = await ordered.ToListAsync(ct);
            return Ok(all);
        }

        var effectivePage = Math.Max(1, page ?? 1);
        var effectivePageSize = Math.Clamp(pageSize ?? 20, 1, 100);

        var totalCount = await ordered.CountAsync(ct);
        var visits = await ordered
            .Skip((effectivePage - 1) * effectivePageSize)
            .Take(effectivePageSize)
            .ToListAsync(ct);

        // Compute counts per status for tab badges (respecting filters except status)
        var statusCountList = await countsQuery
            .GroupBy(v => v.Status)
            .Select(g => new { Status = (int)g.Key, Count = g.Count() })
            .ToListAsync(ct);
        var statusCounts = statusCountList.ToDictionary(g => g.Status, g => g.Count);

        return Ok(new
        {
            totalCount,
            page = effectivePage,
            pageSize = effectivePageSize,
            statusCounts,
            visits
        });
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
        // Normalise: if Kind is Unspecified, treat as local (India) time and convert to UTC
        var scheduledUtc = request.ScheduledAt.Kind == DateTimeKind.Unspecified
            ? DateTime.SpecifyKind(request.ScheduledAt, DateTimeKind.Local).ToUniversalTime()
            : request.ScheduledAt.ToUniversalTime();
        if (scheduledUtc < DateTime.UtcNow)
        {
            return BadRequest("Cannot assign a visit to a past date.");
        }

        var assignerId = GetCurrentUserId();

        var visit = new SiteVisit
        {
            LeadId = request.LeadId,
            FieldAssociateId = request.FieldAssociateId,
            ScheduledAt = scheduledUtc,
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
        await activityLog.LogAsync(assignerId, $"Assigned site visit #{visit.Id} to {fieldAssociate.FullName} for lead {request.LeadId}", "SiteVisit", visit.Id.ToString(), ct);
        await legacyLogger.LogAsync("SiteVisit", $"Assigned site visit #{visit.Id} to {fieldAssociate.FullName} for lead {request.LeadId}", assignerId, null);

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
        await activityLog.LogAsync(uid, $"Started site visit #{id}", "SiteVisit", id.ToString(), ct);
        await legacyLogger.LogAsync("SiteVisit", $"Started site visit #{id}", uid, null);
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

        await activityLog.LogAsync(uid, $"Completed site visit #{id}", "SiteVisit", id.ToString(), ct);
        await legacyLogger.LogAsync("SiteVisit", $"Completed site visit #{id}", uid, null);
        return NoContent();
    }

    [HttpGet("{id:int}/outcome")]
    [Authorize(Roles = "OpsHead,Founder,CRS,SalesAssociate")]
    public async Task<ActionResult> GetOutcome(int id, CancellationToken ct)
    {
        Console.WriteLine($"[MyMane Backend Log] GetOutcome called for visitId: {id}");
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

            if (visit is null)
            {
                Console.WriteLine($"[MyMane Backend Log] GetOutcome: Visit {id} not found.");
                return NotFound();
            }

            var propertyIds = visit.SiteVisitProperties
                .Select(svp => svp.PropertyId)
                .Where(pid => pid > 0)
                .ToList();

            Console.WriteLine($"[MyMane Backend Log] GetOutcome: Visit {id} has {propertyIds.Count} CRM property IDs: [{string.Join(", ", propertyIds)}]");

            List<Media> media = [];
            if (propertyIds.Count > 0)
            {
                var allMedia = await dbContext.Media
                    .Where(m => m.PropertyId.HasValue && propertyIds.Contains(m.PropertyId.Value))
                    .OrderByDescending(m => m.IsPrimary)
                    .ThenByDescending(m => m.UploadedAt)
                    .ToListAsync(ct);
                Console.WriteLine($"[MyMane Backend Log] GetOutcome: Found {allMedia.Count} total media records for visit {id}");
                media = allMedia.Where(m => m.MediaType == MediaType.Image).ToList();
                Console.WriteLine($"[MyMane Backend Log] GetOutcome: {media.Count} image media records after filtering");
            }

            var result = new { visit, media };
            Console.WriteLine($"[MyMane Backend Log] GetOutcome: Returning visit {id} with {media.Count} media items.");
            return Ok(result);
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[MyMane Backend Log] GetOutcome error for visit {id}: {ex.Message}");
            return StatusCode(500, new { error = ex.Message, type = ex.GetType().Name });
        }
    }

    private int GetCurrentUserId() =>
        int.TryParse(User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out var uid) ? uid : 0;
}