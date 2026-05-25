using MyMane.API.Data;
using MyMane.API.Models;

namespace MyMane.API.Services;

public sealed class ActivityLogService(AppDbContext dbContext)
{
    public async Task LogAsync(int? userId, string action, string? entityType = null, string? entityId = null, CancellationToken ct = default)
    {
        dbContext.ActivityLogs.Add(new ActivityLog
        {
            UserId = userId,
            Action = action,
            EntityType = entityType,
            EntityId = entityId,
            Timestamp = DateTime.UtcNow
        });
        await dbContext.SaveChangesAsync(ct);
    }
}