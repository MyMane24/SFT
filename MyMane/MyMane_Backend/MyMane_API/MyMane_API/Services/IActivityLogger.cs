using System.Threading.Tasks;

namespace MyMane_API.Services
{
    public interface IActivityLogger
    {
        Task LogAsync(
            string type,
            string message,
            int? userId = null,
            int? propertyId = null,
            string? phoneNumber = null,
            bool isRead = false
        );
    }
}

