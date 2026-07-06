using System.ComponentModel.DataAnnotations;

namespace MyMane_API.Models
{
    public class UserRefreshToken
    {
        public int Id { get; set; }

        [Required]
        public string Token { get; set; } = string.Empty;

        public DateTime ExpiresAt { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public bool IsRevoked { get; set; }

        // Foreign Key
        public int UserId { get; set; }

        public virtual Users? User { get; set; }
    }
}