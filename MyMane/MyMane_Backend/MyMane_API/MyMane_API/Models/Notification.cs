using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane_API.Models
{
    public enum NotificationType
    {
        System = 0,
        Success = 1,
        Alert = 2,
        Info = 3
    }

    public class Notification
    {
        [Key]
        public int Id { get; set; }

        [ForeignKey("User")]
        public int User_Id { get; set; }
        public Users User { get; set; } = null!;

        [Required]
        [MaxLength(255)]
        public string Title { get; set; } = string.Empty;

        public string? Message { get; set; }

        // Stores the enum as a string in DB if configured, or int by default. 
        // Since your SQL uses ENUM, we usually map string or ensure int alignment.
        // For simplicity with EF Core default, we will treat it as Enum in code.
        public NotificationType Type { get; set; } = NotificationType.Info;

        // Optional: ID of the property or entity this notification is about
        public int? Reference_Id { get; set; }

        public bool Is_Read { get; set; } = false;

        public DateTime Created_At { get; set; } = DateTime.UtcNow;
    }
}