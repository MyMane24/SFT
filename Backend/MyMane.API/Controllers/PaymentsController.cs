using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Contracts;
using MyMane.API.Data;
using MyMane.API.Models;
using System.IdentityModel.Tokens.Jwt;
using MyMane.API.Services;

namespace MyMane.API.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
public sealed class PaymentsController : ControllerBase
{
    private readonly AppDbContext dbContext;
    private readonly ActivityLogService activityLog;

    public PaymentsController(AppDbContext dbContext, ActivityLogService activityLog)
    {
        this.dbContext = dbContext;
        this.activityLog = activityLog;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<Payment>>> GetAll(CancellationToken ct)
    {
        var payments = await dbContext.Payments
            .Include(p => p.Lead)
            .AsNoTracking()
            .OrderByDescending(p => p.CreatedAt)
            .ToListAsync(ct);
        return Ok(payments);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<Payment>> GetById(int id, CancellationToken ct)
    {
        var payment = await dbContext.Payments
            .Include(p => p.Lead)
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.Id == id, ct);
        return payment is null ? NotFound() : Ok(payment);
    }

    [HttpPost]
    public async Task<ActionResult<Payment>> Create(PaymentRequest request, CancellationToken ct)
    {
        var payment = new Payment
        {
            LeadId = request.LeadId,
            Amount = request.Amount,
            GatewayReference = request.GatewayReference,
            CreditsGranted = request.CreditsGranted,
            ExpiresAt = request.ExpiresAt,
            Status = request.Status
        };

        dbContext.Payments.Add(payment);

        if (request.Status == PaymentStatus.Paid)
        {
            var lead = await dbContext.Leads.FirstOrDefaultAsync(l => l.Id == request.LeadId, ct);
            if (lead is not null)
            {
                lead.Status = LeadStatus.Paid;
                lead.UpdatedAt = DateTime.UtcNow;
            }
        }

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogAsync(GetCurrentUserId(), $"Created payment of ₹{request.Amount} for lead {request.LeadId}", "Payment", payment.Id.ToString(), ct);
        return Ok(payment);
    }

    [HttpPost("generate-link")]
    [Authorize(Roles = "SalesAssociate,OpsHead")]
    public async Task<IActionResult> GeneratePaymentLink(PaymentLinkRequest request, CancellationToken ct)
    {
        var lead = await dbContext.Leads.FirstOrDefaultAsync(l => l.Id == request.LeadId, ct);
        if (lead is null) return NotFound("Lead not found.");

        var payment = new Payment
        {
            LeadId = request.LeadId,
            Amount = request.Amount,
            CreditsGranted = request.CreditsGranted,
            ExpiresAt = DateTime.UtcNow.AddDays(7),
            Status = PaymentStatus.Pending,
            GatewayReference = $"LINK-{DateTime.UtcNow:yyyyMMddHHmmssfff}"
        };

        dbContext.Payments.Add(payment);
        await dbContext.SaveChangesAsync(ct);

        await activityLog.LogAsync(GetCurrentUserId(), $"Generated payment link of ₹{request.Amount} for lead {request.LeadId}", "Payment", payment.Id.ToString(), ct);

        return Ok(new
        {
            payment.Id,
            payment.Amount,
            payment.CreditsGranted,
            payment.ExpiresAt,
            payment.GatewayReference,
            PaymentLink = $"https://pay.mymane.in/{payment.GatewayReference}"
        });
    }

    private int GetCurrentUserId() =>
        int.TryParse(User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out var uid) ? uid : 0;
}