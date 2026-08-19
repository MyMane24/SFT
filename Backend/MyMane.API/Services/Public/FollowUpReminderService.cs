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

        // ── 1. Overdue follow-ups (pending, before today, lead not terminal) ──
        var overdueFollowUps = await db.FollowUps
            .Include(f => f.Lead)
            .Where(f => f.Outcome == FollowUpOutcome.Pending
                && f.ScheduledFor < yesterday
                && f.Lead != null
                && f.Lead.Status != LeadStatus.Lost
                && f.Lead.Status != LeadStatus.Closed
                && f.Lead.Status != LeadStatus.Paid)
            .ToListAsync(ct);

        foreach (var fu in overdueFollowUps)
        {
            if (fu.Lead == null) continue;
            var daysOverdue = (today - fu.ScheduledFor.Date).Days;
            var key = $"overdue_{fu.Lead.Id}_{fu.ScheduledFor:yyyyMMdd}";

            var alreadyNotified = await db.Notifications.AnyAsync(n =>
                n.UserId == fu.Lead.AssignedToUserId
                && n.Message != null
                && n.Message.Contains(key), ct);

            if (alreadyNotified || fu.Lead.AssignedToUserId == null)
                continue;

            await notifService.CreateNotificationAsync(
                fu.Lead.AssignedToUserId.Value,
                "Alert",
                $"⚠️ Follow-up overdue by {daysOverdue}d | {fu.Lead.Name} ({fu.Lead.LeadNumber}) [{key}]",
                fu.Lead.Id,
                "Lead"
            );

            await hub.Clients.Group($"user_{fu.Lead.AssignedToUserId}")
                .SendAsync("NewNotification", new { type = "followup_overdue", leadId = fu.Lead.Id }, ct);
        }

        // ── 2. Today's follow-ups (pending, scheduled for today) ──
        var todayFollowUps = await db.FollowUps
            .Include(f => f.Lead)
            .Where(f => f.Outcome == FollowUpOutcome.Pending
                && f.ScheduledFor.Date == today
                && f.Lead != null
                && f.Lead.Status != LeadStatus.Lost
                && f.Lead.Status != LeadStatus.Closed
                && f.Lead.Status != LeadStatus.Paid)
            .ToListAsync(ct);

        foreach (var fu in todayFollowUps)
        {
            if (fu.Lead == null) continue;
            var key = $"today_{fu.Lead.Id}_{today:yyyyMMdd}";

            var alreadyNotified = await db.Notifications.AnyAsync(n =>
                n.UserId == fu.Lead.AssignedToUserId
                && n.Message != null
                && n.Message.Contains(key), ct);

            if (alreadyNotified || fu.Lead.AssignedToUserId == null)
                continue;

            await notifService.CreateNotificationAsync(
                fu.Lead.AssignedToUserId.Value,
                "Info",
                $"📞 Follow-up due today | {fu.Lead.Name} ({fu.Lead.LeadNumber}) [{key}]",
                fu.Lead.Id,
                "Lead"
            );

            await hub.Clients.Group($"user_{fu.Lead.AssignedToUserId}")
                .SendAsync("NewNotification", new { type = "followup_today", leadId = fu.Lead.Id }, ct);
        }

        // ── 3. Tomorrow's follow-ups (advance reminder) ──
        var tomorrow = today.AddDays(1);
        var tomorrowFollowUps = await db.FollowUps
            .Include(f => f.Lead)
            .Where(f => f.Outcome == FollowUpOutcome.Pending
                && f.ScheduledFor.Date == tomorrow
                && f.Lead != null
                && f.Lead.Status != LeadStatus.Lost
                && f.Lead.Status != LeadStatus.Closed
                && f.Lead.Status != LeadStatus.Paid)
            .ToListAsync(ct);

        foreach (var fu in tomorrowFollowUps)
        {
            if (fu.Lead == null) continue;
            var key = $"tomorrow_{fu.Lead.Id}_{tomorrow:yyyyMMdd}";

            var alreadyNotified = await db.Notifications.AnyAsync(n =>
                n.UserId == fu.Lead.AssignedToUserId
                && n.Message != null
                && n.Message.Contains(key), ct);

            if (alreadyNotified || fu.Lead.AssignedToUserId == null)
                continue;

            await notifService.CreateNotificationAsync(
                fu.Lead.AssignedToUserId.Value,
                "Info",
                $"📅 Follow-up tomorrow | {fu.Lead.Name} ({fu.Lead.LeadNumber}) [{key}]",
                fu.Lead.Id,
                "Lead"
            );

            await hub.Clients.Group($"user_{fu.Lead.AssignedToUserId}")
                .SendAsync("NewNotification", new { type = "followup_tomorrow", leadId = fu.Lead.Id }, ct);
        }
    }
}
