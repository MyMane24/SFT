using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MyMane_API.Models
{
    /// <summary>
    /// Tracks each WhatsApp user's current position in the automation conversation flow.
    /// One row per phone number. Reset to "idle" after each completed flow.
    /// </summary>
    [Table("whatsapp_conversation_states")]
    public class WhatsAppConversationState
    {
        [Key]
        [Column("id")]
        public int Id { get; set; }

        /// <summary>Phone number in 91XXXXXXXXXX format.</summary>
        [Required]
        [Column("phone")]
        [MaxLength(20)]
        public string Phone { get; set; } = string.Empty;

        /// <summary>
        /// Current step in the conversation.
        /// Values: idle | awaiting_intent | awaiting_property_type |
        ///         awaiting_listing_type | awaiting_location | awaiting_budget |
        ///         awaiting_extras | awaiting_property_code
        /// </summary>
        [Column("step")]
        [MaxLength(50)]
        public string Step { get; set; } = "idle";

        // ── Collected data during Post Requirement flow ──────────────────────

        [Column("collected_property_type")]
        [MaxLength(100)]
        public string? CollectedPropertyType { get; set; }

        [Column("collected_listing_type")]
        [MaxLength(50)]
        public string? CollectedListingType { get; set; }

        [Column("collected_location")]
        [MaxLength(255)]
        public string? CollectedLocation { get; set; }

        [Column("collected_budget")]
        [MaxLength(100)]
        public string? CollectedBudget { get; set; }

        [Column("updated_at")]
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    }
}
