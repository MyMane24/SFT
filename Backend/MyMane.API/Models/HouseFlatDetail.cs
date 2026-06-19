using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane.API.Models;

[Table("house_flat_details")]
public sealed class HouseFlatDetail
{
    [Key, ForeignKey(nameof(Property))]
    public int PropertyId { get; set; }
    public PublicProperty? Property { get; set; }

    public int? LocationId { get; set; }
    public Location? Location { get; set; }

    [MaxLength(20)]
    public string? Config { get; set; }

    public int? Bedrooms { get; set; }
    public int? Bathrooms { get; set; }
    public decimal? BuiltUpArea { get; set; }
    public decimal? CarpetArea { get; set; }

    [MaxLength(50)]
    public string? Facing { get; set; }

    public int? Floor { get; set; }

    [MaxLength(100)]
    public string? Furnishing { get; set; }

    public int? LockInPeriod { get; set; }

    [MaxLength(100)]
    public string? WaterSource { get; set; }

    public string? Parking { get; set; }

    [MaxLength(255)]
    public string? Title { get; set; }

    public DateTime? AvailableFrom { get; set; }
    public DateTime? YearBuilt { get; set; }

    public string? Description { get; set; }
}
