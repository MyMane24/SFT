namespace MyMane.API.Contracts;

public sealed record DocumentSubmissionRequest(
    int PropertyId,
    bool SaleDeedCollected,
    bool KhataCertificateCollected,
    bool TaxReceiptsCollected,
    bool OtherDocumentsCollected,
    string? OtherDocumentNotes);

public sealed record DocumentVerificationRequest(
    bool Approved,
    string? VerificationNotes);
