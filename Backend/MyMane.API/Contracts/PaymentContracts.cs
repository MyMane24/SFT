using MyMane.API.Models;

namespace MyMane.API.Contracts;

public sealed record PaymentRequest(int LeadId, decimal Amount, string? GatewayReference, int CreditsGranted, DateTime? ExpiresAt, PaymentStatus Status);
public sealed record PaymentLinkRequest(int LeadId, decimal Amount, int CreditsGranted);