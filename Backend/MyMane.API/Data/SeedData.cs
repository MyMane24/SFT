using BCrypt.Net;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Models;

namespace MyMane.API.Data;

public static class SeedData
{
    public static async Task InitializeAsync(AppDbContext dbContext, CancellationToken ct = default)
    {
        // Ensure required tables/columns exist
        await dbContext.Database.ExecuteSqlRawAsync(
            "CREATE TABLE IF NOT EXISTS \"SiteVisitProperties\" (\"SiteVisitId\" integer NOT NULL, \"PropertyId\" integer NOT NULL, PRIMARY KEY (\"SiteVisitId\", \"PropertyId\"));",
            ct);

        await dbContext.Database.ExecuteSqlRawAsync(
            "ALTER TABLE \"SiteVisits\" ADD COLUMN IF NOT EXISTS \"ClientReaction\" character varying(500);", ct);
        await dbContext.Database.ExecuteSqlRawAsync(
            "ALTER TABLE \"SiteVisits\" ADD COLUMN IF NOT EXISTS \"Feedback\" character varying(2000);", ct);
        await dbContext.Database.ExecuteSqlRawAsync(
            "ALTER TABLE \"SiteVisits\" ADD COLUMN IF NOT EXISTS \"ClientRating\" integer;", ct);
        await dbContext.Database.ExecuteSqlRawAsync(
            "ALTER TABLE \"SiteVisits\" ADD COLUMN IF NOT EXISTS \"FeedbackSubmittedAt\" timestamp with time zone;", ct);

        // ─── 1. Roles (idempotent: ensure required roles exist) ─────
        var roleNames = new[] { "Founder", "CRS", "Field Executive" };
        var existingRoleNames = await dbContext.Roles.AsNoTracking().Select(r => r.Name).ToListAsync(ct);
        var missingRoles = roleNames.Except(existingRoleNames).ToList();
        foreach (var n in missingRoles)
            dbContext.Roles.Add(new Role { Name = n });
        if (missingRoles.Count > 0)
            await dbContext.SaveChangesAsync(ct);

        // ─── Only seed demo data if the Roles table was empty ───────
        if (existingRoleNames.Count > 0)
            return;

        var roles = await dbContext.Roles.ToDictionaryAsync(r => r.Name, r => r.Id, ct);

        // ─── 2. Users ────────────────────────────────────────────────
        var seedUsers = new[]
        {
            new { FullName = "Founder Admin",  Mobile = "9999900001", Email = "founder@company.com", Password = "Founder@123", Role = "Founder" },
            new { FullName = "Rajesh Menon",   Mobile = "9999900002", Email = "rajesh@mymane.in",   Password = "Rajesh@123", Role = "Founder" },
            new { FullName = "CRS Manager",    Mobile = "9999900003", Email = "crs@company.com",     Password = "Crs@123",    Role = "CRS" },
            new { FullName = "Priya Sharma",   Mobile = "9999900004", Email = "priya@mymane.in",     Password = "Priya@123",  Role = "CRS" },
            new { FullName = "Amit Verma",     Mobile = "9999900005", Email = "amit@mymane.in",      Password = "Amit@123",   Role = "CRS" },
            new { FullName = "Sneha Reddy",    Mobile = "9999900006", Email = "sneha@mymane.in",     Password = "Sneha@123",  Role = "CRS" },
            new { FullName = "Vikram Patel",   Mobile = "9999900007", Email = "vikram@mymane.in",    Password = "Vikram@123", Role = "CRS" },
            new { FullName = "Deepa Nair",     Mobile = "9999900008", Email = "deepa@mymane.in",     Password = "Deepa@123",  Role = "CRS" },
            new { FullName = "Karan Joshi",    Mobile = "9999900009", Email = "karan@mymane.in",     Password = "Karan@123",  Role = "CRS" },
            new { FullName = "Meera Iyer",     Mobile = "9999900010", Email = "meera@mymane.in",     Password = "Meera@123",  Role = "CRS" },
        };

        var userIds = new Dictionary<string, int>();
        foreach (var su in seedUsers)
        {
            var user = new AppUser
            {
                FullName = su.FullName,
                MobileNumber = su.Mobile,
                Email = su.Email,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(su.Password),
                RoleId = roles[su.Role],
                IsActive = true,
                IsRegistered = true,
                CreatedAt = DateTime.UtcNow.AddDays(-60),
            };
            dbContext.Users.Add(user);
            await dbContext.SaveChangesAsync(ct);
            userIds[su.Mobile] = user.Id;
        }

        // ─── 3. Leads ────────────────────────────────────────────────
        var crsMobiles = new[] { "9999900003", "9999900004", "9999900005", "9999900006", "9999900007", "9999900008", "9999900009", "9999900010" };
        var leadData = new[]
        {
            new { Name = "Arun Sharma",    Mobile = "9876543201", City = "Vidyanagar",      Budget = 4500000M,   Source = "Website",   Status = LeadStatus.Interested,         AssignTo = 0 },
            new { Name = "Priya Patel",    Mobile = "9988776655", City = "Unkal",           Budget = 5500000M,   Source = "WhatsApp",  Status = LeadStatus.NewLead,            AssignTo = 1 },
            new { Name = "Ravi Verma",     Mobile = "7766544332", City = "Rajiv Nagar",     Budget = 3800000M,   Source = "Website",   Status = LeadStatus.SiteVisitScheduled, AssignTo = 2 },
            new { Name = "Sneha Reddy",    Mobile = "8899001122", City = "Daneshwari Nagar",Budget = 6200000M,   Source = "Telephony", Status = LeadStatus.Negotiation,        AssignTo = 3 },
            new { Name = "Amit Kumar",     Mobile = "9812345678", City = "Hubballi",        Budget = 4000000M,   Source = "WhatsApp",  Status = LeadStatus.Contacted,          AssignTo = 4 },
            new { Name = "Deepa Iyer",     Mobile = "9900112233", City = "Vidyanagar",      Budget = 5200000M,   Source = "Social",    Status = LeadStatus.Interested,         AssignTo = 5 },
            new { Name = "Karan Joshi",    Mobile = "8765432109", City = "Unkal",           Budget = 4800000M,   Source = "Website",   Status = LeadStatus.NewLead,            AssignTo = 6 },
            new { Name = "Neha Gupta",     Mobile = "7766443322", City = "Rajiv Nagar",     Budget = 3500000M,   Source = "Telephony", Status = LeadStatus.NewLead,            AssignTo = 7 },
        };

        foreach (var ld in leadData)
        {
            var daysAgo = Random.Shared.Next(1, 60);
            var faId = crsMobiles.ElementAtOrDefault(ld.AssignTo);
            dbContext.Leads.Add(new Lead
            {
                LeadNumber = $"LD-{1000 + Random.Shared.Next(100, 999)}",
                Name = ld.Name,
                MobileNumber = ld.Mobile,
                City = ld.City,
                Budget = ld.Budget,
                SourceChannel = ld.Source,
                Status = ld.Status,
                LeadType = LeadType.Buyer,
                AssignedToUserId = !string.IsNullOrEmpty(faId) ? userIds.GetValueOrDefault(faId) : null,
                CreatedAt = DateTime.UtcNow.AddDays(-daysAgo),
                UpdatedAt = DateTime.UtcNow.AddDays(-daysAgo),
            });
        }
        await dbContext.SaveChangesAsync(ct);

        // ─── 4. Activity Logs ────────────────────────────────────────
        var allLeads = await dbContext.Leads.ToListAsync(ct);
        foreach (var lead in allLeads.Take(5))
        {
            dbContext.ActivityLogs.Add(new ActivityLog
            {
                UserId = lead.AssignedToUserId,
                Action = "Created lead",
                EntityType = "Lead",
                EntityId = lead.Id.ToString(),
                Timestamp = lead.CreatedAt.AddHours(Random.Shared.Next(1, 48)),
            });
        }
        await dbContext.SaveChangesAsync(ct);
    }
}
