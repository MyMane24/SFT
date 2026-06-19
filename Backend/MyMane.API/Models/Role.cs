using System.ComponentModel.DataAnnotations;

namespace MyMane.API.Models;

public sealed class Role
{
    public int Id { get; set; }

    [Required, MaxLength(100)]
    public string Name { get; set; } = string.Empty;

    public ICollection<AppUser> Users { get; set; } = new List<AppUser>();
}
