using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane_API.Models
{
    public class BlogImage
    {
        [Key]
        public int Id { get; set; }

        [ForeignKey("Blog")]
        public int? Blog_Id { get; set; }

        [Required]
        [MaxLength(255)]
        public string File_Name { get; set; } = "";

        [Required]
        [MaxLength(100)]
        public string Content_Type { get; set; } = "";

        [Required]
        public byte[] Data { get; set; } = Array.Empty<byte>();

        public DateTime Uploaded_At { get; set; } = DateTime.UtcNow;
    }
}
