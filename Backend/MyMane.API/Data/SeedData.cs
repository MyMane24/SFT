using Microsoft.EntityFrameworkCore;
using MyMane.API.Models;
using MyMane.API.Security;

namespace MyMane.API.Data;

public static class SeedData
{
    public static async Task InitializeAsync(AppDbContext dbContext, PasswordHasherService hasher, CancellationToken cancellationToken = default)
    {
        // Ensure required columns exist (schema was created before IsRegistered/IsVerified were added)
        // Ensure required tables exist
        await dbContext.Database.ExecuteSqlRawAsync(
            "CREATE TABLE IF NOT EXISTS \"SiteVisitProperties\" (\"SiteVisitId\" integer NOT NULL, \"PropertyId\" integer NOT NULL, PRIMARY KEY (\"SiteVisitId\", \"PropertyId\"));",
            cancellationToken);
        await dbContext.Database.ExecuteSqlRawAsync(
            "ALTER TABLE \"Users\" ADD COLUMN IF NOT EXISTS \"IsRegistered\" boolean NOT NULL DEFAULT false;",
            cancellationToken);
        await dbContext.Database.ExecuteSqlRawAsync(
            "ALTER TABLE \"Users\" ADD COLUMN IF NOT EXISTS \"IsVerified\" boolean NOT NULL DEFAULT false;",
            cancellationToken);
        await dbContext.Database.ExecuteSqlRawAsync(
            "ALTER TABLE \"SiteVisits\" ADD COLUMN IF NOT EXISTS \"AssignedById\" integer NULL;",
            cancellationToken);
        await dbContext.Database.ExecuteSqlRawAsync(
            "ALTER TABLE \"SiteVisits\" ADD COLUMN IF NOT EXISTS \"AssignedAt\" timestamp NULL;",
            cancellationToken);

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

        // Single OpsHead safeguard account - only created if Users table is completely empty
        if (!await dbContext.Users.AnyAsync(cancellationToken))
        {
            var opsHeadRole = await dbContext.Roles
                .FirstAsync(r => r.Name == "OpsHead", cancellationToken);

            dbContext.Users.Add(new AppUser
            {
                FullName = "Ops Head",
                Email = "opshead@mymane.com",
                MobileNumber = "9876543210",
                PasswordHash = hasher.HashPassword("Opshead@123"),
                RoleId = opsHeadRole.Id,
                IsActive = true,
                IsVerified = true,
                IsRegistered = true
            });

            await dbContext.SaveChangesAsync(cancellationToken);
        }

        // Seed legacy/public entity reference data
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
