using System.ComponentModel.DataAnnotations;

namespace MyMane.API.Models;

public sealed class DeletedUser
{
    public int Id { get; set; }

    public int OriginalUserId { get; set; }

    [Required, MaxLength(200)]
    public string FullName { get; set; } = string.Empty;

    [MaxLength(20)]
    public string? MobileNumber { get; set; }

    [MaxLength(200)]
    public string? Email { get; set; }

    [Required]
    public string PasswordHash { get; set; } = string.Empty;

    [MaxLength(50)]
    public string? RoleName { get; set; }

    public bool IsActive { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime DeletedAt { get; set; } = DateTime.UtcNow;

    public int? DeletedByUserId { get; set; }
}
