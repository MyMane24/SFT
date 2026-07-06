using System.ComponentModel.DataAnnotations.Schema;
using System.ComponentModel.DataAnnotations;

namespace MyMane_API.Models
{
    public class SavedItem
    {
        [Key]
        public int Id { get; set; }

        [ForeignKey("User")]
        public int User_Id { get; set; }
        public Users? User { get; set; }

        [ForeignKey("Property")]
        public int Property_Id { get; set; }
        public Property? Property { get; set; }

        [ForeignKey("Blog")]
        public int? Blog_Id { get; set; }
        public Blog? Blog { get; set; }

        [ForeignKey("Project")]
        public int? Project_Id { get; set; }
        public Project? Project { get; set; }

        public DateTime Saved_At { get; set; } = DateTime.UtcNow;

    }
}
