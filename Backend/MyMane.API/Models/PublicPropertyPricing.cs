using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane.API.Models;

[Table("property_pricing")]
public sealed class PublicPropertyPricing
{
    [Key, ForeignKey(nameof(Property))]
    public int PropertyId { get; set; }
    public PublicProperty? Property { get; set; }

    public decimal? Rent { get; set; }
    public decimal? Deposit { get; set; }
    public decimal? LeaseAmount { get; set; }
    public int? LeaseDuration { get; set; }
    public decimal? SalePrice { get; set; }
    public bool IsNegotiable { get; set; }
}
