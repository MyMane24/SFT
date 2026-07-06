using System.ComponentModel.DataAnnotations;

namespace MyMane_API.Models
{
    public class GMaps
    {
        [Key]
        public int Id { get; set; }

        [Required]
        [MaxLength(255)]
        public string LocationName { get; set; } = string.Empty;

        [Required]
        public double Latitude { get; set; }

        [Required]
        public double Longitude { get; set; }

        [MaxLength(500)]
        public string? FullAddress { get; set; }

        // Link to your existing Locations table (optional)
        public int? LocationId { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}