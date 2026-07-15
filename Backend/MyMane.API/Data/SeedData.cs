using Microsoft.EntityFrameworkCore;
using MyMane.API.Models;
using MyMane.API.Security;

namespace MyMane.API.Data;

public static class SeedData
{
    public static async Task InitializeAsync(AppDbContext dbContext, PasswordHasherService hasher, CancellationToken ct = default)
    {
        // Ensure required tables/columns exist
        await dbContext.Database.ExecuteSqlRawAsync(
            "CREATE TABLE IF NOT EXISTS \"SiteVisitProperties\" (\"SiteVisitId\" integer NOT NULL, \"PropertyId\" integer NOT NULL, PRIMARY KEY (\"SiteVisitId\", \"PropertyId\"));",
            ct);
        await dbContext.Database.ExecuteSqlRawAsync(
            "ALTER TABLE \"Users\" ADD COLUMN IF NOT EXISTS \"IsRegistered\" boolean NOT NULL DEFAULT false;",
            ct);
        await dbContext.Database.ExecuteSqlRawAsync(
            "ALTER TABLE \"Users\" ADD COLUMN IF NOT EXISTS \"IsVerified\" boolean NOT NULL DEFAULT false;",
            ct);
        await dbContext.Database.ExecuteSqlRawAsync(
            "ALTER TABLE \"SiteVisits\" ADD COLUMN IF NOT EXISTS \"AssignedById\" integer NULL;",
            ct);
        await dbContext.Database.ExecuteSqlRawAsync(
            "ALTER TABLE \"SiteVisits\" ADD COLUMN IF NOT EXISTS \"AssignedAt\" timestamp NULL;",
            ct);

        // ─── Only seed if Roles table is empty ───────────────────────
        if (await dbContext.Roles.AnyAsync(ct))
            return;

        // ─── 1. Roles ────────────────────────────────────────────────
        var roleNames = new[] { "OpsHead", "SalesAssociate", "DocumentationTeam", "FieldAssociate", "CRS", "CoreTeam", "DocExecutive", "Founder" };
        foreach (var n in roleNames)
            dbContext.Roles.Add(new Role { Name = n });
        await dbContext.SaveChangesAsync(ct);

        var roles = await dbContext.Roles.ToDictionaryAsync(r => r.Name, r => r.Id, ct);

        // ─── 2. Users ────────────────────────────────────────────────
        var seedUsers = new[]
        {
            new { FullName = "Founder Admin",  Email = "founder@company.com",      Password = "Founder@123",  Role = "Founder",           Mobile = "9999900001" },
            new { FullName = "Ops Head",       Email = "ops.head@company.com",     Password = "Ops@123",      Role = "OpsHead",           Mobile = "9999900002" },
            new { FullName = "CRS Manager",    Email = "crs@company.com",          Password = "Crs@123",      Role = "CRS",               Mobile = "9999900003" },
            new { FullName = "Sales Associate",Email = "sales.associate@company.com",Password = "Sales@123", Role = "SalesAssociate",    Mobile = "9999900004" },
            new { FullName = "Core Team Lead", Email = "core.team@company.com",    Password = "Core@123",     Role = "CoreTeam",          Mobile = "9999900005" },
            new { FullName = "Doc Executive",  Email = "doc.executive@company.com",Password = "DocExe@123",   Role = "DocExecutive",      Mobile = "9999900006" },
            new { FullName = "Arun Kumar",     Email = "arun.fa@company.com",      Password = "Field@123",    Role = "FieldAssociate",    Mobile = "9999900010" },
            new { FullName = "Priya Sharma",   Email = "priya.fa@company.com",     Password = "Field@123",    Role = "FieldAssociate",    Mobile = "9999900011" },
            new { FullName = "Rahul Verma",    Email = "rahul.fa@company.com",     Password = "Field@123",    Role = "FieldAssociate",    Mobile = "9999900012" },
            new { FullName = "Anjali Reddy",   Email = "anjali.fa@company.com",    Password = "Field@123",    Role = "FieldAssociate",    Mobile = "9999900013" },
            new { FullName = "Vikram Singh",   Email = "vikram.fa@company.com",    Password = "Field@123",    Role = "FieldAssociate",    Mobile = "9999900014" }
        };

        var userIds = new Dictionary<string, int>();
        foreach (var su in seedUsers)
        {
            var user = new AppUser
            {
                FullName = su.FullName,
                Email = su.Email,
                MobileNumber = su.Mobile,
                PasswordHash = hasher.HashPassword(su.Password),
                RoleId = roles[su.Role],
                IsActive = true,
                IsRegistered = true,
                IsVerified = true,
                CreatedAt = DateTime.UtcNow.AddDays(-60),
            };
            dbContext.Users.Add(user);
            await dbContext.SaveChangesAsync(ct);
            userIds[su.Email] = user.Id;
        }

        // ─── 3. Leads ────────────────────────────────────────────────
        var leadData = new[]
        {
            new { Name = "Arun Sharma",    Mobile = "9876543201", City = "HSR Layout",       Budget = 6000000M,   Source = "Website",   Status = LeadStatus.Interested,         AssignTo = "arun.fa@company.com" },
            new { Name = "Priya Patel",    Mobile = "9988776655", City = "Whitefield",       Budget = 9000000M,   Source = "WhatsApp",  Status = LeadStatus.NewLead,            AssignTo = "priya.fa@company.com" },
            new { Name = "Ravi Verma",     Mobile = "7766544332", City = "Electronic City",  Budget = 5000000M,   Source = "Website",   Status = LeadStatus.SiteVisitScheduled, AssignTo = "rahul.fa@company.com" },
            new { Name = "Sneha Reddy",    Mobile = "8899001122", City = "Sarjapur Road",    Budget = 15000000M,  Source = "Telephony", Status = LeadStatus.Negotiation,        AssignTo = "anjali.fa@company.com" },
            new { Name = "Amit Kumar",     Mobile = "9812345678", City = "Hebbal",           Budget = 7500000M,   Source = "WhatsApp",  Status = LeadStatus.Contacted,          AssignTo = "vikram.fa@company.com" },
            new { Name = "Deepa Iyer",     Mobile = "9900112233", City = "Indiranagar",      Budget = 10000000M,  Source = "Social",    Status = LeadStatus.Interested,         AssignTo = "arun.fa@company.com" },
            new { Name = "Karan Joshi",    Mobile = "8765432109", City = "JP Nagar",         Budget = 12000000M,  Source = "Website",   Status = LeadStatus.PaymentPending,     AssignTo = "priya.fa@company.com" },
            new { Name = "Neha Gupta",     Mobile = "7766443322", City = "BTM Layout",       Budget = 5500000M,   Source = "Telephony", Status = LeadStatus.NewLead,            AssignTo = "rahul.fa@company.com" },
            new { Name = "Vikram Singh",   Mobile = "8899778866", City = "Yelahanka",        Budget = 8500000M,   Source = "WhatsApp",  Status = LeadStatus.Interested,         AssignTo = "anjali.fa@company.com" },
            new { Name = "Pooja Desai",    Mobile = "9988007766", City = "Marathahalli",     Budget = 7000000M,   Source = "Social",    Status = LeadStatus.SiteVisitScheduled, AssignTo = "vikram.fa@company.com" },
            new { Name = "Rahul Mehta",    Mobile = "8877654433", City = "Koramangala",      Budget = 13000000M,  Source = "Website",   Status = LeadStatus.Negotiation,        AssignTo = "arun.fa@company.com" },
            new { Name = "Anita Nair",     Mobile = "9654321098", City = "Banashankari",     Budget = 4500000M,   Source = "Telephony", Status = LeadStatus.NewLead,            AssignTo = "priya.fa@company.com" },
            new { Name = "Suresh Babu",    Mobile = "7788990011", City = "Bellandur",        Budget = 10000000M,  Source = "WhatsApp",  Status = LeadStatus.Contacted,          AssignTo = "rahul.fa@company.com" },
            new { Name = "Meera Krishnan", Mobile = "9012345678", City = "Jayanagar",        Budget = 8000000M,   Source = "Social",    Status = LeadStatus.SiteVisitScheduled, AssignTo = "anjali.fa@company.com" },
            new { Name = "Gaurav Yadav",   Mobile = "9922334455", City = "Yeshwanthpur",     Budget = 6000000M,   Source = "Website",   Status = LeadStatus.NewLead,            AssignTo = "vikram.fa@company.com" },
            new { Name = "Lakshmi Nair",   Mobile = "9876012345", City = "Whitefield",       Budget = 8500000M,   Source = "WhatsApp",  Status = LeadStatus.Paid,               AssignTo = "arun.fa@company.com" },
            new { Name = "Manoj Tiwari",   Mobile = "9988122334", City = "Electronic City",  Budget = 9500000M,   Source = "Website",   Status = LeadStatus.Closed,             AssignTo = "priya.fa@company.com" },
            new { Name = "Kavita Singh",   Mobile = "7766551122", City = "HSR Layout",       Budget = 7000000M,   Source = "Telephony", Status = LeadStatus.Lost,               AssignTo = "rahul.fa@company.com" },
            new { Name = "Rajesh Khanna",  Mobile = "8899001122", City = "Koramangala",      Budget = 11000000M,  Source = "WhatsApp",  Status = LeadStatus.Paid,               AssignTo = "anjali.fa@company.com" },
            new { Name = "Divya Menon",    Mobile = "9988007766", City = "JP Nagar",         Budget = 6500000M,   Source = "Social",    Status = LeadStatus.Closed,             AssignTo = "vikram.fa@company.com" },
        };

        foreach (var ld in leadData)
        {
            var daysAgo = Random.Shared.Next(1, 60);
            var faId = userIds.GetValueOrDefault(ld.AssignTo);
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
                AssignedToUserId = faId > 0 ? faId : null,
                CreatedAt = DateTime.UtcNow.AddDays(-daysAgo),
                UpdatedAt = DateTime.UtcNow.AddDays(-daysAgo),
            });
        }
        await dbContext.SaveChangesAsync(ct);
        var allLeads = await dbContext.Leads.ToListAsync(ct);

        // ─── 4. Properties ───────────────────────────────────────────
        var propertyData = new[]
        {
            new { Owner = "Suresh Kapoor",   Mobile = "9876500001", Type = "Apartment", Locality = "HSR Layout",      Price = 5500000M,  Beds = 2, Area = 1200M,  Code = "PROP-001" },
            new { Owner = "Meena Iyer",      Mobile = "9876500002", Type = "Villa",     Locality = "Whitefield",      Price = 8500000M,  Beds = 3, Area = 2000M,  Code = "PROP-002" },
            new { Owner = "Rajesh Gupta",    Mobile = "9876500003", Type = "Apartment", Locality = "Electronic City", Price = 4800000M,  Beds = 2, Area = 1100M,  Code = "PROP-003" },
            new { Owner = "Anita Desai",     Mobile = "9876500004", Type = "Penthouse", Locality = "Sarjapur Road",    Price = 14000000M, Beds = 4, Area = 2800M,  Code = "PROP-004" },
            new { Owner = "Vijay Kumar",     Mobile = "9876500005", Type = "Apartment", Locality = "Hebbal",           Price = 7200000M,  Beds = 3, Area = 1500M,  Code = "PROP-005" },
            new { Owner = "Lakshmi Narayan", Mobile = "9876500006", Type = "Duplex",    Locality = "Indiranagar",      Price = 9500000M,  Beds = 3, Area = 2200M,  Code = "PROP-006" },
            new { Owner = "Sunil Shetty",    Mobile = "9876500007", Type = "Apartment", Locality = "JP Nagar",         Price = 11500000M, Beds = 3, Area = 1800M,  Code = "PROP-007" },
            new { Owner = "Kavita Bhat",     Mobile = "9876500008", Type = "Apartment", Locality = "BTM Layout",       Price = 5200000M,  Beds = 2, Area = 1000M,  Code = "PROP-008" },
            new { Owner = "Arun Prakash",    Mobile = "9876500009", Type = "Villa",     Locality = "Yelahanka",        Price = 8000000M,  Beds = 3, Area = 2100M,  Code = "PROP-009" },
            new { Owner = "Priya Rao",       Mobile = "9876500010", Type = "Apartment", Locality = "Marathahalli",     Price = 6800000M,  Beds = 2, Area = 1300M,  Code = "PROP-010" },
            new { Owner = "Rohan Das",       Mobile = "9876500011", Type = "Penthouse", Locality = "Koramangala",      Price = 12500000M, Beds = 4, Area = 2600M,  Code = "PROP-011" },
            new { Owner = "Deepa Nair",      Mobile = "9876500012", Type = "Studio",    Locality = "Banashankari",     Price = 4200000M,  Beds = 1, Area = 600M,   Code = "PROP-012" },
            new { Owner = "Mohan Reddy",     Mobile = "9876500013", Type = "Apartment", Locality = "Bellandur",        Price = 9800000M,  Beds = 3, Area = 1600M,  Code = "PROP-013" },
            new { Owner = "Shweta Joshi",    Mobile = "9876500014", Type = "Apartment", Locality = "Jayanagar",        Price = 7800000M,  Beds = 2, Area = 1400M,  Code = "PROP-014" },
            new { Owner = "Amit Agarwal",    Mobile = "9876500015", Type = "Apartment", Locality = "Yeshwanthpur",     Price = 5800000M,  Beds = 2, Area = 1100M,  Code = "PROP-015" },
            new { Owner = "Nisha Kapoor",    Mobile = "9876500016", Type = "Villa",     Locality = "Whitefield",       Price = 9200000M,  Beds = 3, Area = 2300M,  Code = "PROP-016" },
            new { Owner = "Ravi Shankar",    Mobile = "9876500017", Type = "Plot",      Locality = "Electronic City",  Price = 3500000M,  Beds = 0, Area = 1500M,  Code = "PROP-017" },
            new { Owner = "Pooja Malhotra",  Mobile = "9876500018", Type = "Apartment", Locality = "HSR Layout",       Price = 6200000M,  Beds = 2, Area = 1250M,  Code = "PROP-018" },
            new { Owner = "Kiran Das",       Mobile = "9876500019", Type = "Duplex",    Locality = "Indiranagar",      Price = 10500000M, Beds = 3, Area = 2400M,  Code = "PROP-019" },
            new { Owner = "Aditya Sen",      Mobile = "9876500020", Type = "Apartment", Locality = "Koramangala",      Price = 8800000M,  Beds = 3, Area = 1550M,  Code = "PROP-020" },
            new { Owner = "Farhan Ali",      Mobile = "9876500021", Type = "Shop",      Locality = "MG Road",          Price = 25000000M, Beds = 0, Area = 800M,   Code = "PROP-021" },
            new { Owner = "Rekha Sharma",    Mobile = "9876500022", Type = "Apartment", Locality = "BTM Layout",       Price = 4900000M,  Beds = 2, Area = 950M,   Code = "PROP-022" },
            new { Owner = "Varun Jain",      Mobile = "9876500023", Type = "Plot",      Locality = "Hebbal",          Price = 4500000M,  Beds = 0, Area = 1800M,  Code = "PROP-023" },
            new { Owner = "Sonia Mehta",     Mobile = "9876500024", Type = "Apartment", Locality = "Marathahalli",     Price = 6500000M,  Beds = 2, Area = 1200M,  Code = "PROP-024" },
            new { Owner = "Dinesh Patel",    Mobile = "9876500025", Type = "Villa",     Locality = "Sarjapur Road",    Price = 13500000M, Beds = 4, Area = 3000M,  Code = "PROP-025" },
            new { Owner = "Neha Agarwal",    Mobile = "9876500026", Type = "Apartment", Locality = "Jayanagar",        Price = 7200000M,  Beds = 3, Area = 1400M,  Code = "PROP-026" },
            new { Owner = "Prakash Kumar",   Mobile = "9876500027", Type = "Land",      Locality = "Yelahanka",       Price = 28000000M, Beds = 0, Area = 6000M,  Code = "PROP-027" },
            new { Owner = "Swati Pandey",    Mobile = "9876500028", Type = "Apartment", Locality = "Whitefield",       Price = 7800000M,  Beds = 3, Area = 1450M,  Code = "PROP-028" },
            new { Owner = "Rohit Khanna",    Mobile = "9876500029", Type = "Penthouse", Locality = "Bellandur",        Price = 16000000M, Beds = 4, Area = 2700M,  Code = "PROP-029" },
            new { Owner = "Ananya Rao",      Mobile = "9876500030", Type = "Studio",    Locality = "Banashankari",     Price = 3800000M,  Beds = 1, Area = 500M,   Code = "PROP-030" },
        };

        var coreTeamId = userIds.GetValueOrDefault("core.team@company.com");
        foreach (var pd in propertyData)
        {
            dbContext.Properties.Add(new Property
            {
                PropertyCode = pd.Code,
                OwnerName = pd.Owner,
                OwnerMobile = pd.Mobile,
                Type = pd.Type,
                Locality = pd.Locality,
                Price = pd.Price,
                Bedrooms = pd.Beds,
                AreaSqFt = pd.Area,
                Status = PropertyStatus.Published,
                IsPublished = true,
                VerifiedById = coreTeamId > 0 ? coreTeamId : null,
                VerifiedAt = DateTime.UtcNow.AddDays(-Random.Shared.Next(1, 30)),
                CreatedAt = DateTime.UtcNow.AddDays(-Random.Shared.Next(30, 90)),
                UpdatedAt = DateTime.UtcNow.AddDays(-Random.Shared.Next(1, 30)),
                UrgencyScore = Random.Shared.Next(1, 10),
            });
        }
        await dbContext.SaveChangesAsync(ct);
        var allProperties = await dbContext.Properties.ToListAsync(ct);

        // ─── 5. Site Visits ──────────────────────────────────────────
        var statusValues = new[] { SiteVisitStatus.Assigned, SiteVisitStatus.InProgress, SiteVisitStatus.Completed, SiteVisitStatus.Cancelled };
        var faEmails = new[] { "arun.fa@company.com", "priya.fa@company.com", "rahul.fa@company.com", "anjali.fa@company.com", "vikram.fa@company.com" };

        for (int i = 0; i < 10 && i < allLeads.Count; i++)
        {
            var lead = allLeads[i];
            var status = statusValues[i % statusValues.Length];
            var faEmail = faEmails[i % faEmails.Length];
            var faId = userIds.GetValueOrDefault(faEmail);
            var opsId = userIds.GetValueOrDefault("ops.head@company.com");
            var scheduled = DateTime.UtcNow.AddDays(Random.Shared.Next(-10, 15)).AddHours(Random.Shared.Next(9, 18));

            var visit = new SiteVisit
            {
                LeadId = lead.Id,
                FieldAssociateId = faId > 0 ? faId : null,
                AssignedById = opsId > 0 ? opsId : null,
                ScheduledAt = scheduled,
                AssignedAt = DateTime.UtcNow.AddDays(-Random.Shared.Next(1, 5)),
                MeetingPoint = $"{lead.City} — Main Gate",
                Status = status,
                CompletedAt = status == SiteVisitStatus.Completed ? scheduled.AddHours(1.5) : null,
                Remarks = status == SiteVisitStatus.Completed ? "Visit completed successfully. Customer interested." : null,
                Latitude = 12.97M + (decimal)Random.Shared.NextDouble() * 0.1M,
                Longitude = 77.59M + (decimal)Random.Shared.NextDouble() * 0.1M,
            };
            dbContext.SiteVisits.Add(visit);
            await dbContext.SaveChangesAsync(ct);

            // Assign 1-3 properties to this visit
            var visitProps = allProperties.OrderBy(_ => Random.Shared.Next()).Take(Random.Shared.Next(1, 4)).ToList();
            foreach (var p in visitProps)
                dbContext.SiteVisitProperties.Add(new SiteVisitProperty { SiteVisitId = visit.Id, PropertyId = p.Id });
        }
        await dbContext.SaveChangesAsync(ct);

        // ─── 6. Activity Logs ────────────────────────────────────────
        var actions = new[] { "Created lead", "Updated lead status", "Assigned field associate", "Scheduled site visit", "Completed site visit", "Created property", "Verified property", "Created payment" };
        var entityTypes = new[] { "Lead", "Property", "SiteVisit", "Payment" };

        foreach (var lead in allLeads.Take(10))
        {
            dbContext.ActivityLogs.Add(new ActivityLog
            {
                UserId = lead.AssignedToUserId,
                Action = actions[Random.Shared.Next(actions.Length)],
                EntityType = "Lead",
                EntityId = lead.Id.ToString(),
                Timestamp = lead.CreatedAt.AddHours(Random.Shared.Next(1, 48)),
            });
        }

        foreach (var prop in allProperties.Take(10))
        {
            dbContext.ActivityLogs.Add(new ActivityLog
            {
                UserId = coreTeamId > 0 ? coreTeamId : null,
                Action = "Verified property",
                EntityType = "Property",
                EntityId = prop.Id.ToString(),
                Timestamp = prop.CreatedAt.AddHours(Random.Shared.Next(1, 72)),
            });
        }

        await dbContext.SaveChangesAsync(ct);

        // ─── 7. Demo Leads with Pending Payments ────────────────────
        var demoLeadData = new[]
        {
            new { Name = "Arjun Mehta",      Mobile = "9845100001", City = "HSR Layout",      Budget = 7500000M,  Source = "WhatsApp" },
            new { Name = "Sneha Iyer",        Mobile = "9845100002", City = "Whitefield",      Budget = 9200000M,  Source = "Website" },
            new { Name = "Rohit Verma",       Mobile = "9845100003", City = "Electronic City", Budget = 5800000M,  Source = "Telephony" },
            new { Name = "Divya Nair",        Mobile = "9845100004", City = "Sarjapur Road",   Budget = 12000000M, Source = "WhatsApp" },
            new { Name = "Karthik Reddy",     Mobile = "9845100005", City = "Hebbal",          Budget = 8500000M,  Source = "Social" },
            new { Name = "Pooja Sharma",      Mobile = "9845100006", City = "Indiranagar",     Budget = 11000000M, Source = "Website" },
            new { Name = "Vikram Patel",      Mobile = "9845100007", City = "JP Nagar",        Budget = 6500000M,  Source = "WhatsApp" },
            new { Name = "Ananya Gupta",      Mobile = "9845100008", City = "BTM Layout",      Budget = 7000000M,  Source = "Telephony" },
            new { Name = "Suresh Kumar",      Mobile = "9845100009", City = "Koramangala",     Budget = 10500000M, Source = "Website" },
            new { Name = "Meera Joshi",       Mobile = "9845100010", City = "Jayanagar",       Budget = 8000000M,  Source = "Social" },
        };

        var crsId = userIds.GetValueOrDefault("crs@company.com");
        foreach (var dl in demoLeadData)
        {
            var lead = new Lead
            {
                LeadNumber = $"LD-{2000 + Random.Shared.Next(100, 999)}",
                Name = dl.Name,
                MobileNumber = dl.Mobile,
                City = dl.City,
                Budget = dl.Budget,
                SourceChannel = dl.Source,
                Status = LeadStatus.SiteVisitScheduled,
                LeadType = LeadType.Buyer,
                AssignedToUserId = crsId > 0 ? crsId : null,
                CreatedAt = DateTime.UtcNow.AddDays(-Random.Shared.Next(1, 14)),
                UpdatedAt = DateTime.UtcNow.AddDays(-Random.Shared.Next(1, 7)),
            };
            dbContext.Leads.Add(lead);
            await dbContext.SaveChangesAsync(ct);

            dbContext.Payments.Add(new Payment
            {
                LeadId = lead.Id,
                Amount = 300m,
                CreditsGranted = 0,
                Status = PaymentStatus.Pending,
                ExpiresAt = DateTime.UtcNow.AddDays(7),
                CreatedAt = DateTime.UtcNow,
            });
        }
        await dbContext.SaveChangesAsync(ct);
    }
}
