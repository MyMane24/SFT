using Microsoft.AspNetCore.Cors;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane_API.Helpers;
using MyMane_API.Models;
using MyMane_API.Models.Request;
using MyMane_API.Services;

namespace MyMane_API.Controllers
{
    [EnableCors("cors")]
    [ApiController]
    [Route("api/[controller]")]
    public class WhatsaAppOTPController : ControllerBase
    {
        private readonly WhatsaAppOTPService _otpService;
        private readonly MyManeDbContext _db;
        private readonly IActivityLogger _activityLogger;

        public WhatsaAppOTPController(MyManeDbContext db, WhatsaAppOTPService otpService, IActivityLogger activityLogger)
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

                // 1️⃣ Send OTP via WhatsApp (returns wa_message_id)
                var waMessageId = await _otpService.SendOtpAsync(
                    request.Phone,
                    request.Name ?? "User"
                );
                var normalizedPhone = PhoneNormalizer.Normalize(request.Phone);
                // 2️⃣ STORE OTP SEND IN CHAT HISTORY (THIS WAS MISSING)
                var localPhone = normalizedPhone.Substring(2);
                var user = _db.Users.FirstOrDefault(u => u.Phone == localPhone);

                _db.WhatsApp_Messages.Add(new WhatsAppMessage
                {
                    Phone_Number = normalizedPhone,
                    Direction = "OUT",
                    Message_Type = "template",
                    Message_Body = "OTP sent",
                    Wa_Message_Id = waMessageId,
                    Created_At = DateTime.UtcNow,
                    User_Id = user?.Id        // ✅ FIX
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

            var normalizedPhone = PhoneNormalizer.Normalize(request.Phone); // 91XXXXXXXXXX
            var localPhone = normalizedPhone.Substring(2);                  // XXXXXXXXXX

            var user = _db.Users.FirstOrDefault(u => u.Phone == localPhone);

            // 🔹 SIGNUP FLOW → NO USER CREATION
            if (request.Flow == "signup")
            {
                return Ok(new
                {
                    verified = true,
                    userExists = user != null
                });
            }

            // 🔹 FORGOT / CHANGE PASSWORD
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

                // mark verified if needed
                if (!user.Is_Verified)
                {
                    user.Is_Verified = true;
                    await _db.SaveChangesAsync();
                }

               
                // 🔹 BACKFILL MESSAGE → USER LINKING (FIXED)
                var messagesToUpdate = await _db.WhatsApp_Messages
                    .Where(m =>
                        (m.Phone_Number == normalizedPhone ||
                         m.Phone_Number == localPhone) &&
                        m.User_Id == null)
                    .ToListAsync();

                foreach (var msg in messagesToUpdate)
                {
                    msg.User_Id = user.Id;
                }
                await _db.SaveChangesAsync();

                return Ok(new
                {
                    verified = true,
                    userId = user.Id
                });
            }

            // 🔹 LOGIN FLOW (OTP login only)
            if (request.Flow == "login")
            {
                var createdNewUser = false;
                if (user == null)
                {
                    user = new Users
                    {
                        Firstname = "WhatsApp",
                        Lastname = "User",
                        Phone = localPhone,
                        Password_Hash = "OTP_AUTH",
                        Role = UserRole.user,
                        Birth_Date = DateOnly.FromDateTime(DateTime.UtcNow),
                        Status = UserStatus.Active,
                        Is_Verified = true,
                        Created_At = DateTime.UtcNow
                    };

                    _db.Users.Add(user);
                    await _db.SaveChangesAsync();
                    createdNewUser = true;
                }
                else if (!user.Is_Verified)
                {
                    user.Is_Verified = true;
                    await _db.SaveChangesAsync();
                }

                // 🔹 BACKFILL MESSAGE → USER LINKING
                var loginMessageToUpdate = await _db.WhatsApp_Messages
                    .Where(m => m.Phone_Number == normalizedPhone && m.User_Id == null)
                    .ToListAsync();

                foreach (var msg in loginMessageToUpdate)
                {
                    msg.User_Id = user.Id;
                }
                await _db.SaveChangesAsync();

                try
                {
                    var userLabel = $"{user.Firstname} {user.Lastname}".Trim();
                    if (string.IsNullOrWhiteSpace(userLabel))
                        userLabel = user.Phone ?? $"User #{user.Id}";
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
}
