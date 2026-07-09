using Microsoft.EntityFrameworkCore;
using MyMane.API.Models;
using MyMane.API.Security;

namespace MyMane.API.Data;

public static class SeedData
{
    public static async Task InitializeAsync(AppDbContext dbContext, PasswordHasherService hasher, CancellationToken cancellationToken = default)
    {
        await dbContext.Database.MigrateAsync(cancellationToken);

        var roles = new[] { "OpsHead", "SalesAssociate", "DocumentationTeam", "FieldAssociate", "CRS", "CoreTeam", "DocExecutive", "Founder" };

        foreach (var roleName in roles)
        {
            var exists = await dbContext.Roles.AnyAsync(r => r.Name == roleName, cancellationToken);
            if (!exists)
            {
                dbContext.Roles.Add(new Role { Name = roleName });
            }
        }

        await dbContext.SaveChangesAsync(cancellationToken);
        // Bootstrap OpsHead (only for first-time setup)
var opsHeadRole = await dbContext.Roles
    .FirstAsync(r => r.Name == "OpsHead", cancellationToken);

var opsHeadExists = await dbContext.Users.AnyAsync(
    u => u.Email == "ops.head@mymane.com",
    cancellationToken);

if (!opsHeadExists)
{
    dbContext.Users.Add(new AppUser
    {
        FullName = "Ops Head",
        Email = "ops.head@mymane.com",
        MobileNumber = "9876543210",
        PasswordHash = hasher.HashPassword("Ops@123"),
        RoleId = opsHeadRole.Id,
        IsActive = true,
        IsVerified = true,
        IsRegistered = true
    });

    await dbContext.SaveChangesAsync(cancellationToken);
}

        // var demoUsers = new[]
        // {
        //     new { FullName = "Admin",       Mobile = "9999999999", Password = "Admin@123",   Role = "OpsHead",       Email = "admin@mymane.local" },
        //     new { FullName = "Ops Head",    Mobile = "9999999901", Password = "Ops@123",     Role = "OpsHead",       Email = "opshead@mymane.local" },
        //     new { FullName = "Sales Assoc", Mobile = "9999999902", Password = "Sales@123",   Role = "SalesAssociate",Email = "sales@mymane.local" },
        //     new { FullName = "Field Assoc", Mobile = "9999999903", Password = "Field@123",   Role = "FieldAssociate", Email = "field@mymane.local" },
        //     new { FullName = "Doc Exec",    Mobile = "9999999904", Password = "DocExe@123",  Role = "DocExecutive",  Email = "docexe@mymane.local" },
        //     new { FullName = "Core Team",   Mobile = "9999999906", Password = "Core@123",    Role = "CoreTeam",      Email = "core@mymane.local" },
        //     new { FullName = "Founder",     Mobile = "9999999908", Password = "Founder@123", Role = "Founder",       Email = "founder@mymane.local" },
        // };

        // var roleEntities = await dbContext.Roles.ToListAsync(cancellationToken);
        // var roleMap = roleEntities.ToDictionary(r => r.Name, r => r.Id);

        // foreach (var demo in demoUsers)
        // {
        //     var exists = await dbContext.Users.AnyAsync(u => u.MobileNumber == demo.Mobile, cancellationToken);
        //     if (!exists && roleMap.TryGetValue(demo.Role, out var roleId))
        //     {
        //         dbContext.Users.Add(new AppUser
        //         {
        //             FullName = demo.FullName,
        //             MobileNumber = demo.Mobile,
        //             Email = demo.Email,
        //             PasswordHash = hasher.HashPassword(demo.Password),
        //             RoleId = roleId,
        //             IsActive = true
        //         });
        //     }
        // }

        // await dbContext.SaveChangesAsync(cancellationToken);

        // ─── Seed legacy/public entity reference data ────────────────
        var propertyTypes = new Dictionary<string, PropertyTypeName>
        {
            ["House"] = PropertyTypeName.House,
            ["Flat"] = PropertyTypeName.Flat,
            ["PG"] = PropertyTypeName.PG,
            ["Shop"] = PropertyTypeName.Shop,
            ["Plot"] = PropertyTypeName.Plot,
            ["Land"] = PropertyTypeName.Land,
            ["Agricultural"] = PropertyTypeName.Agricultural,
        };

        foreach (var (name, enumVal) in propertyTypes)
        {
            if (!await dbContext.PublicPropertyTypes.AnyAsync(pt => pt.Name == enumVal, cancellationToken))
            {
                dbContext.PublicPropertyTypes.Add(new PublicPropertyType { Name = enumVal });
            }
        }

        var listingTypes = new Dictionary<string, ListingTypeName>
        {
            ["Rent"] = ListingTypeName.Rent,
            ["Buy"] = ListingTypeName.Buy,
            ["Lease"] = ListingTypeName.Lease,
        };

        foreach (var (name, enumVal) in listingTypes)
        {
            if (!await dbContext.PublicListingTypes.AnyAsync(lt => lt.Name == enumVal, cancellationToken))
            {
                dbContext.PublicListingTypes.Add(new PublicListingType { Name = enumVal });
            }
        }

        await dbContext.SaveChangesAsync(cancellationToken);
    }
}
