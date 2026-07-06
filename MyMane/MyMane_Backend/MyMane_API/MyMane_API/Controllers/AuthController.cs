using BCrypt.Net;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane_API.Helpers;
using MyMane_API.Models;
using MyMane_API.Models.Request;
using MyMane_API.Services;
using System.Text.RegularExpressions;

namespace MyMane_API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly MyManeDbContext _context;
        private readonly TokenService _tokenService;
        private readonly IActivityLogger _activityLogger;
        private readonly IWebHostEnvironment _env;
        private readonly IConfiguration _config;
        private readonly ExternalAuthService _externalAuthService;
        private readonly WhatsaAppOTPService _otpService;

        public AuthController(
            MyManeDbContext context,
            TokenService tokenService,
            IActivityLogger activityLogger,
            IWebHostEnvironment env,
            IConfiguration config,
            ExternalAuthService externalAuthService,
            WhatsaAppOTPService otpService)
        {
            _context = context;
            _tokenService = tokenService;
            _activityLogger = activityLogger;
            _env = env;
            _config = config;
            _externalAuthService = externalAuthService;
            _otpService = otpService;
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequest request)
        {
            var user = await FindUserByPhoneAsync(request.Phone);

            if (user == null)
            {
                return Unauthorized(new { message = "Invalid credentials" });
            }

            bool isPasswordValid = false;
            bool needsRehashing = false;

            if (user.Password_Hash.StartsWith("$2"))
            {
                try
                {
                    isPasswordValid = BCrypt.Net.BCrypt.Verify(request.Password, user.Password_Hash);
                }
                catch (BCrypt.Net.SaltParseException)
                {
                    isPasswordValid = user.Password_Hash == request.Password;
                    needsRehashing = true;
                }
            }
            else if (user.Password_Hash == request.Password)
            {
                isPasswordValid = true;
                needsRehashing = true;
            }

            if (!isPasswordValid)
            {
                return Unauthorized(new { message = "Invalid credentials" });
            }

            if (needsRehashing)
            {
                user.Password_Hash = BCrypt.Net.BCrypt.HashPassword(request.Password);
                _context.Users.Update(user);
                await _context.SaveChangesAsync();
            }

            return await SignInUserAsync(user);
        }

        [HttpPost("admin/login")]
        public async Task<IActionResult> AdminLogin([FromBody] LoginRequest request)
        {
            var user = await FindUserByPhoneAsync(request.Phone);

            if (user == null)
            {
                return Unauthorized(new { message = "Invalid credentials" });
            }

            bool isPasswordValid = false;
            bool needsRehashing = false;

            if (user.Password_Hash.StartsWith("$2"))
            {
                try
                {
                    isPasswordValid = BCrypt.Net.BCrypt.Verify(request.Password, user.Password_Hash);
                }
                catch (BCrypt.Net.SaltParseException)
                {
                    isPasswordValid = user.Password_Hash == request.Password;
                    needsRehashing = true;
                }
            }
            else if (user.Password_Hash == request.Password)
            {
                isPasswordValid = true;
                needsRehashing = true;
            }

            if (!isPasswordValid || user.Role != UserRole.admin)
            {
                return Unauthorized(new { message = "Invalid credentials" });
            }

            if (needsRehashing)
            {
                user.Password_Hash = BCrypt.Net.BCrypt.HashPassword(request.Password);
                _context.Users.Update(user);
                await _context.SaveChangesAsync();
            }

            return await SignInUserAsync(user);
        }

        [HttpPost("social/google")]
        public async Task<IActionResult> GoogleLogin([FromBody] SocialAuthRequest request)
        {
            try
            {
                var profile = await _externalAuthService.VerifyGoogleTokenAsync(request.Token);
                return await HandleSocialLoginAsync(profile);
            }
            catch (Exception ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
        }

        [HttpPost("social/facebook")]
        public async Task<IActionResult> FacebookLogin([FromBody] SocialAuthRequest request)
        {
            try
            {
                var profile = await _externalAuthService.VerifyFacebookTokenAsync(request.Token);
                return await HandleSocialLoginAsync(profile);
            }
            catch (Exception ex)
            {
                return Unauthorized(new { message = ex.Message });
            }
        }

        [HttpPost("social/complete-phone")]
        public async Task<IActionResult> CompleteSocialSignup([FromBody] CompleteSocialSignupRequest request)
        {
            SocialSignupTokenPayload payload;
            try
            {
                payload = _tokenService.ValidateSocialSignupToken(request.SignupToken);
            }
            catch
            {
                return Unauthorized(new { message = "Invalid or expired signup token" });
            }

            if (!_otpService.VerifyOtp(request.Phone, request.Otp))
            {
                return BadRequest(new { message = "Invalid OTP" });
            }

            var normalizedPhone = PhoneNormalizer.Normalize(request.Phone);
            var localPhone = normalizedPhone.Length > 10
                ? normalizedPhone.Substring(normalizedPhone.Length - 10)
                : normalizedPhone;

            Users? user = null;
            if (payload.ExistingUserId.HasValue)
            {
                user = await _context.Users.FirstOrDefaultAsync(u => u.Id == payload.ExistingUserId.Value);
            }

            var existingPhoneUser = await FindUserByPhoneAsync(localPhone);
            if (existingPhoneUser != null)
            {
                if (!CanLinkSocialIdentity(existingPhoneUser, payload))
                {
                    return Conflict(new { message = "This phone number is already linked to a different social account" });
                }

                user = existingPhoneUser;
            }
            else if (user != null && !CanLinkSocialIdentity(user, payload))
            {
                return Conflict(new { message = "This account is already linked to a different social account" });
            }

            var createdNewUser = false;
            if (user == null)
            {
                user = new Users
                {
                    Firstname = string.IsNullOrWhiteSpace(payload.Firstname) ? "Social" : payload.Firstname,
                    Lastname = string.IsNullOrWhiteSpace(payload.Lastname) ? "User" : payload.Lastname,
                    Email = payload.Email,
                    Phone = localPhone,
                    Password_Hash = "SOCIAL_AUTH",
                    Role = UserRole.user,
                    Birth_Date = DateOnly.FromDateTime(DateTime.UtcNow),
                    Status = UserStatus.Active,
                    Is_Verified = true,
                    Social_Provider = payload.Provider,
                    Social_Provider_Id = payload.ProviderUserId,
                    Created_At = DateTime.UtcNow
                };

                _context.Users.Add(user);
                createdNewUser = true;
            }
            else
            {
                user.Phone = localPhone;
                user.Is_Verified = true;
                user.Social_Provider = payload.Provider;
                user.Social_Provider_Id = payload.ProviderUserId;

                if (string.IsNullOrWhiteSpace(user.Email))
                {
                    user.Email = payload.Email;
                }
            }

            await _context.SaveChangesAsync();

            try
            {
                var userLabel = $"{user.Firstname} {user.Lastname}".Trim();
                if (string.IsNullOrWhiteSpace(userLabel))
                {
                    userLabel = user.Phone ?? $"User #{user.Id}";
                }

                if (createdNewUser)
                {
                    await _activityLogger.LogAsync("User", $"New User registered via {payload.Provider}: {userLabel}", user.Id);
                }
            }
            catch
            {
            }

            return await SignInUserAsync(user, createdNewUser ? "Signup successful" : "Login successful");
        }

        [HttpPost("refresh")]
        public async Task<IActionResult> Refresh()
        {
            var refreshToken = Request.Cookies["refreshToken"];
            if (string.IsNullOrEmpty(refreshToken))
            {
                return Unauthorized(new { message = "No token provided" });
            }

            var storedToken = await _context.UserRefreshTokens
                .Include(rt => rt.User)
                .FirstOrDefaultAsync(rt => rt.Token == refreshToken);

            if (storedToken == null || storedToken.ExpiresAt < DateTime.UtcNow || storedToken.IsRevoked)
            {
                return Unauthorized(new { message = "Invalid token" });
            }

            storedToken.IsRevoked = true;

            var newAccessToken = _tokenService.GenerateAccessToken(storedToken.User!);
            var newRefreshToken = _tokenService.GenerateRefreshToken();

            _context.UserRefreshTokens.Add(new UserRefreshToken
            {
                UserId = storedToken.UserId,
                Token = newRefreshToken,
                ExpiresAt = DateTime.UtcNow.AddDays(7)
            });
            await _context.SaveChangesAsync();

            SetTokenCookie("accessToken", newAccessToken, 15);
            SetTokenCookie("refreshToken", newRefreshToken, 7 * 24 * 60);

            return Ok(new { message = "Token refreshed" });
        }

        [HttpPost("logout")]
        public async Task<IActionResult> Logout()
        {
            var refreshToken = Request.Cookies["refreshToken"];
            if (!string.IsNullOrEmpty(refreshToken))
            {
                var storedToken = await _context.UserRefreshTokens.FirstOrDefaultAsync(rt => rt.Token == refreshToken);
                if (storedToken != null)
                {
                    storedToken.IsRevoked = true;
                    await _context.SaveChangesAsync();
                }
            }

            Response.Cookies.Delete("accessToken");
            Response.Cookies.Delete("refreshToken");
            return Ok(new { message = "Logged out" });
        }

        [HttpGet("me")]
        public async Task<IActionResult> Me()
        {
            var userIdClaim = User.Claims.FirstOrDefault(c => c.Type == System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Sub);
            if (userIdClaim == null)
            {
                return Unauthorized();
            }

            var userId = int.Parse(userIdClaim.Value);
            var user = await _context.Users.FindAsync(userId);

            if (user == null)
            {
                return NotFound();
            }

            return Ok(new { user.Id, user.Firstname, user.Lastname, user.Role, user.Phone, user.Email });
        }

        private async Task<Users?> FindUserByPhoneAsync(string phone)
        {
            if (string.IsNullOrWhiteSpace(phone))
            {
                return null;
            }

            var normalized = NormalizePhone(phone);
            var direct = await _context.Users.FirstOrDefaultAsync(u => u.Phone == phone);
            if (direct != null)
            {
                return direct;
            }

            var users = await _context.Users.ToListAsync();
            return users.FirstOrDefault(u => NormalizePhone(u.Phone) == normalized);
        }

        private async Task<IActionResult> HandleSocialLoginAsync(ExternalUserProfile profile)
        {
            var user = await _context.Users.FirstOrDefaultAsync(u =>
                u.Social_Provider == profile.Provider &&
                u.Social_Provider_Id == profile.ProviderUserId);

            if (user == null && !string.IsNullOrWhiteSpace(profile.Email))
            {
                user = await _context.Users.FirstOrDefaultAsync(u => u.Email == profile.Email);
                if (user != null)
                {
                    user.Social_Provider = profile.Provider;
                    user.Social_Provider_Id = profile.ProviderUserId;

                    if (string.IsNullOrWhiteSpace(user.Firstname))
                    {
                        user.Firstname = profile.Firstname;
                    }

                    if (string.IsNullOrWhiteSpace(user.Lastname))
                    {
                        user.Lastname = profile.Lastname;
                    }

                    await _context.SaveChangesAsync();
                }
            }

            if (user != null && !string.IsNullOrWhiteSpace(user.Phone))
            {
                return await SignInUserAsync(user);
            }

            var signupToken = _tokenService.GenerateSocialSignupToken(new SocialSignupTokenPayload
            {
                Provider = profile.Provider,
                ProviderUserId = profile.ProviderUserId,
                Firstname = profile.Firstname,
                Lastname = profile.Lastname,
                Email = profile.Email,
                ExistingUserId = user?.Id
            });

            return Ok(new
            {
                requiresPhone = true,
                signupToken,
                profile = new
                {
                    profile.Provider,
                    profile.Email,
                    profile.Firstname,
                    profile.Lastname,
                    userId = user?.Id
                }
            });
        }

        private async Task<IActionResult> SignInUserAsync(Users user, string message = "Login successful")
        {
            var accessToken = _tokenService.GenerateAccessToken(user);
            var refreshToken = _tokenService.GenerateRefreshToken();

            _context.UserRefreshTokens.Add(new UserRefreshToken
            {
                UserId = user.Id,
                Token = refreshToken,
                ExpiresAt = DateTime.UtcNow.AddDays(7),
                IsRevoked = false
            });
            await _context.SaveChangesAsync();

            SetTokenCookie("accessToken", accessToken, 15);
            SetTokenCookie("refreshToken", refreshToken, 7 * 24 * 60);

            return Ok(new
            {
                message,
                user = new
                {
                    user.Id,
                    user.Firstname,
                    user.Role,
                    user.Lastname,
                    user.Phone,
                    user.Email
                }
            });
        }

        private static string NormalizePhone(string? phone)
        {
            if (string.IsNullOrWhiteSpace(phone))
            {
                return string.Empty;
            }

            return Regex.Replace(phone, @"\D", "");
        }

        private static bool CanLinkSocialIdentity(Users user, SocialSignupTokenPayload payload)
        {
            if (string.IsNullOrWhiteSpace(user.Social_Provider) && string.IsNullOrWhiteSpace(user.Social_Provider_Id))
            {
                return true;
            }

            return string.Equals(user.Social_Provider, payload.Provider, StringComparison.OrdinalIgnoreCase)
                && string.Equals(user.Social_Provider_Id, payload.ProviderUserId, StringComparison.Ordinal);
        }

        private void SetTokenCookie(string key, string value, int minutes)
        {
            var allowInsecure = ShouldAllowInsecureCookies();
            var isSecure = !allowInsecure && Request.IsHttps;
            var cookieOptions = new CookieOptions
            {
                HttpOnly = true,
                Secure = isSecure,
                SameSite = allowInsecure ? SameSiteMode.Lax : SameSiteMode.Strict,
                Expires = DateTime.UtcNow.AddMinutes(minutes),
                Path = "/"
            };
            Response.Cookies.Append(key, value, cookieOptions);
        }

        private bool ShouldAllowInsecureCookies()
        {
            if (_env.IsDevelopment())
            {
                return true;
            }

            if (_config.GetValue<bool>("Auth:AllowInsecureCookies"))
            {
                return true;
            }

            var host = Request?.Host.Host ?? "";
            if (string.Equals(host, "localhost", StringComparison.OrdinalIgnoreCase) || host == "127.0.0.1")
            {
                return true;
            }

            return false;
        }
    }
}
