using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane.API.Models;

[Table("shop_details")]
public sealed class ShopDetail
{
    [Key, ForeignKey(nameof(Property))]
    public int PropertyId { get; set; }
    public PublicProperty? Property { get; set; }

    public int? LocationId { get; set; }
    public Location? Location { get; set; }

    public decimal? BuiltUpArea { get; set; }
    public decimal? CarpetArea { get; set; }
    public int? Bathrooms { get; set; }

    [MaxLength(50)]
    public string? Facing { get; set; }

    public int? Floor { get; set; }
    public int? LockInPeriod { get; set; }
    public string? Parking { get; set; }

    [MaxLength(255)]
    public string? Title { get; set; }

    public DateTime? AvailableFrom { get; set; }
    public DateTime? YearBuilt { get; set; }
    public string? Description { get; set; }
}
