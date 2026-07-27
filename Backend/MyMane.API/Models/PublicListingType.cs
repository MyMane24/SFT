using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane.API.Models;

[Table("listing_types")]
public sealed class PublicListingType
{
    public int Id { get; set; }

    [Required]
    public ListingTypeName Name { get; set; }

    public ICollection<Property> Properties { get; set; } = new List<Property>();
}
