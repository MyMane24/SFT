using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Contracts;
using MyMane.API.Data;
using MyMane.API.Models;
using MyMane.API.Services;
using System.Security.Claims;

namespace MyMane.API.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
public sealed class LeadsController : ControllerBase
{
    private readonly AppDbContext dbContext;
    private readonly ActivityLogService activityLog;

    public LeadsController(AppDbContext dbContext, ActivityLogService activityLog)
    {
        this.dbContext = dbContext;
        this.activityLog = activityLog;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<Lead>>> GetAll(
        [FromQuery] string? search,
        [FromQuery] string? status,
        [FromQuery] string? sourceChannel,
        [FromQuery] int? assignedToUserId,
        [FromQuery] DateTime? followUpFrom,
        [FromQuery] DateTime? followUpTo,
        [FromQuery] bool? hasFollowUp,
        [FromQuery] string? leadType,
        [FromQuery] string? quality,
        CancellationToken ct)
    {
        var query = dbContext.Leads
            .Include(l => l.AssignedToUser)
            .AsNoTracking();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(l =>
                l.Name.ToLower().Contains(term) ||
                l.MobileNumber.Contains(term) ||
                (l.LeadNumber != null && l.LeadNumber.ToLower().Contains(term)) ||
                (l.City != null && l.City.ToLower().Contains(term)));
        }

        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<LeadStatus>(status, true, out var parsedStatus))
            query = query.Where(l => l.Status == parsedStatus);

        if (!string.IsNullOrWhiteSpace(sourceChannel))
            query = query.Where(l => l.SourceChannel != null && l.SourceChannel == sourceChannel);

        if (assignedToUserId.HasValue)
            query = query.Where(l => l.AssignedToUserId == assignedToUserId.Value);

        if (followUpFrom.HasValue)
            query = query.Where(l => l.FollowUpDate >= followUpFrom.Value);

        if (followUpTo.HasValue)
            query = query.Where(l => l.FollowUpDate <= followUpTo.Value);

        if (hasFollowUp == true)
            query = query.Where(l => l.FollowUpDate != null);

        if (!string.IsNullOrWhiteSpace(leadType) && Enum.TryParse<LeadType>(leadType, true, out var lt))
            query = query.Where(l => l.LeadType == lt);

        if (!string.IsNullOrWhiteSpace(quality) && Enum.TryParse<LeadQuality>(quality, true, out var lq))
            query = query.Where(l => l.Quality == lq);

        var leads = await query.OrderByDescending(l => l.CreatedAt).ToListAsync(ct);
        return Ok(leads);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<Lead>> GetById(int id, CancellationToken ct)
    {
        var lead = await dbContext.Leads
            .Include(l => l.AssignedToUser)
            .Include(l => l.SiteVisits)
            .Include(l => l.Payments)
            .AsNoTracking()
            .FirstOrDefaultAsync(l => l.Id == id, ct);
        return lead is null ? NotFound() : Ok(lead);
    }

