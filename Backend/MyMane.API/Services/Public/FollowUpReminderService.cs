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

    private static HashSet<int> ResolveTargetUserIds(FollowUp fu)
    {
        var ids = new HashSet<int>();
        if (fu.Lead?.AssignedToUserId.HasValue == true)
            ids.Add(fu.Lead.AssignedToUserId.Value);
        if (fu.ScheduledByUserId > 0)
            ids.Add(fu.ScheduledByUserId);
        return ids;
    }

    private async Task RunAsync(CancellationToken ct)
    {
        using var scope = _sp.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var notifService = scope.ServiceProvider.GetRequiredService<NotificationService>();
        var hub = scope.ServiceProvider.GetRequiredService<IHubContext<NotificationHub>>();

        var today = DateTime.UtcNow.Date;
        var yesterday = today.AddDays(-1);
        var tomorrow = today.AddDays(1);

        // ── 1. Overdue follow-ups ──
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
            var targetUsers = ResolveTargetUserIds(fu);

            foreach (var userId in targetUsers)
            {
                var alreadyNotified = await db.Notifications.AnyAsync(n =>
                    n.UserId == userId
                    && n.Message != null
                    && n.Message.Contains(key), ct);

                if (alreadyNotified) continue;

                await notifService.CreateNotificationAsync(
                    userId,
                    "Alert",
                    $"Follow-up overdue by {daysOverdue}d | {fu.Lead.Name} ({fu.Lead.LeadNumber}) [{key}]",
                    fu.Lead.Id,
                    "Lead"
                );

                await hub.Clients.Group($"user_{userId}")
                    .SendAsync("NewNotification", new { type = "followup_overdue", leadId = fu.Lead.Id }, ct);
            }
        }

        // ── 2. Today's follow-ups ──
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
            var targetUsers = ResolveTargetUserIds(fu);

            foreach (var userId in targetUsers)
            {
                var alreadyNotified = await db.Notifications.AnyAsync(n =>
                    n.UserId == userId
                    && n.Message != null
                    && n.Message.Contains(key), ct);

                if (alreadyNotified) continue;

                await notifService.CreateNotificationAsync(
                    userId,
                    "Info",
                    $"Follow-up due today | {fu.Lead.Name} ({fu.Lead.LeadNumber}) [{key}]",
                    fu.Lead.Id,
                    "Lead"
                );

                await hub.Clients.Group($"user_{userId}")
                    .SendAsync("NewNotification", new { type = "followup_today", leadId = fu.Lead.Id }, ct);
            }
        }

        // ── 3. Tomorrow's follow-ups ──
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
            var targetUsers = ResolveTargetUserIds(fu);

            foreach (var userId in targetUsers)
            {
                var alreadyNotified = await db.Notifications.AnyAsync(n =>
                    n.UserId == userId
                    && n.Message != null
                    && n.Message.Contains(key), ct);

                if (alreadyNotified) continue;

                await notifService.CreateNotificationAsync(
                    userId,
                    "Info",
                    $"Follow-up tomorrow | {fu.Lead.Name} ({fu.Lead.LeadNumber}) [{key}]",
                    fu.Lead.Id,
                    "Lead"
                );

                await hub.Clients.Group($"user_{userId}")
                    .SendAsync("NewNotification", new { type = "followup_tomorrow", leadId = fu.Lead.Id }, ct);
            }
        }
    }
}
