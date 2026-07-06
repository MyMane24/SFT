using System.ComponentModel.DataAnnotations.Schema;
using System.ComponentModel.DataAnnotations;

namespace MyMane_API.Models
{
    public class Review
    {
        [Key]
        public int Id { get; set; }

        [ForeignKey("Property")]
        public int? Property_Id { get; set; }
        public Property Property { get; set; } = null!;

        [ForeignKey("Project")]
        public int? Project_Id { get; set; }
        public Project Project { get; set; } = null!;

        [ForeignKey("Reviewer")]
        public int Reviewer_Id { get; set; }
        public Users Reviewer { get; set; } = null!;

        [Range(1, 5)]
        public int Rating { get; set; }

        public string Comment { get; set; } = string.Empty;

        public DateTime Created_At { get; set; } = DateTime.UtcNow;
    }
}
