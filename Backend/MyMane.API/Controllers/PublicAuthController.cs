using BCrypt.Net;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Data;
using MyMane.API.Models;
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
    private readonly IWebHostEnvironment _env;
    private readonly IConfiguration _config;

    public PublicAuthController(
        AppDbContext db,
        TokenService tokenService,
        IWebHostEnvironment env,
        IConfiguration config)
    {
        _db = db;
        _tokenService = tokenService;
        _env = env;
        _config = config;
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] PublicLoginRequest request)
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
    public async Task<IActionResult> AdminLogin([FromBody] PublicLoginRequest request)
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

public class PublicLoginRequest
{
    public string MobileNumber { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
}