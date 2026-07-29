using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane.API.Models;

[Table("inventory_units")]
public sealed class InventoryUnit
{
    [Key, DatabaseGenerated(DatabaseGeneratedOption.None)]
    public int SlNo { get; set; }

    [Required, MaxLength(20)]
    public string Status { get; set; } = "available";

    [MaxLength(100)]
    public string? BuyerName { get; set; }

    [MaxLength(20)]
    public string? BuyerPhone { get; set; }

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
