using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Contracts;
using MyMane.API.Data;
using MyMane.API.Helpers;
using MyMane.API.Models;
using System.Security.Claims;
using System.Text;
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
    private readonly WhatsAppService whatsAppService;

    public SiteVisitsController(AppDbContext dbContext, ActivityLogService activityLog, IActivityLogger legacyLogger, WhatsAppService whatsAppService)
    {
        this.dbContext = dbContext;
        this.activityLog = activityLog;
        this.legacyLogger = legacyLogger;
        this.whatsAppService = whatsAppService;
    }

    [HttpGet]
    // [Authorize(Roles = "Founder,CRS")]
    public async Task<ActionResult> GetAll(
        [FromQuery] int? page,
        [FromQuery] int? pageSize,
        [FromQuery] string? search,
        [FromQuery] string? sortBy,
        [FromQuery] string? sortDir,
        [FromQuery] int? fieldAssociateId,
        [FromQuery] int? leadId,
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

        var currentUserId = GetCurrentUserId();
        if (IsFieldExecutive())
            query = query.Where(v => v.FieldAssociateId == currentUserId);
        else if (fieldAssociateId.HasValue)
            query = query.Where(v => v.FieldAssociateId == fieldAssociateId.Value);

        if (leadId.HasValue)
            query = query.Where(v => v.LeadId == leadId.Value);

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
    // [Authorize(Roles = "Founder,CRS")]
    public async Task<ActionResult<SiteVisit>> Assign(SiteVisitAssignRequest request, CancellationToken ct)
    {
        if (IsFieldExecutive())
            return Forbid();

        // Validate lead
        var lead = await dbContext.Leads.FirstOrDefaultAsync(l => l.Id == request.LeadId, ct);
        if (lead is null)
            return BadRequest("Lead not found.");

        // Validate FieldAssociate exists and has the Field Executive role
        var fieldAssociate = await dbContext.Users
            .Include(u => u.Role)
            .FirstOrDefaultAsync(u => u.Id == request.FieldAssociateId, ct);
        if (fieldAssociate is null)
            return BadRequest("Assigned user not found.");
        if (fieldAssociate.Role?.Name != "Field Executive")
            return BadRequest("Only Field Executive users can be assigned to site visits.");

        // Validate PropertyIds: optional, max 3 unique
        var existingProperties = new List<Property>();
        if (request.PropertyIds is not null && request.PropertyIds.Count > 0)
        {
            if (request.PropertyIds.Count > 3)
                return BadRequest("Cannot assign more than 3 properties.");

            var distinctIds = request.PropertyIds.Distinct().ToList();
            if (distinctIds.Count != request.PropertyIds.Count)
                return BadRequest("Duplicate property IDs are not allowed.");

            existingProperties = await dbContext.Properties
                .Where(p => distinctIds.Contains(p.Id))
                .ToListAsync(ct);
            if (existingProperties.Count != distinctIds.Count)
            {
                var missing = distinctIds.Except(existingProperties.Select(p => p.Id)).ToList();
                return BadRequest($"Properties not found: {string.Join(", ", missing)}");
            }
        }

        // Normalise: if Kind is Unspecified, treat as local (India) time and convert to UTC
        var scheduledUtc = request.ScheduledAt.Kind == DateTimeKind.Unspecified
            ? DateTime.SpecifyKind(request.ScheduledAt, DateTimeKind.Local).ToUniversalTime()
            : request.ScheduledAt.ToUniversalTime();
        if (scheduledUtc < DateTime.UtcNow.Date)
        {
            return BadRequest("Cannot assign a visit to a past date.");
        }

        var assignerId = GetCurrentUserId();

        var visit = new SiteVisit
        {
            LeadId = request.LeadId,
            FieldAssociateId = request.FieldAssociateId,
            ScheduledAt = scheduledUtc,
            DurationMinutes = Math.Clamp(request.DurationMinutes, 15, 240),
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

        await SendSchedulingNotificationsAsync(lead, fieldAssociate, visit, ct);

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

        if (visit.Status != SiteVisitStatus.Assigned)
            return BadRequest("Only assigned visits can be started.");

        if (!CanManageVisit(visit))
            return Forbid();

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

        if (visit.Status != SiteVisitStatus.InProgress && visit.Status != SiteVisitStatus.Assigned && visit.Status != SiteVisitStatus.Scheduled)
            return BadRequest("Only active visits (Assigned/Scheduled/InProgress) can be completed.");

        if (!CanManageVisit(visit))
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

    [HttpPost("{id:int}/feedback")]
    public async Task<IActionResult> SubmitFeedback(int id, SiteVisitFeedbackRequest request, CancellationToken ct)
    {
        var uid = GetCurrentUserId();
        var visit = await dbContext.SiteVisits.FirstOrDefaultAsync(v => v.Id == id, ct);
        if (visit is null) return NotFound();

        if (!CanManageVisit(visit))
            return Forbid();

        if (request.Rating is not null && (request.Rating < 1 || request.Rating > 5))
            return BadRequest("Rating must be between 1 and 5.");

        visit.ClientReaction = request.Reaction;
        visit.Feedback = request.Feedback;
        visit.ClientRating = request.Rating;
        visit.FeedbackSubmittedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogAsync(uid, $"Submitted client feedback for site visit #{id}", "SiteVisit", id.ToString(), ct);
        await legacyLogger.LogAsync("SiteVisit", $"Submitted client feedback for site visit #{id}", uid, null);

        return NoContent();
    }

    [HttpGet("{id:int}/outcome")]
    // [Authorize(Roles = "Founder,CRS")]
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

            if (!CanManageVisit(visit))
                return Forbid();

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

    [HttpPatch("{id:int}/reschedule")]
    // [Authorize(Roles = "Founder,CRS")]
    public async Task<IActionResult> Reschedule(int id, SiteVisitRescheduleRequest request, CancellationToken ct)
    {
        var uid = GetCurrentUserId();
        var visit = await dbContext.SiteVisits.FirstOrDefaultAsync(v => v.Id == id, ct);
        if (visit is null) return NotFound();

        if (visit.Status == SiteVisitStatus.Completed || visit.Status == SiteVisitStatus.Cancelled)
            return BadRequest("Cannot reschedule a completed or cancelled visit.");

        if (!CanManageVisit(visit))
            return Forbid();

        var newScheduledUtc = request.NewScheduledAt.Kind == DateTimeKind.Unspecified
            ? DateTime.SpecifyKind(request.NewScheduledAt, DateTimeKind.Local).ToUniversalTime()
            : request.NewScheduledAt.ToUniversalTime();

        if (newScheduledUtc < DateTime.UtcNow)
            return BadRequest("Cannot reschedule to a past date.");

        // Check field associate availability
        var duration = request.NewDurationMinutes ?? visit.DurationMinutes;
        var hasConflict = await dbContext.SiteVisits
            .AnyAsync(v =>
                v.Id != id &&
                v.FieldAssociateId == visit.FieldAssociateId &&
                v.Status != SiteVisitStatus.Cancelled &&
                v.ScheduledAt < newScheduledUtc.AddMinutes(duration) &&
                v.ScheduledAt.AddMinutes(v.DurationMinutes) > newScheduledUtc, ct);

        if (hasConflict)
            return BadRequest("The field associate already has a visit scheduled during this time slot.");

        visit.ScheduledAt = newScheduledUtc;
        visit.DurationMinutes = Math.Clamp(duration, 15, 240);
        visit.Status = SiteVisitStatus.Assigned;

        await dbContext.SaveChangesAsync(ct);

        if (visit.LeadId.HasValue)
        {
            await activityLog.LogAsync(uid, $"Rescheduled site visit #{id} to {newScheduledUtc:yyyy-MM-dd HH:mm} UTC", "SiteVisit", id.ToString(), ct);
        }

        return NoContent();
    }

    [HttpPatch("{id:int}/cancel")]
    // [Authorize(Roles = "Founder,CRS")]
    public async Task<IActionResult> Cancel(int id, SiteVisitCancelRequest request, CancellationToken ct)
    {
        var uid = GetCurrentUserId();
        var visit = await dbContext.SiteVisits.FirstOrDefaultAsync(v => v.Id == id, ct);
        if (visit is null) return NotFound();

        if (visit.Status == SiteVisitStatus.Completed || visit.Status == SiteVisitStatus.Cancelled)
            return BadRequest("Visit is already completed or cancelled.");

        if (!CanManageVisit(visit))
            return Forbid();

        visit.Status = SiteVisitStatus.Cancelled;
        visit.CancelledAt = DateTime.UtcNow;
        visit.CancellationReason = request.CancellationReason;

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogAsync(uid, $"Cancelled site visit #{id}: {request.CancellationReason}", "SiteVisit", id.ToString(), ct);
        await legacyLogger.LogAsync("SiteVisit", $"Cancelled site visit #{id}", uid, null);

        return NoContent();
    }

    [HttpGet("calendar")]
    // [Authorize(Roles = "Founder,CRS")]
    public async Task<ActionResult> GetCalendar(
        [FromQuery] DateTime? month,
        [FromQuery] int? fieldAssociateId,
        CancellationToken ct)
    {
        var targetMonth = month ?? DateTime.UtcNow;
        var startOfMonth = new DateTime(targetMonth.Year, targetMonth.Month, 1, 0, 0, 0, DateTimeKind.Utc);
        var endOfMonth = startOfMonth.AddMonths(1).AddDays(-1).AddHours(23).AddMinutes(59);

        var query = dbContext.SiteVisits
            .Include(v => v.Lead)
            .Include(v => v.FieldAssociate)
            .Include(v => v.SiteVisitProperties)
                .ThenInclude(svp => svp.Property)
            .Where(v => v.ScheduledAt >= startOfMonth && v.ScheduledAt <= endOfMonth)
            .Where(v => v.Status != SiteVisitStatus.Cancelled)
            .AsNoTracking();

        var currentUserId = GetCurrentUserId();
        if (IsFieldExecutive())
            query = query.Where(v => v.FieldAssociateId == currentUserId);
        else if (fieldAssociateId.HasValue)
            query = query.Where(v => v.FieldAssociateId == fieldAssociateId.Value);

        var visits = await query.OrderBy(v => v.ScheduledAt).ToListAsync(ct);

        return Ok(visits);
    }

    [HttpGet("availability")]
    // [Authorize(Roles = "Founder,CRS")]
    public async Task<ActionResult> GetAvailability(
        [FromQuery] int fieldAssociateId,
        [FromQuery] DateTime date,
        CancellationToken ct)
    {
        if (IsFieldExecutive())
            fieldAssociateId = GetCurrentUserId();

        var dayStart = new DateTime(date.Year, date.Month, date.Day, 0, 0, 0, DateTimeKind.Utc);
        var dayEnd = dayStart.AddDays(1);

        var existingVisits = await dbContext.SiteVisits
            .Where(v =>
                v.FieldAssociateId == fieldAssociateId &&
                v.Status != SiteVisitStatus.Cancelled &&
                v.ScheduledAt >= dayStart &&
                v.ScheduledAt < dayEnd)
            .OrderBy(v => v.ScheduledAt)
            .Select(v => new
            {
                v.Id,
                v.ScheduledAt,
                v.DurationMinutes,
                v.Status,
                LeadName = v.Lead != null ? v.Lead.Name : null
            })
            .ToListAsync(ct);

        // Generate available 1-hour slots from 9 AM to 7 PM (IST → UTC: 03:30 to 13:30)
        var slots = new List<object>();
        for (var hour = 9; hour < 19; hour++)
        {
            var slotStart = new DateTime(date.Year, date.Month, date.Day, hour, 0, 0, DateTimeKind.Utc);
            var slotEnd = slotStart.AddHours(1);

            var isBooked = existingVisits.Any(v =>
                v.ScheduledAt < slotEnd &&
                v.ScheduledAt.AddMinutes(v.DurationMinutes) > slotStart);

            slots.Add(new
            {
                hour,
                label = $"{hour:D2}:00 - {hour + 1:D2}:00",
                available = !isBooked
            });
        }

        return Ok(new { date = date.Date, fieldAssociateId, existingVisits, slots });
    }

    [HttpGet("{id:int}/ics")]
    // [Authorize(Roles = "Founder,CRS")]
    public async Task<IActionResult> DownloadIcs(int id, CancellationToken ct)
    {
        var visit = await dbContext.SiteVisits
            .Include(v => v.Lead)
            .Include(v => v.FieldAssociate)
            .Include(v => v.SiteVisitProperties)
                .ThenInclude(svp => svp.Property)
            .FirstOrDefaultAsync(v => v.Id == id, ct);

        if (visit is null) return NotFound();

        if (!CanManageVisit(visit))
            return Forbid();

        var dtStart = visit.ScheduledAt.ToString("yyyyMMddTHHmmssZ");
        var dtEnd = visit.ScheduledAt.AddMinutes(visit.DurationMinutes).ToString("yyyyMMddTHHmmssZ");
        var now = DateTime.UtcNow.ToString("yyyyMMddTHHmmssZ");

        var leadName = visit.Lead?.Name ?? "Unknown";
        var associateName = visit.FieldAssociate?.FullName ?? "Unassigned";
        var location = visit.MeetingPoint ?? "";
        var propertyNames = visit.SiteVisitProperties
            .Where(svp => svp.Property != null)
            .Select(svp => svp.Property!.PropertyCode)
            .ToList();
        var summary = $"Site Visit: {leadName}";
        var description = $"Lead: {leadName}\\nField Associate: {associateName}\\nProperties: {string.Join(", ", propertyNames)}";

        var ics = $""""
BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//MyMane CRM//Site Visit//EN
BEGIN:VEVENT
UID:sitevisit-{visit.Id}@mymane.com
DTSTAMP:{now}
DTSTART:{dtStart}
DTEND:{dtEnd}
SUMMARY:{summary}
DESCRIPTION:{description}
LOCATION:{location}
STATUS:CONFIRMED
END:VEVENT
END:VCALENDAR
"""";

        var bytes = Encoding.UTF8.GetBytes(ics);
        return File(bytes, "text/calendar", $"site-visit-{visit.Id}.ics");
    }

    private int GetCurrentUserId() =>
        int.Parse(User.FindFirstValue(System.Security.Claims.ClaimTypes.NameIdentifier)
                  ?? User.FindFirstValue("sub")
                  ?? "1");

    private bool IsFieldExecutive() =>
        User.FindFirstValue(System.Security.Claims.ClaimTypes.Role) == "Field Executive";

    private bool CanManageVisit(SiteVisit visit) =>
        !IsFieldExecutive() || visit.FieldAssociateId == GetCurrentUserId();

    private static TimeZoneInfo GetIstTimeZone()
    {
        try { return TimeZoneInfo.FindSystemTimeZoneById("India Standard Time"); }
        catch { return TimeZoneInfo.FindSystemTimeZoneById("Asia/Kolkata"); }
    }

    private static string FormatIst(DateTime utc)
    {
        var ist = TimeZoneInfo.ConvertTimeFromUtc(utc, GetIstTimeZone());
        return ist.ToString("dd MMM yyyy, hh:mm tt");
    }

    private const string VisitMapLink = "https://maps.app.goo.gl/yRRVRW6nAAmeAyu56";

    private async Task SendSchedulingNotificationsAsync(Lead lead, AppUser fieldAssociate, SiteVisit visit, CancellationToken ct)
    {
        var location = string.IsNullOrWhiteSpace(visit.MeetingPoint) ? "SF Towers" : visit.MeetingPoint;
        var when = FormatIst(visit.ScheduledAt);
        var mapLink = VisitMapLink;

        var leadPhone = PhoneNormalizer.Normalize(lead.MobileNumber);
        var execPhone = PhoneNormalizer.Normalize(fieldAssociate.MobileNumber);

        await SendLeadNotificationAsync(leadPhone, when, mapLink, ct);
        await SendExecNotificationAsync(execPhone, when, mapLink, fieldAssociate.Id, ct);
    }

    private async Task SendLeadNotificationAsync(string phone, string when, string mapLink, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(phone) || phone.Length < 12) return;
        try
        {
            var waMessageId = await whatsAppService.SendTemplateWithTextParamsAsync(phone, "sendmessage_lead", "en", new[] { ("date_time", when), ("location", mapLink) });
            await LogOutgoingAsync(phone, "template", "Site visit scheduled (template: sendmessage_lead)", waMessageId, null, ct);
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[SiteVisit] Template 'sendmessage_lead' failed for {phone}: {ex.Message}. Falling back to text.");
            await SendAndLogAsync(phone, $"Your site visit has been scheduled at {when} at {mapLink}.", null, ct);
        }
    }

    private async Task SendExecNotificationAsync(string phone, string when, string mapLink, int userId, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(phone) || phone.Length < 12) return;
        try
        {
            var waMessageId = await whatsAppService.SendTemplateWithTextParamsAsync(phone, "sendmessage_fe", "en", new[] { ("date_time", when), ("location", mapLink) });
            await LogOutgoingAsync(phone, "template", "Site visit assignment (template: sendmessage_fe)", waMessageId, userId, ct);
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[SiteVisit] Template 'sendmessage_fe' failed for {phone}: {ex.Message}. Falling back to text.");
            await SendAndLogAsync(phone, $"You have been assigned to the site visit at {when} at {mapLink}.", userId, ct);
        }
    }

    private async Task LogOutgoingAsync(string phone, string messageType, string messageBody, string waMessageId, int? userId, CancellationToken ct)
    {
        dbContext.WhatsAppMessages.Add(new WhatsAppMessage
        {
            PhoneNumber = phone,
            Direction = "OUT",
            MessageType = messageType,
            MessageBody = messageBody,
            WaMessageId = waMessageId,
            UserId = userId,
            CreatedAt = DateTime.UtcNow
        });
        await dbContext.SaveChangesAsync(ct);
    }

    private async Task SendAndLogAsync(string phone, string message, int? userId, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(phone) || phone.Length < 12) return;
        try
        {
            var waMessageId = await whatsAppService.SendTextMessageAsync(phone, message);
            dbContext.WhatsAppMessages.Add(new WhatsAppMessage
            {
                PhoneNumber = phone,
                Direction = "OUT",
                MessageType = "text",
                MessageBody = message,
                WaMessageId = waMessageId,
                UserId = userId,
                CreatedAt = DateTime.UtcNow
            });
            await dbContext.SaveChangesAsync(ct);
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[SiteVisit] WhatsApp notification failed for {phone}: {ex.Message}");
        }
    }
}