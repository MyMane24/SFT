using Microsoft.AspNetCore.Mvc;
using MyMane_API.Contracts;
using MyMane_API.Models;
using MyMane_API.Models.Data;

namespace MyMane_API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class NotificationsController : ControllerBase
    {
        private readonly IRepository<Notification> _notifRepo;
        private readonly IRepository<PropertyDraft> _draftRepo;

        public NotificationsController(IRepository<Notification> notifRepo, IRepository<PropertyDraft> draftRepo)
        {
            _notifRepo = notifRepo;
            _draftRepo = draftRepo;
        }

        // GET: api/Notifications/{userId}
        [HttpGet("{userId}")]
        public async Task<IActionResult> GetNotifications(int userId)
        {
            // 1. Fetch DB Notifications
            var allNotifs = await _notifRepo.GetAllAsync();
            var userNotifs = allNotifs
                .Where(n => n.User_Id == userId)
                .Select(n => new NotificationDTO
                {
                    Id = n.Id,
                    Title = n.Title,
                    Message = n.Message,
                    Type = n.Type.ToString(), // Converts Enum to "Success", "Alert", etc.
                    Reference_Id = n.Reference_Id,
                    Is_Read = n.Is_Read,
                    Created_At = n.Created_At,
                    TimeAgo = GetTimeAgo(n.Created_At)
                })
                .ToList();

            // 2. Fetch Active Drafts (Virtual Notifications)
            // We treat these as "Info" type notifications that are always unread
            var allDrafts = await _draftRepo.GetAllAsync();
            var userDrafts = allDrafts
                .Where(d => d.Owner_Id == userId)
                .Select(d => new NotificationDTO
                {
                    Id = -d.Id, // Negative ID to distinguish from DB records if needed
                    Title = "Incomplete Property Draft",
                    Message = $"You have an unsaved draft for a {d.Property_Type_Name ?? "property"}. Click to resume.",
                    Type = "Info",
                    Reference_Id = d.Id,
                    Is_Read = false,
                    Created_At = d.Updated_At,
                    TimeAgo = GetTimeAgo(d.Updated_At)
                });

            // 3. Merge and Sort
            var finalTuple = userNotifs.Concat(userDrafts)
                                       .OrderByDescending(x => x.Created_At)
                                       .ToList();

            return Ok(finalTuple);
        }

        // PUT: api/Notifications/{id}/read
        [HttpPut("{id}/read")]
        public async Task<IActionResult> MarkAsRead(int id)
        {
            // Ignore virtual draft notifications (negative IDs)
            if (id < 0) return Ok();

            var notif = await _notifRepo.GetByIdAsync(id);
            if (notif == null) return NotFound();

            notif.Is_Read = true;
            await _notifRepo.UpdateAsync(notif);

            return Ok(new { message = "Marked as read" });
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteNotification(int id)
        {
            // 1. Handle Virtual/Draft Notifications
            if (id < 0) return Ok();

            // 2. Handle Real DB Notifications
            var notif = await _notifRepo.GetByIdAsync(id);
            if (notif == null) return NotFound();

            // FIX: Pass 'id' (int) instead of 'notif' (object)
            await _notifRepo.DeleteAsync(id);

            return Ok(new { message = "Notification deleted" });
        }

        // Helper for "2 mins ago"
        private string GetTimeAgo(DateTime date)
        {
            var span = DateTime.UtcNow - date;
            if (span.TotalMinutes < 1) return "Just now";
            if (span.TotalMinutes < 60) return $"{(int)span.TotalMinutes}m ago";
            if (span.TotalHours < 24) return $"{(int)span.TotalHours}h ago";
            return $"{(int)span.TotalDays}d ago";
        }
    }
}
