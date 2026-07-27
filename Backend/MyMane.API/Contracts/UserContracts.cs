namespace MyMane.API.Contracts;

public sealed record CreateEmployeeRequest(
    string FullName,
    string Email,
    string RoleName
);

public sealed record UserResponse(int Id, string FullName, string? MobileNumber, string? Email, string RoleName, bool IsActive, bool IsRegistered, DateTime CreatedAt);
public sealed record AssignRoleRequest(int UserId, string RoleName);
