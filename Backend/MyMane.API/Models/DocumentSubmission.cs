using System.ComponentModel.DataAnnotations;

namespace MyMane.API.Models;

public sealed class DocumentSubmission
{
    public int Id { get; set; }

    public int PropertyId { get; set; }
    public Property? Property { get; set; }

    public bool SaleDeedCollected { get; set; }
    public bool KhataCertificateCollected { get; set; }
    public bool TaxReceiptsCollected { get; set; }
    public bool OtherDocumentsCollected { get; set; }

    [MaxLength(2000)]
    public string? OtherDocumentNotes { get; set; }

    public DocumentStatus Status { get; set; } = DocumentStatus.Pending;

    public int? CollectedById { get; set; }
    public AppUser? CollectedBy { get; set; }
    public DateTime? CollectedAt { get; set; }

    public int? VerifiedById { get; set; }
    public AppUser? VerifiedBy { get; set; }
    public DateTime? VerifiedAt { get; set; }

    [MaxLength(2000)]
    public string? VerificationNotes { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
