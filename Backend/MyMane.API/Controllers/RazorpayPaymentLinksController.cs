using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Contracts;
using MyMane.API.Data;
using MyMane.API.Models;
using MyMane.API.Services;
using System.IdentityModel.Tokens.Jwt;

namespace MyMane.API.Controllers;

[ApiController]
[Authorize]
[Route("api/razorpay-payment-links")]
public sealed class RazorpayPaymentLinksController : ControllerBase
{
    private readonly AppDbContext dbContext;
    private readonly RazorpayService razorpay;
    private readonly ActivityLogService activityLog;
    private readonly IConfiguration configuration;

    private const decimal SiteVisitFee = 300m;

    public RazorpayPaymentLinksController(
        AppDbContext dbContext,
        RazorpayService razorpay,
        ActivityLogService activityLog,
        IConfiguration configuration)
    {
        this.dbContext = dbContext;
        this.razorpay = razorpay;
        this.activityLog = activityLog;
        this.configuration = configuration;
    }

    [HttpGet("pending-leads")]
    public async Task<ActionResult<IReadOnlyList<PendingPaymentLeadResponse>>> GetPendingPaymentLeads(CancellationToken ct)
    {
        var leads = await dbContext.Leads
            .AsNoTracking()
            .Where(l => l.Status == LeadStatus.SiteVisitScheduled || l.Status == LeadStatus.PaymentPending)
            .OrderByDescending(l => l.CreatedAt)
            .ToListAsync(ct);

        var paymentLinkIds = await dbContext.Payments
            .Where(p => p.Status == PaymentStatus.Pending && p.RazorpayPaymentLinkId != null)
            .Select(p => new { p.LeadId, p.Id, p.RazorpayPaymentLinkId })
            .AsNoTracking()
            .ToListAsync(ct);

        var result = leads.Select(l =>
        {
            var existing = paymentLinkIds.FirstOrDefault(p => p.LeadId == l.Id);
            return new PendingPaymentLeadResponse(
                l.Id,
                l.LeadNumber,
                l.Name,
                l.MobileNumber,
                SiteVisitFee,
                existing != null,
                existing?.Id
            );
        }).ToList();

        return Ok(result);
    }

    [HttpPost("generate/{leadId:int}")]
    public async Task<IActionResult> GeneratePaymentLink(int leadId, CancellationToken ct)
    {
        var lead = await dbContext.Leads
            .Include(l => l.Payments)
            .FirstOrDefaultAsync(l => l.Id == leadId, ct);

        if (lead is null)
            return NotFound("Lead not found.");

        var hasPendingPayment = lead.Payments!.Any(p =>
            p.Status == PaymentStatus.Pending && p.RazorpayPaymentLinkId != null);

        if (hasPendingPayment)
            return Conflict("This lead already has an active payment link.");

        var amountPaise = (int)(SiteVisitFee * 100);

        var frontendUrl = configuration["ExternalAuth:FrontendBaseUrl"] ?? "http://localhost:5173";
        var callbackUrl = $"{frontendUrl}/payments";

        var razorpayResult = await razorpay.CreatePaymentLinkAsync(
            amountPaise,
            $"Site visit fee for {lead.Name}",
            lead.Name,
            lead.MobileNumber,
            lead.Email,
            expireByDays: 7,
            callbackUrl: callbackUrl,
            ct: ct
        );

        var payment = new Payment
        {
            LeadId = lead.Id,
            Amount = SiteVisitFee,
            CreditsGranted = 0,
            Status = PaymentStatus.Pending,
            ExpiresAt = DateTime.UtcNow.AddDays(7),
            GatewayReference = razorpayResult.Id,
            RazorpayPaymentLinkId = razorpayResult.Id,
            RazorpayPaymentLinkUrl = razorpayResult.Url,
            RazorpayQrCodeUrl = razorpayResult.QrCodeUrl
        };

        dbContext.Payments.Add(payment);
        await dbContext.SaveChangesAsync(ct);

        Console.WriteLine($"[Razorpay] Stored payment link URL: {razorpayResult.Url}");
        Console.WriteLine($"[Razorpay] Stored Razorpay link ID:  {razorpayResult.Id}");
        Console.WriteLine($"[Razorpay] Stored QR code URL:       {razorpayResult.QrCodeUrl}");

        if (lead.Status < LeadStatus.PaymentPending)
        {
            lead.Status = LeadStatus.PaymentPending;
            lead.UpdatedAt = DateTime.UtcNow;
            await dbContext.SaveChangesAsync(ct);
        }

        await activityLog.LogAsync(
            GetCurrentUserId(),
            $"Generated Razorpay payment link of ₹{SiteVisitFee} for lead {lead.Name}",
            "Payment",
            payment.Id.ToString(),
            ct
        );

        return Ok(new GeneratePaymentLinkResponse(
            payment.Id,
            lead.Id,
            lead.Name,
            lead.MobileNumber,
            SiteVisitFee,
            razorpayResult.Id,
            razorpayResult.Url,
            razorpayResult.QrCodeUrl,
            "pending",
            payment.CreatedAt
        ));
    }

