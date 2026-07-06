using System.ComponentModel.DataAnnotations;

namespace MyMane_API.Models.Request
{
    public class UploadMediaRequest
    {
        [Required]
        public IFormFile File { get; set; } = null!;

        public int? PropertyId { get; set; }

        public int? BlogId { get; set; }

        public int? ProjectId { get; set; }

        public MediaType MediaType { get; set; }
    }
}
