using MyMane_API.Models;

namespace MyMane_API.Services
{
    public class ActivityLogger : IActivityLogger
    {
        private readonly MyManeDbContext _db;

        public ActivityLogger(MyManeDbContext db)
        {
            _db = db;
        }

        public async Task LogAsync(
            string type,
            string message,
            int? userId = null,
            int? propertyId = null,
            string? phoneNumber = null,
            bool isRead = false)
        {
            if (string.IsNullOrWhiteSpace(message))
                return;

            var log = new ActivityLog
            {
                Type = string.IsNullOrWhiteSpace(type) ? "General" : type,
                Message = message.Trim(),
                User_Id = userId,
                Property_Id = propertyId,
                Phone_Number = phoneNumber,
                Is_Read = isRead,
                Created_At = DateTime.UtcNow
            };

            _db.Activity_Logs.Add(log);
            await _db.SaveChangesAsync();
        }
    }
}

