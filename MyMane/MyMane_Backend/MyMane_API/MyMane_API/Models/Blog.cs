using System.ComponentModel.DataAnnotations.Schema;
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc.ModelBinding;

namespace MyMane_API.Models
{
    public class Blog
    {
        [Key]
        public int Id { get; set; }

        [Required]
        [MaxLength(200)]
        public string Title { get; set; } = string.Empty;

        [Required]
        public string Content { get; set; } = string.Empty;

        [MaxLength(120)]
        public string? Author_Name { get; set; }

        [MaxLength(1000)]
        public string? Hero_Image_Url { get; set; }

        public DateTime Post_Date { get; set; } = DateTime.UtcNow;

        [ForeignKey("Author")]
        public int? Author_Id { get; set; }

        [BindNever]
        public Users? Author { get; set; }

        public DateTime Publish_Date { get; set; } = DateTime.UtcNow;

        public DateTime Last_Updated { get; set; } = DateTime.UtcNow;
    }
}
