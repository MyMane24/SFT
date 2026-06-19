using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane.API.Models;

[Table("properties")]
public sealed class PublicProperty
{
    public int Id { get; set; }

    public int? OwnerId { get; set; }
    public AppUser? Owner { get; set; }

    public int? PropertyTypeId { get; set; }
    public PublicPropertyType? PropertyType { get; set; }

    public int? ListingTypeId { get; set; }
    public PublicListingType? ListingType { get; set; }

    public PublicPropertyStatus Status { get; set; } = PublicPropertyStatus.Pending;

    public bool IsFeatured { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<PropertyAmenity> PropertyAmenities { get; set; } = new List<PropertyAmenity>();
    public ICollection<PropertyPreference>? PropertyPreferences { get; set; }
}
