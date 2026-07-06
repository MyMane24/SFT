using System.ComponentModel.DataAnnotations;

namespace MyMane_API.Models
{
    public enum UserStatus
    {
        Active = 1,
        Inactive = 0
    }

    public enum UserRole
    {
        admin,
        owner,
        user
    }

    public class Users
    {
        [Key]
        public int Id { get; set; }

        [Required]
        [MaxLength(100)]
        public string Firstname { get; set; } = string.Empty;

        [Required]
        [MaxLength(100)]
        public string Lastname { get; set; } = string.Empty;

        [EmailAddress]
        [MaxLength(100)]
        public string? Email { get; set; }

        [Required]
        [MaxLength(20)]
        public string Phone { get; set; } = string.Empty;

        [Required]
        public DateOnly Birth_Date { get; set; }

        public string Birth_Date_Formatted => Birth_Date.ToString("dd-MM-yyyy");

        [Required]
        public string Password_Hash { get; set; } = string.Empty;

        [Required]
        public UserRole Role { get; set; }

        public DateTime Created_At { get; set; } = DateTime.UtcNow;
        public UserStatus Status { get; set; } = UserStatus.Active;
        public bool Is_Verified { get; set; } = false;
        [MaxLength(50)]
        public string? Social_Provider { get; set; }

        [MaxLength(255)]
        public string? Social_Provider_Id { get; set; }


    }
}