    [HttpPost]
    public async Task<ActionResult<Lead>> Create(LeadRequest request, CancellationToken ct)
    {
        var lead = new Lead
        {
            LeadNumber = $"L-{DateTime.UtcNow:yyyyMMddHHmmssfff}",
            Name = request.Name,
            MobileNumber = request.MobileNumber,
            Email = request.Email,
            City = request.City,
            Budget = request.Budget,
            RequirementType = request.RequirementType,
            LeadType = request.LeadType,
            Quality = request.Quality,
            SourceChannel = request.SourceChannel,
            CampaignId = request.CampaignId,
            AdSource = request.AdSource,
            UtmData = request.UtmData,
            Notes = request.Notes,
            WizardData = request.WizardData,
            Status = LeadStatus.NewLead
        };

        dbContext.Leads.Add(lead);
        await dbContext.SaveChangesAsync(ct);

        dbContext.Payments.Add(new Payment
        {
            LeadId = lead.Id,
            Amount = 300m,
            CreditsGranted = 0,
            Status = PaymentStatus.Pending,
            ExpiresAt = DateTime.UtcNow.AddDays(7)
        });
        await dbContext.SaveChangesAsync(ct);

        var userId = GetCurrentUserId();
        await activityLog.LogForLeadAsync(GetCurrentUserId(), lead.Id, $"Created lead '{lead.Name}'", ct);

        return CreatedAtAction(nameof(GetById), new { id = lead.Id }, lead);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, LeadRequest request, CancellationToken ct)
    {
        var lead = await dbContext.Leads.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (lead is null) return NotFound();

        lead.Name = request.Name;
        lead.MobileNumber = request.MobileNumber;
        lead.Email = request.Email;
        lead.City = request.City;
        lead.Budget = request.Budget;
        lead.RequirementType = request.RequirementType;
        lead.LeadType = request.LeadType;
        lead.Quality = request.Quality;
        lead.SourceChannel = request.SourceChannel;
        lead.CampaignId = request.CampaignId;
        lead.AdSource = request.AdSource;
        lead.UtmData = request.UtmData;
        lead.Notes = request.Notes;
        lead.WizardData = request.WizardData;
        lead.UpdatedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogForLeadAsync(GetCurrentUserId(), id, $"Updated lead '{lead.Name}'", ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> UpdateStatus(int id, LeadStatusRequest request, CancellationToken ct)
    {
        var lead = await dbContext.Leads.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (lead is null) return NotFound();

        lead.Status = request.Status;
        lead.UpdatedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogForLeadAsync(GetCurrentUserId(), id, $"Updated lead '{lead.Name}' status to {request.Status}", ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/assign")]
    // [Authorize(Roles = "Founder,CRS")]
    public async Task<IActionResult> Assign(int id, LeadAssignRequest request, CancellationToken ct)
    {
        var lead = await dbContext.Leads.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (lead is null) return NotFound();

        lead.AssignedToUserId = request.AssignedToUserId;
        lead.UpdatedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogForLeadAsync(GetCurrentUserId(), id, $"Assigned lead '{lead.Name}' to user {request.AssignedToUserId}", ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/notes")]
    // [Authorize(Roles = "Founder,CRS")]
    public async Task<IActionResult> UpdateNotes(int id, LeadNotesRequest request, CancellationToken ct)
    {
        var lead = await dbContext.Leads.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (lead is null) return NotFound();

        var timestamp = DateTime.UtcNow.ToString("dd MMM yyyy, HH:mm");
        var newNote = $"[{timestamp}] {request.Notes}";
        lead.Notes = string.IsNullOrWhiteSpace(lead.Notes)
            ? newNote
            : $"{newNote}\n---\n{lead.Notes}";
        if (lead.Notes.Length > 2000) lead.Notes = lead.Notes.Substring(0, 2000);
        lead.UpdatedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogForLeadAsync(GetCurrentUserId(), id, $"Added note to lead '{lead.Name}': {request.Notes?.Substring(0, Math.Min(request.Notes?.Length ?? 0, 100))}", ct);
        return NoContent();
    }

    [HttpGet("{id:int}/follow-ups")]
    public async Task<IActionResult> GetFollowUps(int id, CancellationToken ct)
    {
        var lead = await dbContext.Leads.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (lead is null) return NotFound();

        var followUps = await dbContext.FollowUps
            .Where(f => f.LeadId == id)
            .OrderByDescending(f => f.CreatedAt)
            .Select(f => new
            {
                f.Id,
                f.ScheduledFor,
                f.CompletedAt,
                f.Outcome,
                f.Notes,
                f.CreatedAt,
                ScheduledBy = f.ScheduledByUser != null ? f.ScheduledByUser.FullName : null,
            })
            .ToListAsync(ct);

        return Ok(followUps);
    }

    [HttpGet("{id:int}/activities")]
    public async Task<IActionResult> GetActivities(int id, CancellationToken ct)
    {
        var lead = await dbContext.Leads.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (lead is null) return NotFound();

        var activities = await dbContext.ActivityLogs
            .Where(a => a.LeadId == id)
            .OrderByDescending(a => a.Timestamp)
            .Take(100)
            .Select(a => new
            {
                a.Id,
                a.Action,
                a.EntityType,
                a.EntityId,
                a.Timestamp,
                UserName = a.User != null ? a.User.FullName : null
            })
            .ToListAsync(ct);

        return Ok(activities);
    }

    [HttpPatch("{id:int}/follow-up")]
    public async Task<IActionResult> SetFollowUp(int id, LeadFollowUpRequest request, CancellationToken ct)
    {
        var lead = await dbContext.Leads.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (lead is null) return NotFound();

        var userId = GetCurrentUserId();

        // If clearing follow-up, mark any pending follow-ups as Rescheduled
        if (request.FollowUpDate == null)
        {
            var pendingFus = await dbContext.FollowUps
                .Where(f => f.LeadId == id && f.Outcome == FollowUpOutcome.Pending)
                .ToListAsync(ct);
            foreach (var fu in pendingFus)
            {
                fu.Outcome = FollowUpOutcome.Rescheduled;
                fu.CompletedAt = DateTime.UtcNow;
            }
        }

        lead.FollowUpDate = request.FollowUpDate;
        lead.UpdatedAt = DateTime.UtcNow;

        // Create a new FollowUp record if scheduling
        if (request.FollowUpDate.HasValue)
        {
            dbContext.FollowUps.Add(new FollowUp
            {
                LeadId = id,
                ScheduledByUserId = userId,
                ScheduledFor = request.FollowUpDate.Value,
                Outcome = FollowUpOutcome.Pending,
            });
        }

        await dbContext.SaveChangesAsync(ct);
        var dateStr = request.FollowUpDate?.ToString("yyyy-MM-dd") ?? "none";
        await activityLog.LogForLeadAsync(userId, id, $"Scheduled follow-up for lead '{lead.Name}' to {dateStr}", ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/follow-up/{followUpId:int}/complete")]
    public async Task<IActionResult> CompleteFollowUp(int id, int followUpId, CompleteFollowUpRequest request, CancellationToken ct)
    {
        var lead = await dbContext.Leads.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (lead is null) return NotFound();

        var followUp = await dbContext.FollowUps.FirstOrDefaultAsync(f => f.Id == followUpId && f.LeadId == id, ct);
        if (followUp is null) return NotFound();

        followUp.Outcome = request.Outcome;
        followUp.CompletedAt = DateTime.UtcNow;
        followUp.Notes = request.Notes;

        // If rescheduled, create a new pending follow-up
        if (request.Outcome == FollowUpOutcome.Rescheduled && request.NextScheduledFor.HasValue)
        {
            lead.FollowUpDate = request.NextScheduledFor.Value;
            dbContext.FollowUps.Add(new FollowUp
            {
                LeadId = id,
                ScheduledByUserId = GetCurrentUserId(),
                ScheduledFor = request.NextScheduledFor.Value,
                Outcome = FollowUpOutcome.Pending,
            });
        }
        else if (request.Outcome != FollowUpOutcome.Rescheduled)
        {
            // For Called/NoAnswer, clear the FollowUpDate on lead (next follow-up needs to be scheduled)
            lead.FollowUpDate = null;
        }

        lead.UpdatedAt = DateTime.UtcNow;
        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogForLeadAsync(GetCurrentUserId(), id, $"Completed follow-up for lead '{lead.Name}': {request.Outcome}{(string.IsNullOrEmpty(request.Notes) ? "" : $" — {request.Notes}")}", ct);
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var lead = await dbContext.Leads.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (lead is null) return NotFound();

        // Remove related records first
        var siteVisits = await dbContext.SiteVisits.Where(sv => sv.LeadId == id).ToListAsync(ct);
        dbContext.SiteVisits.RemoveRange(siteVisits);

        var payments = await dbContext.Payments.Where(p => p.LeadId == id).ToListAsync(ct);
        dbContext.Payments.RemoveRange(payments);

        var followUps = await dbContext.FollowUps.Where(f => f.LeadId == id).ToListAsync(ct);
        dbContext.FollowUps.RemoveRange(followUps);

        dbContext.Leads.Remove(lead);
        await dbContext.SaveChangesAsync(ct);

        await activityLog.LogForLeadAsync(GetCurrentUserId(), id, $"Deleted lead '{lead.Name}'", ct);
        return NoContent();
    }

    private int GetCurrentUserId() =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)
                  ?? User.FindFirstValue("sub")
                  ?? "1");
}
