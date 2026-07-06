using System.ComponentModel.DataAnnotations.Schema;
using System.ComponentModel.DataAnnotations;
using System.Data.SqlTypes;

namespace MyMane_API.Models
{
    public class CommercialLandDetail
    {
        [Key, ForeignKey("Property")]
        public int Property_Id { get; set; }

        [ForeignKey("Locations")]
        public int? Location_Id { get; set; }
        public decimal? Area { get; set; }

        public decimal? length { get; set; }

        public decimal? width { get; set; }

        [MaxLength(50)]
        public string? Facing { get; set; }

        public int? Lock_In_Period { get; set; }

        public string? Water_Source { get; set; }

        public bool? Electricity { get; set; }

        public DateTime? Available_From { get; set; }

        public string? Description { get; set; }

        // Navigation property
        public virtual Locations? Locations { get; set; }
    }
}
