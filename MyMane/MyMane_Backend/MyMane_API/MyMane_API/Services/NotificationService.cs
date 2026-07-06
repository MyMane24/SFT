using MyMane_API.Contracts;
using MyMane_API.Models;

namespace MyMane_API.Services
{
    public interface INotificationService
    {
        Task AddNotificationAsync(int userId, string title, string message, NotificationType type, int? referenceId = null);
    }

    public class NotificationService : INotificationService
    {
        private readonly IRepository<Notification> _repo;

        public NotificationService(IRepository<Notification> repo)
        {
            _repo = repo;
        }

        public async Task AddNotificationAsync(int userId, string title, string message, NotificationType type, int? referenceId = null)
        {
            var notif = new Notification
            {
                User_Id = userId,
                Title = title,
                Message = message,
                Type = type,
                Reference_Id = referenceId,
                Is_Read = false,
                Created_At = DateTime.UtcNow
            };

            await _repo.AddAsync(notif);
        }
    }
}