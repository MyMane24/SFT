using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane.API.Models;

[Table("pg_details")]
public sealed class PgDetail
{
    [Key, ForeignKey(nameof(Property))]
    public int PropertyId { get; set; }
    public PublicProperty? Property { get; set; }

    public int? LocationId { get; set; }
    public Location? Location { get; set; }

    [Required]
    public PgCategory Category { get; set; }

    public string? RentForType { get; set; }

    [MaxLength(100)]
    public string? SharingTypes { get; set; }

    [MaxLength(50)]
    public string? WashroomType { get; set; }

    public bool? FoodIncluded { get; set; }
    public TimeSpan? GateClosingTime { get; set; }

    [MaxLength(255)]
    public string? Title { get; set; }

    public DateTime? AvailableFrom { get; set; }
    public string? Description { get; set; }
}
