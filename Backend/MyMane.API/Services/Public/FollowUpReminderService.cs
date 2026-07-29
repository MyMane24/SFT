using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Data;
using MyMane.API.Hubs;
using MyMane.API.Models;

namespace MyMane.API.Services.Public;

public sealed class FollowUpReminderService : BackgroundService
{
    private readonly IServiceProvider _sp;
    private readonly ILogger<FollowUpReminderService> _logger;
    private static readonly TimeSpan Interval = TimeSpan.FromMinutes(30);

    public FollowUpReminderService(IServiceProvider sp, ILogger<FollowUpReminderService> logger)
    {
        _sp = sp;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("FollowUpReminderService started.");

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await RunAsync(stoppingToken);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "FollowUpReminderService tick failed.");
            }

            await Task.Delay(Interval, stoppingToken);
        }
    }

    private async Task RunAsync(CancellationToken ct)
    {
        using var scope = _sp.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var notifService = scope.ServiceProvider.GetRequiredService<NotificationService>();
        var hub = scope.ServiceProvider.GetRequiredService<IHubContext<NotificationHub>>();

        var today = DateTime.UtcNow.Date;
        var yesterday = today.AddDays(-1);

        // ── 1. Overdue follow-ups (before today, not closed/lost/paid) ──
        var overdueLeads = await db.Leads
            .Where(l => l.FollowUpDate != null
                && l.FollowUpDate < yesterday
                && l.Status != LeadStatus.Lost
                && l.Status != LeadStatus.Closed
                && l.Status != LeadStatus.Paid)
            .ToListAsync(ct);

        foreach (var lead in overdueLeads)
        {
            var daysOverdue = (today - lead.FollowUpDate!.Value.Date).Days;
            var key = $"overdue_{lead.Id}_{lead.FollowUpDate:yyyyMMdd}";

            var alreadyNotified = await db.Notifications.AnyAsync(n =>
                n.UserId == lead.AssignedToUserId
                && n.Message != null
                && n.Message.Contains(key), ct);

            if (alreadyNotified || lead.AssignedToUserId == null)
                continue;

            await notifService.CreateNotificationAsync(
                lead.AssignedToUserId.Value,
                "Alert",
                $"⚠️ Follow-up overdue by {daysOverdue}d | {lead.Name} ({lead.LeadNumber}) [{key}]",
                lead.Id,
                "Lead"
            );

            await hub.Clients.Group($"user_{lead.AssignedToUserId}")
                .SendAsync("NewNotification", new { type = "followup_overdue", leadId = lead.Id }, ct);
        }

        // ── 2. Today's follow-ups ──
        var todayLeads = await db.Leads
            .Where(l => l.FollowUpDate != null
                && l.FollowUpDate.Value.Date == today
                && l.Status != LeadStatus.Lost
                && l.Status != LeadStatus.Closed
                && l.Status != LeadStatus.Paid)
            .ToListAsync(ct);

        foreach (var lead in todayLeads)
        {
            var key = $"today_{lead.Id}_{today:yyyyMMdd}";

            var alreadyNotified = await db.Notifications.AnyAsync(n =>
                n.UserId == lead.AssignedToUserId
                && n.Message != null
                && n.Message.Contains(key), ct);

            if (alreadyNotified || lead.AssignedToUserId == null)
                continue;

            await notifService.CreateNotificationAsync(
                lead.AssignedToUserId.Value,
                "Info",
                $"📞 Follow-up due today | {lead.Name} ({lead.LeadNumber}) [{key}]",
                lead.Id,
                "Lead"
            );

            await hub.Clients.Group($"user_{lead.AssignedToUserId}")
                .SendAsync("NewNotification", new { type = "followup_today", leadId = lead.Id }, ct);
        }

        // ── 3. Tomorrow's follow-ups (advance reminder) ──
        var tomorrow = today.AddDays(1);
        var tomorrowLeads = await db.Leads
            .Where(l => l.FollowUpDate != null
                && l.FollowUpDate.Value.Date == tomorrow
                && l.Status != LeadStatus.Lost
                && l.Status != LeadStatus.Closed
                && l.Status != LeadStatus.Paid)
            .ToListAsync(ct);

        foreach (var lead in tomorrowLeads)
        {
            var key = $"tomorrow_{lead.Id}_{tomorrow:yyyyMMdd}";

            var alreadyNotified = await db.Notifications.AnyAsync(n =>
                n.UserId == lead.AssignedToUserId
                && n.Message != null
                && n.Message.Contains(key), ct);

            if (alreadyNotified || lead.AssignedToUserId == null)
                continue;

            await notifService.CreateNotificationAsync(
                lead.AssignedToUserId.Value,
                "Info",
                $"📅 Follow-up tomorrow | {lead.Name} ({lead.LeadNumber}) [{key}]",
                lead.Id,
                "Lead"
            );

            await hub.Clients.Group($"user_{lead.AssignedToUserId}")
                .SendAsync("NewNotification", new { type = "followup_tomorrow", leadId = lead.Id }, ct);
        }
    }
}
