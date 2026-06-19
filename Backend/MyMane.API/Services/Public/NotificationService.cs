using MyMane.API.Data;
using MyMane.API.Models;

namespace MyMane.API.Services.Public;

public class NotificationService
{
    private readonly AppDbContext _db;
    public NotificationService(AppDbContext db) { _db = db; }

    public async Task CreateNotificationAsync(int userId, string type, string message, int? relatedEntityId = null, string? relatedEntityType = null)
    {
        if (!Enum.TryParse<NotificationType>(type, true, out var notificationType))
            notificationType = NotificationType.Info;

        _db.Notifications.Add(new Notification
        {
            UserId = userId,
            Type = notificationType,
            Message = message,
            ReferenceId = relatedEntityId,
            Title = relatedEntityType ?? "System",
            IsRead = false,
            CreatedAt = DateTime.UtcNow
        });
        await _db.SaveChangesAsync();
    }
}
