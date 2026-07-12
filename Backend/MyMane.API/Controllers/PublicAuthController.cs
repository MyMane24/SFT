using BCrypt.Net;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Data;
using MyMane.API.Models;
using MyMane.API.Services;
using MyMane.API.Services.Public;
using System.IdentityModel.Tokens.Jwt;
using System.Text.RegularExpressions;

namespace MyMane.API.Controllers;

[Route("api/public/auth")]
[ApiController]
public class PublicAuthController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly TokenService _tokenService;
    private readonly IActivityLogger _activityLogger;
    private readonly IWebHostEnvironment _env;
    private readonly IConfiguration _config;
    private readonly ExternalAuthService _externalAuthService;
    private readonly WhatsAppOTPService _otpService;

    public PublicAuthController(
        AppDbContext db,
        TokenService tokenService,
        IActivityLogger activityLogger,
        IWebHostEnvironment env,
        IConfiguration config,
        ExternalAuthService externalAuthService,
        WhatsAppOTPService otpService)
    {
        _db = db;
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
        var user = await FindUserByPhoneAsync(request.MobileNumber);

        if (user == null)
            return Unauthorized(new { message = "Invalid credentials" });

        bool isPasswordValid = false;
        bool needsRehashing = false;

        if (user.PasswordHash?.StartsWith("$2") == true)
        {
            try
            {
                isPasswordValid = BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash);
            }
            catch (BCrypt.Net.SaltParseException)
            {
                isPasswordValid = user.PasswordHash == request.Password;
                needsRehashing = true;
            }
        }
        else if (user.PasswordHash == request.Password)
        {
            isPasswordValid = true;
            needsRehashing = true;
        }

        if (!isPasswordValid)
            return Unauthorized(new { message = "Invalid credentials" });

        if (needsRehashing)
        {
            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password);
            _db.Users.Update(user);
            await _db.SaveChangesAsync();
        }

        return await SignInUserAsync(user);
    }

    [HttpPost("admin/login")]
    public async Task<IActionResult> AdminLogin([FromBody] LoginRequest request)
    {
        var user = await FindUserByPhoneAsync(request.MobileNumber);

        if (user == null)
            return Unauthorized(new { message = "Invalid credentials" });

        bool isPasswordValid = false;
        bool needsRehashing = false;

        if (user.PasswordHash?.StartsWith("$2") == true)
        {
            try
            {
                isPasswordValid = BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash);
            }
            catch (BCrypt.Net.SaltParseException)
            {
                isPasswordValid = user.PasswordHash == request.Password;
                needsRehashing = true;
            }
        }
        else if (user.PasswordHash == request.Password)
        {
            isPasswordValid = true;
            needsRehashing = true;
        }

        var adminRoles = new[] { "Admin", "OpsHead", "Founder", "CoreTeam", "DocumentationTeam" };
        if (!isPasswordValid || user.Role == null || !adminRoles.Contains(user.Role.Name))
            return Unauthorized(new { message = "Invalid credentials" });

        if (needsRehashing)
        {
            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password);
            _db.Users.Update(user);
            await _db.SaveChangesAsync();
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
            return BadRequest(new { message = "Invalid OTP" });

        var normalizedPhone = NormalizePhone(request.Phone);
        var localPhone = normalizedPhone.Length > 10
            ? normalizedPhone.Substring(normalizedPhone.Length - 10)
            : normalizedPhone;

        AppUser? user = null;
        if (payload.ExistingUserId.HasValue)
            user = await _db.Users.FirstOrDefaultAsync(u => u.Id == payload.ExistingUserId.Value);

        var existingPhoneUser = await FindUserByPhoneAsync(localPhone);
        if (existingPhoneUser != null)
        {
            if (!CanLinkSocialIdentity(existingPhoneUser, payload))
                return Conflict(new { message = "This phone number is already linked to a different social account" });

            user = existingPhoneUser;
        }
        else if (user != null && !CanLinkSocialIdentity(user, payload))
        {
            return Conflict(new { message = "This account is already linked to a different social account" });
        }

        var createdNewUser = false;
        if (user == null)
        {
            var userRole = await _db.Roles.FirstAsync(r => r.Name == "User");
            user = new AppUser
            {
                FullName = $"{payload.Firstname} {payload.Lastname}".Trim(),
                Email = payload.Email,
                MobileNumber = localPhone,
                PasswordHash = "SOCIAL_AUTH",
                RoleId = userRole.Id,
                IsVerified = true,
                SocialProvider = payload.Provider,
                SocialProviderId = payload.ProviderUserId,
                CreatedAt = DateTime.UtcNow
            };

            _db.Users.Add(user);
            createdNewUser = true;
        }
        else
        {
            user.MobileNumber = localPhone;
            user.IsVerified = true;
            user.SocialProvider = payload.Provider;
            user.SocialProviderId = payload.ProviderUserId;

            if (string.IsNullOrWhiteSpace(user.Email))
                user.Email = payload.Email;
        }

        await _db.SaveChangesAsync();

        try
        {
            var userLabel = string.IsNullOrWhiteSpace(user.FullName)
                ? user.MobileNumber ?? $"User #{user.Id}"
                : user.FullName;

            if (createdNewUser)
                await _activityLogger.LogAsync("User", $"New User registered via {payload.Provider}: {userLabel}", user.Id);
        }
        catch { }

        return await SignInUserAsync(user, createdNewUser ? "Signup successful" : "Login successful");
    }

    [HttpPost("refresh")]
    public async Task<IActionResult> Refresh()
    {
        var refreshToken = Request.Cookies["refreshToken"];
        if (string.IsNullOrEmpty(refreshToken))
            return Unauthorized(new { message = "No token provided" });

        var storedToken = await _db.UserRefreshTokens
            .Include(rt => rt.User)
            .FirstOrDefaultAsync(rt => rt.Token == refreshToken);

        if (storedToken == null || storedToken.ExpiresAt < DateTime.UtcNow || storedToken.IsRevoked)
            return Unauthorized(new { message = "Invalid token" });

        storedToken.IsRevoked = true;

        var newAccessToken = _tokenService.GenerateAccessToken(storedToken.User!);
        var newRefreshToken = _tokenService.GenerateRefreshToken();

        _db.UserRefreshTokens.Add(new UserRefreshToken
        {
            UserId = storedToken.UserId,
            Token = newRefreshToken,
            ExpiresAt = DateTime.UtcNow.AddDays(7)
        });

        try
        {
            await _db.SaveChangesAsync();
        }
        catch
        {
            // If token save fails, continue — cookies are still set
        }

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
            var storedToken = await _db.UserRefreshTokens.FirstOrDefaultAsync(rt => rt.Token == refreshToken);
            if (storedToken != null)
            {
                storedToken.IsRevoked = true;
                await _db.SaveChangesAsync();
            }
        }

        Response.Cookies.Delete("accessToken");
        Response.Cookies.Delete("refreshToken");
        return Ok(new { message = "Logged out" });
    }

    [HttpGet("me")]
    public async Task<IActionResult> Me()
    {
        var userIdClaim = User.Claims.FirstOrDefault(c => c.Type == JwtRegisteredClaimNames.Sub);
        if (userIdClaim == null)
            return Unauthorized();

        var userId = int.Parse(userIdClaim.Value);
        var user = await _db.Users.FindAsync(userId);

        if (user == null)
            return NotFound();

        return Ok(new { user.Id, user.FullName, Role = user.Role?.Name, MobileNumber = user.MobileNumber, user.Email });
    }

    private async Task<AppUser?> FindUserByPhoneAsync(string phone)
    {
        if (string.IsNullOrWhiteSpace(phone))
            return null;

        var normalized = NormalizePhone(phone);
        var direct = await _db.Users.Include(u => u.Role).FirstOrDefaultAsync(u => u.MobileNumber == phone);
        if (direct != null)
            return direct;

        var users = await _db.Users.ToListAsync();
        return users.FirstOrDefault(u => NormalizePhone(u.MobileNumber) == normalized);
    }

    private async Task<IActionResult> HandleSocialLoginAsync(ExternalUserProfile profile)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u =>
            u.SocialProvider == profile.Provider &&
            u.SocialProviderId == profile.ProviderUserId);

        if (user == null && !string.IsNullOrWhiteSpace(profile.Email))
        {
            user = await _db.Users.FirstOrDefaultAsync(u => u.Email == profile.Email);
            if (user != null)
            {
                user.SocialProvider = profile.Provider;
                user.SocialProviderId = profile.ProviderUserId;

                if (string.IsNullOrWhiteSpace(user.FullName))
                    user.FullName = $"{profile.Firstname} {profile.Lastname}".Trim();

                await _db.SaveChangesAsync();
            }
        }

        if (user != null && !string.IsNullOrWhiteSpace(user.MobileNumber))
            return await SignInUserAsync(user);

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

    private async Task<IActionResult> SignInUserAsync(AppUser user, string message = "Login successful")
    {
        var accessToken = _tokenService.GenerateAccessToken(user);
        var refreshToken = _tokenService.GenerateRefreshToken();

        var oldTokens = await _db.UserRefreshTokens
            .Where(t => t.UserId == user.Id && !t.IsRevoked)
            .ToListAsync();
        foreach (var t in oldTokens)
            t.IsRevoked = true;

        _db.UserRefreshTokens.Add(new UserRefreshToken
        {
            UserId = user.Id,
            Token = refreshToken,
            ExpiresAt = DateTime.UtcNow.AddDays(7),
            IsRevoked = false
        });

        try
        {
            await _db.SaveChangesAsync();
        }
        catch
        {
            // If token save fails (e.g. identity column issue), login still succeeds
        }

        SetTokenCookie("accessToken", accessToken, 15);
        SetTokenCookie("refreshToken", refreshToken, 7 * 24 * 60);

        return Ok(new
        {
            message,
            accessToken,
            user = new
            {
                user.Id,
                user.FullName,
                Role = user.Role?.Name,
                user.MobileNumber,
                user.Email
            }
        });
    }

    private static string NormalizePhone(string? phone)
    {
        if (string.IsNullOrWhiteSpace(phone))
            return string.Empty;

        return Regex.Replace(phone, @"\D", "");
    }

    private static bool CanLinkSocialIdentity(AppUser user, SocialSignupTokenPayload payload)
    {
        if (string.IsNullOrWhiteSpace(user.SocialProvider) && string.IsNullOrWhiteSpace(user.SocialProviderId))
            return true;

        return string.Equals(user.SocialProvider, payload.Provider, StringComparison.OrdinalIgnoreCase)
            && string.Equals(user.SocialProviderId, payload.ProviderUserId, StringComparison.Ordinal);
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
            return true;

        if (_config.GetValue<bool>("Auth:AllowInsecureCookies"))
            return true;

        var host = Request?.Host.Host ?? "";
        if (string.Equals(host, "localhost", StringComparison.OrdinalIgnoreCase) || host == "127.0.0.1")
            return true;

        return false;
    }
}

public class LoginRequest
{
    public string MobileNumber { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
}

public class SocialAuthRequest
{
    public string Token { get; set; } = string.Empty;
}

public class CompleteSocialSignupRequest
{
    public string SignupToken { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Otp { get; set; } = string.Empty;
}
