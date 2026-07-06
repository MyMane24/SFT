using System.ComponentModel.DataAnnotations;

namespace MyMane_API.Models
{
    public class Visit
    {
        [Key]
        public int Id { get; set; }

        [MaxLength(500)]
        public string Page_Url { get; set; } = string.Empty;

        [MaxLength(45)]
        public string? Ip_Address { get; set; }

        public int? User_Id { get; set; }

        public DateTime Visited_At { get; set; } = DateTime.UtcNow;
    }
}
