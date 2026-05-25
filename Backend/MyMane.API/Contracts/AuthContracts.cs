namespace MyMane.API.Contracts;

public sealed record RegisterRequest(string FullName, string MobileNumber, string? Email, string Password, string RoleName);
public sealed record LoginRequest(string MobileNumber, string Password);
public sealed record AuthResponse(string Token, int UserId, string FullName, string RoleName);
public sealed record UserResponse(int Id, string FullName, string MobileNumber, string? Email, string RoleName, bool IsActive, DateTime CreatedAt);
public sealed record AssignRoleRequest(int UserId, string RoleName);
public sealed record ResetPasswordRequest(string MobileNumber, string NewPassword);