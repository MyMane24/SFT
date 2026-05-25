using Microsoft.EntityFrameworkCore;
using MyMane.API.Models;
using MyMane.API.Security;

namespace MyMane.API.Data;

public static class SeedData
{
    public static async Task InitializeAsync(AppDbContext dbContext, PasswordHasherService hasher, CancellationToken cancellationToken = default)
    {
        // Apply pending migrations
        await dbContext.Database.MigrateAsync(cancellationToken);

        var roles = new[] { "OpsHead", "SalesAssociate", "DocumentationTeam", "FieldAssociate" };

        foreach (var roleName in roles)
        {
            var exists = await dbContext.Roles.AnyAsync(r => r.Name == roleName, cancellationToken);
            if (!exists)
            {
                dbContext.Roles.Add(new Role { Name = roleName });
            }
        }

        await dbContext.SaveChangesAsync(cancellationToken);

        // Create default admin if none exists
        var adminMobile = "9999999999";
        var admin = await dbContext.Users.FirstOrDefaultAsync(u => u.MobileNumber == adminMobile, cancellationToken);
        if (admin is null)
        {
            var opsRole = await dbContext.Roles.FirstOrDefaultAsync(r => r.Name == "OpsHead", cancellationToken);
            var user = new AppUser
            {
                FullName = "Admin",
                MobileNumber = adminMobile,
                Email = "admin@mymane.local",
                PasswordHash = hasher.HashPassword("Admin@123"),
                RoleId = opsRole?.Id ?? 0,
                IsActive = true
            };

            dbContext.Users.Add(user);
            await dbContext.SaveChangesAsync(cancellationToken);
        }
    }
}
