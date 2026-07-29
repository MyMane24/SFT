using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Data;
using MyMane.API.Models;

namespace MyMane.API.Controllers;

[Route("api/notifications")]
[ApiController]
public class NotificationsController : ControllerBase
{
    private readonly AppDbContext _db;

    public NotificationsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet("{userId}")]
    public async Task<IActionResult> GetNotifications(int userId)
    {
        var allNotifs = await _db.Notifications
            .Where(n => n.UserId == userId)
            .OrderByDescending(n => n.CreatedAt)
            .ToListAsync();

        var userNotifs = allNotifs.Select(n => new NotificationDTO
        {
            Id = n.Id,
            Title = n.Title,
            Message = n.Message ?? string.Empty,
            Type = n.Type.ToString(),
            ReferenceId = n.ReferenceId,
            IsRead = n.IsRead,
            CreatedAt = n.CreatedAt,
            TimeAgo = GetTimeAgo(n.CreatedAt)
        }).ToList();

        var userDrafts = await _db.PropertyDrafts
            .Where(d => d.OwnerId == userId)
            .Select(d => new NotificationDTO
            {
                Id = -d.Id,
                Title = "Incomplete Property Draft",
                Message = $"You have an unsaved draft for a {d.PropertyTypeName ?? "property"}. Click to resume.",
                Type = "Info",
                ReferenceId = d.Id,
                IsRead = false,
                CreatedAt = d.UpdatedAt,
                TimeAgo = GetTimeAgo(d.UpdatedAt)
            })
            .ToListAsync();

        var result = userNotifs.Concat(userDrafts)
            .OrderByDescending(x => x.CreatedAt)
            .ToList();

        return Ok(result);
    }

    [HttpPut("{id}/read")]
    public async Task<IActionResult> MarkAsRead(int id)
    {
        if (id < 0) return Ok();

        var notif = await _db.Notifications.FindAsync(id);
        if (notif == null) return NotFound();

        notif.IsRead = true;
        await _db.SaveChangesAsync();

        return Ok(new { message = "Marked as read" });
    }

    [HttpPut("read-all/{userId}")]
    public async Task<IActionResult> MarkAllAsRead(int userId)
    {
        var notifs = await _db.Notifications
            .Where(n => n.UserId == userId && !n.IsRead)
            .ToListAsync();

        foreach (var n in notifs)
            n.IsRead = true;

        await _db.SaveChangesAsync();
        return Ok(new { message = "All marked as read" });
    }

    [HttpGet("unread-count/{userId}")]
    public async Task<IActionResult> UnreadCount(int userId)
    {
        var count = await _db.Notifications.CountAsync(n => n.UserId == userId && !n.IsRead);
        return Ok(new { count });
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteNotification(int id)
    {
        if (id < 0) return Ok();

        var notif = await _db.Notifications.FindAsync(id);
        if (notif == null) return NotFound();

        _db.Notifications.Remove(notif);
        await _db.SaveChangesAsync();

        return Ok(new { message = "Notification deleted" });
    }

    private static string GetTimeAgo(DateTime date)
    {
        var span = DateTime.UtcNow - date;
        if (span.TotalMinutes < 1) return "Just now";
        if (span.TotalMinutes < 60) return $"{(int)span.TotalMinutes}m ago";
        if (span.TotalHours < 24) return $"{(int)span.TotalHours}h ago";
        return $"{(int)span.TotalDays}d ago";
    }

    private sealed class NotificationDTO
    {
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Message { get; set; } = string.Empty;
        public string Type { get; set; } = string.Empty;
        public int? ReferenceId { get; set; }
        public bool IsRead { get; set; }
        public DateTime CreatedAt { get; set; }
        public string TimeAgo { get; set; } = string.Empty;
    }
}