    [HttpPost("verify")]
    public async Task<IActionResult> VerifyPayment(VerifyPaymentRequest request, CancellationToken ct)
    {
        var payment = await dbContext.Payments
            .Include(p => p.Lead)
            .FirstOrDefaultAsync(p => p.RazorpayPaymentLinkId == request.RazorpayPaymentLinkId, ct);

        if (payment is null)
            return NotFound("Payment not found.");

        var razorpayResult = await razorpay.FetchPaymentLinkAsync(request.RazorpayPaymentLinkId, ct);

        var isPaid = razorpayResult.Status.Equals("paid", StringComparison.OrdinalIgnoreCase);

        if (!isPaid)
        {
            Console.WriteLine($"[Razorpay] VerifyPayment: link {request.RazorpayPaymentLinkId} not paid yet. Razorpay status: {razorpayResult.Status}");
            return Ok(new VerifyPaymentResponse(
                payment.Id,
                payment.LeadId,
                payment.Amount,
                payment.Status,
                payment.RazorpayPaymentLinkId,
                payment.RazorpayPaymentId,
                payment.PaidAt
            ));
        }

        payment.Status = PaymentStatus.Paid;
        payment.PaidAt = DateTime.UtcNow;

        if (!string.IsNullOrEmpty(razorpayResult.RazorpayPaymentId))
        {
            payment.RazorpayPaymentId = razorpayResult.RazorpayPaymentId;
        }

        if (payment.Lead is not null)
        {
            payment.Lead.Status = LeadStatus.Paid;
            payment.Lead.UpdatedAt = DateTime.UtcNow;
        }

        await dbContext.SaveChangesAsync(ct);

        Console.WriteLine($"[Razorpay] Payment Successful: paymentId={payment.Id}, razorpayPaymentId={payment.RazorpayPaymentId}, lead={payment.Lead?.Name}");

        await activityLog.LogAsync(
            GetCurrentUserId(),
            $"Payment verified for lead {payment.Lead?.Name ?? payment.LeadId.ToString()} via Razorpay link {request.RazorpayPaymentLinkId}",
            "Payment",
            payment.Id.ToString(),
            ct
        );

        return Ok(new VerifyPaymentResponse(
            payment.Id,
            payment.LeadId,
            payment.Amount,
            PaymentStatus.Paid,
            payment.RazorpayPaymentLinkId,
            payment.RazorpayPaymentId,
            payment.PaidAt
        ));
    }

    [HttpGet("payments")]
    public async Task<ActionResult<IEnumerable<Payment>>> GetAllPayments(CancellationToken ct)
    {
        var payments = await dbContext.Payments
            .Include(p => p.Lead)
            .AsNoTracking()
            .OrderByDescending(p => p.CreatedAt)
            .ToListAsync(ct);

        foreach (var p in payments.Where(p => p.RazorpayPaymentLinkId != null))
        {
            Console.WriteLine($"[Razorpay] Serving payment {p.Id}: linkId={p.RazorpayPaymentLinkId}, url={p.RazorpayPaymentLinkUrl}");
        }

        return Ok(payments);
    }

    private int GetCurrentUserId() =>
        int.TryParse(User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out var uid) ? uid : 0;
}
