using Microsoft.AspNetCore.Cors;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Data;
using MyMane.API.Helpers;
using MyMane.API.Models;
using MyMane.API.Services;
using MyMane.API.Services.Public;

namespace MyMane.API.Controllers;

public class OtpRequestDto
{
    public string? Phone { get; set; }
    public string? Name { get; set; }
}

public class VerifyOtpRequestDto
{
    public string? Phone { get; set; }
    public string? Otp { get; set; }
    public string? Flow { get; set; }
}

[ApiController]
[Route("api/[controller]")]
public class WhatsAppOTPController : ControllerBase
{
    private readonly WhatsAppOTPService _otpService;
    private readonly AppDbContext _db;
    private readonly IActivityLogger _activityLogger;

    public WhatsAppOTPController(AppDbContext db, WhatsAppOTPService otpService, IActivityLogger activityLogger)
    {
        _db = db;
        _otpService = otpService;
        _activityLogger = activityLogger;
    }

    [HttpPost("send")]
    public async Task<IActionResult> SendOtp([FromBody] OtpRequestDto request)
    {
        try
        {
            if (request == null || string.IsNullOrWhiteSpace(request.Phone))
            {
                return BadRequest(new { error = "Phone is required" });
            }

            var waMessageId = await _otpService.SendOtpAsync(
                request.Phone,
                request.Name ?? "User"
            );
            var normalizedPhone = PhoneNormalizer.Normalize(request.Phone);
            var localPhone = normalizedPhone.Substring(2);
            var user = _db.Users.FirstOrDefault(u => u.MobileNumber == localPhone);

            _db.WhatsAppMessages.Add(new WhatsAppMessage
            {
                PhoneNumber = normalizedPhone,
                Direction = "OUT",
                MessageType = "template",
                MessageBody = "OTP sent",
                WaMessageId = waMessageId,
                CreatedAt = DateTime.UtcNow,
                UserId = user?.Id
            });

            await _db.SaveChangesAsync();

            return Ok(new
            {
                status = "sent",
                waMessageId = waMessageId
            });
        }
        catch (Exception ex)
        {
            return BadRequest(new
            {
                error = ex.Message
            });
        }
    }

    [HttpPost("verify")]
    public async Task<IActionResult> VerifyOtp([FromBody] VerifyOtpRequestDto request)
    {
        if (string.IsNullOrWhiteSpace(request.Phone) ||
            string.IsNullOrWhiteSpace(request.Otp))
        {
            return BadRequest(new { error = "Phone & OTP required" });
        }

        bool isVerified = _otpService.VerifyOtp(request.Phone, request.Otp);

        if (!isVerified)
        {
            return BadRequest(new { verified = false, message = "Invalid OTP" });
        }

        var normalizedPhone = PhoneNormalizer.Normalize(request.Phone);
        var localPhone = normalizedPhone.Substring(2);

        var user = _db.Users.FirstOrDefault(u => u.MobileNumber == localPhone);

        if (request.Flow == "signup")
        {
            return Ok(new
            {
                verified = true,
                userExists = user != null
            });
        }

        if (request.Flow == "forgot" || request.Flow == "changePassword")
        {
            if (user == null)
            {
                return BadRequest(new
                {
                    verified = false,
                    message = "User not found. Please sign up."
                });
            }

            if (!user.IsVerified)
            {
                user.IsVerified = true;
                await _db.SaveChangesAsync();
            }

            var messagesToUpdate = await _db.WhatsAppMessages
                .Where(m =>
                    (m.PhoneNumber == normalizedPhone ||
                     m.PhoneNumber == localPhone) &&
                    m.UserId == null)
                .ToListAsync();

            foreach (var msg in messagesToUpdate)
            {
                msg.UserId = user.Id;
            }
            await _db.SaveChangesAsync();

            return Ok(new
            {
                verified = true,
                userId = user.Id
            });
        }

        if (request.Flow == "login")
        {
            var createdNewUser = false;
            if (user == null)
            {
                user = new AppUser
                {
                    FullName = "WhatsApp User",
                    MobileNumber = localPhone,
                    PasswordHash = "OTP_AUTH",
                    RoleId = 2,
                    IsVerified = true,
                    CreatedAt = DateTime.UtcNow,
                    IsActive = true
                };

                _db.Users.Add(user);
                await _db.SaveChangesAsync();
                createdNewUser = true;
            }
            else if (!user.IsVerified)
            {
                user.IsVerified = true;
                await _db.SaveChangesAsync();
            }

            var loginMessageToUpdate = await _db.WhatsAppMessages
                .Where(m => m.PhoneNumber == normalizedPhone && m.UserId == null)
                .ToListAsync();

            foreach (var msg in loginMessageToUpdate)
            {
                msg.UserId = user.Id;
            }
            await _db.SaveChangesAsync();

            try
            {
                var userLabel = user.FullName?.Trim();
                if (string.IsNullOrWhiteSpace(userLabel))
                    userLabel = user.MobileNumber ?? $"User #{user.Id}";
                if (createdNewUser)
                {
                    await _activityLogger.LogAsync("User", $"New User registered via OTP: {userLabel}", user.Id);
                }
            }
            catch { }

            return Ok(new
            {
                verified = true,
                userId = user.Id
            });
        }

        return BadRequest(new { error = "Invalid flow" });
    }
}
