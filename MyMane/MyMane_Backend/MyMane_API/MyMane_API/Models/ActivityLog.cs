using System.ComponentModel.DataAnnotations;

namespace MyMane_API.Models
{
    public class ActivityLog
    {
        [Key]
        public int Id { get; set; }

        [MaxLength(100)]
        public string Type { get; set; } = "General";

        [MaxLength(500)]
        public string Message { get; set; } = string.Empty;

        public int? User_Id { get; set; }
        public int? Property_Id { get; set; }

        [MaxLength(30)]
        public string? Phone_Number { get; set; }

        public bool Is_Read { get; set; } = false;

        public DateTime Created_At { get; set; } = DateTime.UtcNow;
    }
}

