using System.ComponentModel.DataAnnotations.Schema;
using System.ComponentModel.DataAnnotations;

namespace MyMane_API.Models
{
    public class ProjectDetail
    {
        [Key, ForeignKey("Project")]
        public int Project_Id { get; set; }
        public Project Project { get; set; } = null!;

        public string Dimensions { get; set; } = string.Empty;

        public string Configs { get; set; } = string.Empty;

        [MaxLength(100)]
        public string Facing_Available { get; set; } = string.Empty;

        [MaxLength(50)]
        public string Floors_Available { get; set; } = string.Empty;

        [MaxLength(255)]
        public string Approvals { get; set; } = string.Empty;

        public string Approval_Ids { get; set; } = string.Empty;
    }

}
