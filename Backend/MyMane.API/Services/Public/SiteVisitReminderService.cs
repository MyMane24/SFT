using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Data;
using MyMane.API.Hubs;
using MyMane.API.Helpers;
using MyMane.API.Models;

namespace MyMane.API.Services.Public;

public sealed class SiteVisitReminderService : BackgroundService
{
    private readonly IServiceProvider _sp;
    private readonly ILogger<SiteVisitReminderService> _logger;
    private static readonly TimeSpan Interval = TimeSpan.FromMinutes(30);

    private const string VisitMapLink = "https://maps.app.goo.gl/yRRVRW6nAAmeAyu56";

    public SiteVisitReminderService(IServiceProvider sp, ILogger<SiteVisitReminderService> logger)
    {
        _sp = sp;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("SiteVisitReminderService started.");

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await RunAsync(stoppingToken);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "SiteVisitReminderService tick failed.");
            }

            await Task.Delay(Interval, stoppingToken);
        }
    }

    private async Task RunAsync(CancellationToken ct)
    {
        using var scope = _sp.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var whatsAppService = scope.ServiceProvider.GetRequiredService<WhatsAppService>();
        var notifService = scope.ServiceProvider.GetRequiredService<NotificationService>();
        var hub = scope.ServiceProvider.GetRequiredService<IHubContext<NotificationHub>>();

        var today = DateTime.UtcNow.Date;
        var tomorrow = today.AddDays(1);

        // ── 1. Day-before reminders → Lead only ──
        var tomorrowVisits = await db.SiteVisits
            .Include(v => v.Lead)
            .Include(v => v.FieldAssociate)
            .Where(v => v.ScheduledAt.Date == tomorrow
                && (v.Status == SiteVisitStatus.Scheduled || v.Status == SiteVisitStatus.Assigned)
                && v.Lead != null)
            .ToListAsync(ct);

        foreach (var visit in tomorrowVisits)
        {
            if (visit.Lead == null) continue;

            var key = $"sv_lead_tomorrow_{visit.Id}_{tomorrow:yyyyMMdd}";
            var leadPhone = PhoneNormalizer.Normalize(visit.Lead.MobileNumber);

            // In-app notification to assigned user (if any)
            var targetUserId = visit.Lead.AssignedToUserId ?? visit.AssignedById;
            if (targetUserId.HasValue)
            {
                var alreadyNotified = await db.Notifications.AnyAsync(n =>
                    n.UserId == targetUserId.Value
                    && n.Message != null
                    && n.Message.Contains(key), ct);

                if (!alreadyNotified)
                {
                    await notifService.CreateNotificationAsync(
                        targetUserId.Value,
                        "Info",
                        $"Site visit tomorrow for {visit.Lead.Name} ({visit.Lead.LeadNumber}) [{key}]",
                        visit.Lead.Id,
                        "Lead"
                    );

                    await hub.Clients.Group($"user_{targetUserId}")
                        .SendAsync("NewNotification", new { type = "sv_lead_tomorrow", leadId = visit.Lead.Id }, ct);
                }
            }

            // WhatsApp to lead
            if (!string.IsNullOrWhiteSpace(leadPhone) && leadPhone.Length >= 12)
            {
                var alreadySent = await db.WhatsAppMessages.AnyAsync(m =>
                    m.PhoneNumber == leadPhone
                    && m.Direction == "OUT"
                    && m.MessageBody != null
                    && m.MessageBody.Contains(key), ct);

                if (!alreadySent)
                {
                    var when = FormatIst(visit.ScheduledAt);
                    var location = string.IsNullOrWhiteSpace(visit.MeetingPoint) ? "SF Towers" : visit.MeetingPoint;
                    try
                    {
                        var waMessageId = await whatsAppService.SendTemplateWithTextParamsAsync(
                            leadPhone, "sendmessage_lead", "en",
                            new[] { ("date_time", when), ("location", location) });
                        db.WhatsAppMessages.Add(new WhatsAppMessage
                        {
                            PhoneNumber = leadPhone,
                            Direction = "OUT",
                            MessageType = "template",
                            MessageBody = $"Day-before reminder (template: sendmessage_lead) [{key}]",
                            WaMessageId = waMessageId,
                            CreatedAt = DateTime.UtcNow
                        });
                        await db.SaveChangesAsync(ct);
                    }
                    catch (Exception ex)
                    {
                        _logger.LogWarning(ex, "Template 'sendmessage_lead' failed for {Phone}, falling back to text.", leadPhone);
                        try
                        {
                            var fallbackMsg = $"Hi {visit.Lead.Name}, this is a reminder: your site visit is scheduled for {when} at {location}. See you there!";
                            var waMessageId = await whatsAppService.SendTextMessageAsync(leadPhone, fallbackMsg);
                            db.WhatsAppMessages.Add(new WhatsAppMessage
                            {
                                PhoneNumber = leadPhone,
                                Direction = "OUT",
                                MessageType = "text",
                                MessageBody = $"Day-before reminder (fallback) [{key}]",
                                WaMessageId = waMessageId,
                                CreatedAt = DateTime.UtcNow
                            });
                            await db.SaveChangesAsync(ct);
                        }
                        catch (Exception ex2)
                        {
                            _logger.LogError(ex2, "Failed to send day-before WhatsApp to lead {Phone}.", leadPhone);
                        }
                    }
                }
            }
        }

        // ── 2. Day-of reminders → Lead + Field Executive ──
        var todayVisits = await db.SiteVisits
            .Include(v => v.Lead)
            .Include(v => v.FieldAssociate)
            .Where(v => v.ScheduledAt.Date == today
                && (v.Status == SiteVisitStatus.Scheduled || v.Status == SiteVisitStatus.Assigned)
                && v.Lead != null)
            .ToListAsync(ct);

        foreach (var visit in todayVisits)
        {
            if (visit.Lead == null) continue;

            var when = FormatIst(visit.ScheduledAt);
            var location = string.IsNullOrWhiteSpace(visit.MeetingPoint) ? "SF Towers" : visit.MeetingPoint;

            // ── WhatsApp to Lead (day-of) ──
            var leadPhone = PhoneNormalizer.Normalize(visit.Lead.MobileNumber);
            var leadKey = $"sv_lead_today_{visit.Id}_{today:yyyyMMdd}";

            if (!string.IsNullOrWhiteSpace(leadPhone) && leadPhone.Length >= 12)
            {
                var alreadySentLead = await db.WhatsAppMessages.AnyAsync(m =>
                    m.PhoneNumber == leadPhone
                    && m.Direction == "OUT"
                    && m.MessageBody != null
                    && m.MessageBody.Contains(leadKey), ct);

                if (!alreadySentLead)
                {
                    try
                    {
                        var waMessageId = await whatsAppService.SendTemplateWithTextParamsAsync(
                            leadPhone, "sendmessage_lead", "en",
                            new[] { ("date_time", when), ("location", location) });
                        db.WhatsAppMessages.Add(new WhatsAppMessage
                        {
                            PhoneNumber = leadPhone,
                            Direction = "OUT",
                            MessageType = "template",
                            MessageBody = $"Day-of reminder (template: sendmessage_lead) [{leadKey}]",
                            WaMessageId = waMessageId,
                            CreatedAt = DateTime.UtcNow
                        });
                        await db.SaveChangesAsync(ct);
                    }
                    catch (Exception ex)
                    {
                        _logger.LogWarning(ex, "Template 'sendmessage_lead' failed for {Phone} (day-of), falling back.", leadPhone);
                        try
                        {
                            var fallbackMsg = $"Hi {visit.Lead.Name}, reminder: your site visit is TODAY at {when} at {location}. See you soon!";
                            var waMessageId = await whatsAppService.SendTextMessageAsync(leadPhone, fallbackMsg);
                            db.WhatsAppMessages.Add(new WhatsAppMessage
                            {
                                PhoneNumber = leadPhone,
                                Direction = "OUT",
                                MessageType = "text",
                                MessageBody = $"Day-of reminder (fallback) [{leadKey}]",
                                WaMessageId = waMessageId,
                                CreatedAt = DateTime.UtcNow
                            });
                            await db.SaveChangesAsync(ct);
                        }
                        catch (Exception ex2)
                        {
                            _logger.LogError(ex2, "Failed to send day-of WhatsApp to lead {Phone}.", leadPhone);
                        }
                    }
                }
            }

            // ── WhatsApp to Field Executive (day-of) ──
            if (visit.FieldAssociate != null)
            {
                var fePhone = PhoneNormalizer.Normalize(visit.FieldAssociate.MobileNumber);
                var feKey = $"sv_fe_today_{visit.Id}_{today:yyyyMMdd}";

                if (!string.IsNullOrWhiteSpace(fePhone) && fePhone.Length >= 12)
                {
                    var alreadySentFe = await db.WhatsAppMessages.AnyAsync(m =>
                        m.PhoneNumber == fePhone
                        && m.Direction == "OUT"
                        && m.MessageBody != null
                        && m.MessageBody.Contains(feKey), ct);

                    if (!alreadySentFe)
                    {
                        try
                        {
                            var waMessageId = await whatsAppService.SendTemplateWithTextParamsAsync(
                                fePhone, "sendmessage_fe", "en",
                                new[] { ("date_time", when), ("location", location) });
                            db.WhatsAppMessages.Add(new WhatsAppMessage
                            {
                                PhoneNumber = fePhone,
                                Direction = "OUT",
                                MessageType = "template",
                                MessageBody = $"Day-of FE reminder (template: sendmessage_fe) [{feKey}]",
                                WaMessageId = waMessageId,
                                UserId = visit.FieldAssociate.Id,
                                CreatedAt = DateTime.UtcNow
                            });
                            await db.SaveChangesAsync(ct);
                        }
                        catch (Exception ex)
                        {
                            _logger.LogWarning(ex, "Template 'sendmessage_fe' failed for {Phone} (day-of), falling back.", fePhone);
                            try
                            {
                                var fallbackMsg = $"Reminder: You have a site visit TODAY at {when} at {location} with {visit.Lead.Name}. Please be on time.";
                                var waMessageId = await whatsAppService.SendTextMessageAsync(fePhone, fallbackMsg);
                                db.WhatsAppMessages.Add(new WhatsAppMessage
                                {
                                    PhoneNumber = fePhone,
                                    Direction = "OUT",
                                    MessageType = "text",
                                    MessageBody = $"Day-of FE reminder (fallback) [{feKey}]",
                                    WaMessageId = waMessageId,
                                    UserId = visit.FieldAssociate.Id,
                                    CreatedAt = DateTime.UtcNow
                                });
                                await db.SaveChangesAsync(ct);
                            }
                            catch (Exception ex2)
                            {
                                _logger.LogError(ex2, "Failed to send day-of WhatsApp to FE {Phone}.", fePhone);
                            }
                        }
                    }
                }

                // In-app notification to FE
                var feNotifKey = $"sv_fe_notif_today_{visit.Id}_{today:yyyyMMdd}";
                var alreadyNotifFe = await db.Notifications.AnyAsync(n =>
                    n.UserId == visit.FieldAssociate.Id
                    && n.Message != null
                    && n.Message.Contains(feNotifKey), ct);

                if (!alreadyNotifFe)
                {
                    await notifService.CreateNotificationAsync(
                        visit.FieldAssociate.Id,
                        "Info",
                        $"Site visit today with {visit.Lead.Name} ({visit.Lead.LeadNumber}) at {when} [{feNotifKey}]",
                        visit.Lead.Id,
                        "Lead"
                    );

                    await hub.Clients.Group($"user_{visit.FieldAssociate.Id}")
                        .SendAsync("NewNotification", new { type = "sv_fe_today", leadId = visit.Lead.Id }, ct);
                }
            }
        }
    }

    private static string FormatIst(DateTime utc)
    {
        var ist = TimeZoneInfo.ConvertTimeFromUtc(utc, TimeZoneInfo.FindSystemTimeZoneById("Asia/Kolkata"));
        return ist.ToString("dd MMM yyyy, hh:mm tt");
    }
}
