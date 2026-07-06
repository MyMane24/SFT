using System.ComponentModel.DataAnnotations.Schema;
using System.ComponentModel.DataAnnotations;

namespace MyMane_API.Models
{
    public enum PgTypeEnum
    {
        boys,
        girls,
        coliving
    }

    public class PgDetail
    {
        [Key, ForeignKey("Property")]
        public int Property_Id { get; set; }

        [ForeignKey("Locations")]
        public int? Location_Id { get; set; }

        [Required]
        public PgTypeEnum Type { get; set; }

        // Store JSON as string; you can parse it using System.Text.Json or Newtonsoft.Json
        public string? Rent_For_Type { get; set; }

        [MaxLength(100)]
        public string? Sharing_Types { get; set; }

        [MaxLength(50)]
        public string? Washroom_Type { get; set; }

        public bool? Food_Included { get; set; }

        public TimeSpan? Gate_Closing_Time { get; set; }

        [MaxLength(255)]
        public string? Title { get; set; }

        public DateTime? Available_From { get; set; }

        public string? Description { get; set; }


        // Navigation property
        public virtual Locations? Locations { get; set; }
    }
}
