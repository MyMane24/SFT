using System.ComponentModel.DataAnnotations;

namespace MyMane.API.Models;

public sealed class AppUser
{
    public int Id { get; set; }

    [Required, MaxLength(200)]
    public string FullName { get; set; } = string.Empty;

    [MaxLength(20)]
    public string? MobileNumber { get; set; }

    [MaxLength(200)]
    public string? Email { get; set; }

    [Required]
    public string PasswordHash { get; set; } = string.Empty;

    public int RoleId { get; set; }
    public Role? Role { get; set; }

    public bool IsActive { get; set; } = true;

    public bool IsVerified { get; set; }

    public bool IsRegistered { get; set; } = false;

    public string? SocialProvider { get; set; }

    public string? SocialProviderId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}