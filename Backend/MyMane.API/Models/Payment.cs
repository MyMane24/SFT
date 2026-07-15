using System.ComponentModel.DataAnnotations;

namespace MyMane.API.Models;

public sealed class Payment
{
    public int Id { get; set; }

    public int LeadId { get; set; }
    public Lead? Lead { get; set; }

    public decimal Amount { get; set; }

    [MaxLength(100)]
    public string? GatewayReference { get; set; }

    public PaymentStatus Status { get; set; } = PaymentStatus.Pending;

    public int CreditsGranted { get; set; }

    public DateTime? ExpiresAt { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [MaxLength(100)]
    public string? RazorpayPaymentLinkId { get; set; }

    [MaxLength(100)]
    public string? RazorpayPaymentId { get; set; }

    [MaxLength(500)]
    public string? RazorpayPaymentLinkUrl { get; set; }

    [MaxLength(500)]
    public string? RazorpayQrCodeUrl { get; set; }

    public DateTime? PaidAt { get; set; }
}