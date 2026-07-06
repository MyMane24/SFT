using System.ComponentModel.DataAnnotations.Schema;
using System.ComponentModel.DataAnnotations;

namespace MyMane_API.Models
{
    public enum MediaType
    {
        image,
        video,
        virtual_tour,
        pdf
    }
    public class Media
    {
        [Key]
        public int Id { get; set; }

        [ForeignKey("Property")]
        public int? Property_Id { get; set; }
        //public Property Property { get; set; }

        [ForeignKey("Blog")]
        public int? Blog_Id { get; set; }
        //public Blog Blog { get; set; }

        [ForeignKey("Project")]
        public int? Project_Id { get; set; }
        //public Project Project { get; set; }

        [Required]
        public string Url { get; set; } = string.Empty;

        [Required]
        public MediaType Media_Type { get; set; }

        public bool Is_Primary { get; set; } = false;

        /// <summary>
        /// Custom WhatsApp property code set by admin (e.g. "VILLA-01").
        /// Only used for Media_Type = pdf.
        /// Clients type this code on WhatsApp to receive the PDF.
        /// If null, defaults to P{Property_Id}.
        /// </summary>
        [Column("whatsapp_code")]
        [MaxLength(50)]
        public string? WhatsApp_Code { get; set; }

        public DateTime Uploaded_At { get; set; } = DateTime.UtcNow;
    }
}
