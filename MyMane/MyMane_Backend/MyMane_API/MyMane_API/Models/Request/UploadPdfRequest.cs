using System.ComponentModel.DataAnnotations;

namespace MyMane_API.Models.Request
{
    public class UploadPdfRequest
    {
        [Required]
        public IFormFile File { get; set; } = null!;

        [Required]
        public int PropertyId { get; set; }

        public string? WhatsappCode { get; set; }
    }
}
