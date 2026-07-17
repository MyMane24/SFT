using MyMane.API.Models;

namespace MyMane.API.Contracts;

public sealed record PaymentRequest(int LeadId, decimal Amount, string? GatewayReference, int CreditsGranted, DateTime? ExpiresAt, PaymentStatus Status);
public sealed record PaymentLinkRequest(int LeadId, decimal Amount, int CreditsGranted);

public sealed record GeneratePaymentLinkResponse(
    int PaymentId,
    int LeadId,
    string LeadName,
    string LeadMobile,
    decimal Amount,
    string RazorpayPaymentLinkId,
    string PaymentLinkUrl,
    string? QrCodeUrl,
    string Status,
    DateTime CreatedAt
);

public sealed record VerifyPaymentRequest(string RazorpayPaymentLinkId);

public sealed record VerifyPaymentResponse(
    int PaymentId,
    int LeadId,
    decimal Amount,
    PaymentStatus Status,
    string? RazorpayPaymentLinkId,
    string? RazorpayPaymentId,
    DateTime? PaidAt
);

public sealed record PendingPaymentLeadResponse(
    int LeadId,
    string LeadNumber,
    string Name,
    string MobileNumber,
    decimal FeeAmount,
    bool HasActivePaymentLink,
    int? ExistingPaymentId
);