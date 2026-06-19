using MyMane.API.Data;
using MyMane.API.Models;

namespace MyMane.API.Services.Public;

public interface IActivityLogger
{
    Task LogAsync(string type, string description, int? userId = null, int? propertyId = null, string? phoneNumber = null);
}

public class ActivityLogger : IActivityLogger
{
    private readonly AppDbContext _db;
    public ActivityLogger(AppDbContext db) { _db = db; }

    public async Task LogAsync(string type, string description, int? userId = null, int? propertyId = null, string? phoneNumber = null)
    {
        if (string.IsNullOrWhiteSpace(description))
            return;

        _db.LegacyActivityLogs.Add(new LegacyActivityLog
        {
            Type = string.IsNullOrWhiteSpace(type) ? "General" : type,
            Message = description.Trim(),
            UserId = userId,
            PropertyId = propertyId,
            PhoneNumber = phoneNumber,
            IsRead = false,
            CreatedAt = DateTime.UtcNow
        });
        await _db.SaveChangesAsync();
    }
}
