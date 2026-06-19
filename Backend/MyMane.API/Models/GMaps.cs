using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane.API.Models;

[Table("gmaps")]
public sealed class GMaps
{
    public int Id { get; set; }

    [Required, MaxLength(255)]
    public string LocationName { get; set; } = string.Empty;

    [Required]
    public double Latitude { get; set; }

    [Required]
    public double Longitude { get; set; }

    [MaxLength(500)]
    public string? FullAddress { get; set; }

    public int? LocationId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
