namespace MyMane.API.Contracts;

public sealed record RegisterRequest(string FullName, string MobileNumber, string? Email, string Password, string RoleName);

public sealed record ActivateEmployeeRequest(
    string Email,
    string MobileNumber,
    string Password
);
public sealed record LoginRequest(string Email, string Password);
public sealed record AuthResponse(string Token, int UserId, string FullName, string RoleName);
public sealed record ResetPasswordRequest(string Email, string NewPassword);
public sealed record ProvisionFieldAssociateRequest(
    string FullName,
    string Email,
    string? MobileNumber
);