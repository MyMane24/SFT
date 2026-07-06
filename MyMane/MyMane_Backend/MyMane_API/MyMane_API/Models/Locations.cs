using System.ComponentModel.DataAnnotations;

namespace MyMane_API.Models
{
    public class Locations
    {
        [Key]
        public int Id { get; set; }

        [Required]
        [MaxLength(255)]
        public string Address_Line_1 { get; set; } = string.Empty;

        [MaxLength(255)]
        public string Address_Line_2 { get; set; } = string.Empty;

        [Required]
        [MaxLength(100)]
        public string City { get; set; } = string.Empty;

        [Required]
        [MaxLength(100)]
        public string State { get; set; } = string.Empty;

        [MaxLength(20)]
        public string Pin_Code { get; set; } = string.Empty;

        [MaxLength(100)]
        public string Country { get; set; } = "India";
    }
}
