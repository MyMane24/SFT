using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane.API.Models;

[Table("locations")]
public sealed class Location
{
    public int Id { get; set; }

    [Required, MaxLength(255)]
    public string AddressLine1 { get; set; } = string.Empty;

    [MaxLength(255)]
    public string? AddressLine2 { get; set; }

    [Required, MaxLength(100)]
    public string City { get; set; } = string.Empty;

    [Required, MaxLength(100)]
    public string State { get; set; } = string.Empty;

    [MaxLength(20)]
    public string? PinCode { get; set; }

    [MaxLength(100)]
    public string Country { get; set; } = "India";
}
