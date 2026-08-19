using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Data;
using MyMane.API.Models;

namespace MyMane.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class DashboardController : ControllerBase
{
    private readonly AppDbContext dbContext;

    public DashboardController(AppDbContext dbContext)
    {
        this.dbContext = dbContext;
    }

    [HttpGet("summary")]
    public async Task<IActionResult> Summary(CancellationToken ct)
    {
        var totalLeads = await dbContext.Leads.CountAsync(ct);
        var activeLeads = await dbContext.Leads.CountAsync(l =>
            l.Status >= LeadStatus.NewLead && l.Status <= LeadStatus.PaymentPending, ct);
        var newLeadsToday = await dbContext.Leads.CountAsync(l =>
            l.CreatedAt >= DateTime.UtcNow.Date, ct);
        var totalProperties = await dbContext.Properties.CountAsync(ct);
        var publishedProperties = await dbContext.Properties.CountAsync(p => p.IsPublished, ct);
        var paidLeads = await dbContext.Leads.CountAsync(l => l.Status == LeadStatus.Paid, ct);
        var closedLeads = await dbContext.Leads.CountAsync(l => l.Status == LeadStatus.Closed, ct);
        var lostLeads = await dbContext.Leads.CountAsync(l => l.Status == LeadStatus.Lost, ct);
        var activeVisits = await dbContext.SiteVisits.CountAsync(v =>
            v.Status == SiteVisitStatus.Scheduled || v.Status == SiteVisitStatus.Assigned, ct);
        var visitsToday = await dbContext.SiteVisits.CountAsync(v =>
            v.ScheduledAt >= DateTime.UtcNow.Date && v.ScheduledAt < DateTime.UtcNow.Date.AddDays(1), ct);
        var visitCompletionRate = await dbContext.SiteVisits.AnyAsync(ct)
            ? (double)await dbContext.SiteVisits.CountAsync(v => v.Status == SiteVisitStatus.Completed, ct)
              / await dbContext.SiteVisits.CountAsync(ct) * 100
            : 0;
        var revenue = await dbContext.Payments
            .Where(p => p.Status == PaymentStatus.Paid)
            .SumAsync(p => (decimal?)p.Amount, ct) ?? 0;
        var today = DateTime.UtcNow.Date;
        var tomorrow = today.AddDays(1);

        // Active follow-ups: pending FollowUp records scheduled for today
        var activeFollowUps = await dbContext.FollowUps.CountAsync(f =>
            f.Outcome == FollowUpOutcome.Pending
            && f.ScheduledFor >= today && f.ScheduledFor < tomorrow
            && f.Lead != null
            && f.Lead.Status != LeadStatus.Lost
            && f.Lead.Status != LeadStatus.Closed
            && f.Lead.Status != LeadStatus.Paid, ct);

        var followUpLeads = await dbContext.FollowUps
            .Where(f => f.Outcome == FollowUpOutcome.Pending
                && f.ScheduledFor >= today && f.ScheduledFor < tomorrow
                && f.Lead != null
                && f.Lead.Status != LeadStatus.Lost
                && f.Lead.Status != LeadStatus.Closed
                && f.Lead.Status != LeadStatus.Paid)
            .Select(f => new { f.Lead!.Id, f.Lead.Name, f.Lead.MobileNumber, f.Lead.LeadNumber, f.ScheduledFor, f.Lead.Status })
            .ToListAsync(ct);

        // Overdue follow-ups: pending FollowUp records scheduled before today
        var overdueFollowUps = await dbContext.FollowUps.CountAsync(f =>
            f.Outcome == FollowUpOutcome.Pending
            && f.ScheduledFor < today
            && f.Lead != null
            && f.Lead.Status != LeadStatus.Lost
            && f.Lead.Status != LeadStatus.Closed
            && f.Lead.Status != LeadStatus.Paid, ct);

        var overdueFollowUpLeads = await dbContext.FollowUps
            .Where(f => f.Outcome == FollowUpOutcome.Pending
                && f.ScheduledFor < today
                && f.Lead != null
                && f.Lead.Status != LeadStatus.Lost
                && f.Lead.Status != LeadStatus.Closed
                && f.Lead.Status != LeadStatus.Paid)
            .Select(f => new { f.Lead!.Id, f.Lead.Name, f.Lead.MobileNumber, f.Lead.LeadNumber, f.ScheduledFor, f.Lead.Status, f.Lead.AssignedToUserId })
            .OrderBy(f => f.ScheduledFor)
            .ToListAsync(ct);
        var conversionRatio = totalLeads > 0
            ? (double)paidLeads / totalLeads * 100
            : 0;
        var sourcePerformance = await dbContext.Leads
            .GroupBy(l => l.SourceChannel ?? "Unknown")
            .Select(g => new { Source = g.Key, Count = g.Count() })
            .ToListAsync(ct);

        return Ok(new
        {
            TotalLeads = totalLeads,
            ActiveLeads = activeLeads,
            NewLeadsToday = newLeadsToday,
            TotalProperties = totalProperties,
            PublishedProperties = publishedProperties,
            PaidLeads = paidLeads,
            ClosedLeads = closedLeads,
            LostLeads = lostLeads,
            ActiveVisits = activeVisits,
            VisitsToday = visitsToday,
            VisitCompletionRate = Math.Round(visitCompletionRate, 1),
            Revenue = revenue,
            ActiveFollowUps = activeFollowUps,
            FollowUpLeads = followUpLeads,
            OverdueFollowUps = overdueFollowUps,
            OverdueFollowUpLeads = overdueFollowUpLeads,
            ConversionRatio = Math.Round(conversionRatio, 1),
            SourcePerformance = sourcePerformance
        });
    }
}