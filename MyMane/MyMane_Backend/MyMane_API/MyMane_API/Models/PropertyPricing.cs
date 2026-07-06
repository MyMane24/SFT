using System.ComponentModel.DataAnnotations.Schema;
using System.ComponentModel.DataAnnotations;

namespace MyMane_API.Models
{
    public class PropertyPricing
    {
        [Key, ForeignKey("Property")]
        public int Property_Id { get; set; }
        public Property Property { get; set; } = null!;

        public decimal? Rent { get; set; }

        public decimal? Deposit { get; set; }

        public decimal? Lease_Amount { get; set; }

        public int? Lease_Duration { get; set; }

        public decimal? Sale_Price { get; set; }
        public bool is_negotiable { get; set; }
    }
}
