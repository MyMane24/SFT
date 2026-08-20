using MyMane.API.Data;
using MyMane.API.Models;

namespace MyMane.API.Services;

public sealed class ActivityLogService(AppDbContext dbContext) : IActivityLogger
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

    public async Task LogAsync(string type, string description, int? userId = null, int? propertyId = null, string? phoneNumber = null)
    {
        dbContext.ActivityLogs.Add(new ActivityLog
        {
            UserId = userId,
            Action = description,
            EntityType = type,
            EntityId = propertyId?.ToString(),
            Timestamp = DateTime.UtcNow
        });
        await dbContext.SaveChangesAsync();
    }

    public async Task LogForLeadAsync(int? userId, int leadId, string action, CancellationToken ct = default)
    {
        dbContext.ActivityLogs.Add(new ActivityLog
        {
            UserId = userId,
            Action = action,
            EntityType = "Lead",
            EntityId = leadId.ToString(),
            LeadId = leadId,
            Timestamp = DateTime.UtcNow
        });
        await dbContext.SaveChangesAsync(ct);
    }
}
