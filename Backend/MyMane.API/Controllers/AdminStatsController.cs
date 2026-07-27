using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Data;
using MyMane.API.Models;

namespace MyMane.API.Controllers;

[Route("api/admin/stats")]
[ApiController]
public class AdminStatsController : ControllerBase
{
    private readonly AppDbContext _db;

    public AdminStatsController(AppDbContext db)
    {
        _db = db;
    }

    private sealed class CityCount
    {
        public string City { get; set; } = string.Empty;
        public int Count { get; set; }
    }

    private sealed class ChartData
    {
        public string Label { get; set; } = string.Empty;
        public int Value { get; set; }
    }

    private sealed class TimeSeries
    {
        public string Period { get; set; } = string.Empty;
        public int Count { get; set; }
    }

    private sealed class TrendMetric
    {
        public int Current { get; set; }
        public int Previous { get; set; }
        public int Delta { get; set; }
        public double PercentChange { get; set; }
    }

    [HttpGet("overview")]
    public async Task<IActionResult> GetOverview()
    {
        var now = DateTime.UtcNow;
        var thirtyDaysAgo = now.AddDays(-30);

        var totalProperties = await _db.Properties.CountAsync();
        var approvedProperties = await _db.Properties.CountAsync(p => p.Status == PropertyStatus.Verified);
        var pendingProperties = await _db.Properties.CountAsync(p => p.Status == PropertyStatus.Draft || p.Status == PropertyStatus.VerificationPending);
        var rejectedProperties = await _db.Properties.CountAsync(p => p.Status == PropertyStatus.Archived);
        var soldProperties = await _db.Properties.CountAsync(p => p.Status == PropertyStatus.SoldRented);
        var draftProperties = await _db.PropertyDrafts.CountAsync();
        var totalUsers = await _db.Users.CountAsync();
        var newListingsLast30Days = await _db.Properties.CountAsync(p => p.CreatedAt >= thirtyDaysAgo);

        return Ok(new
        {
            TotalProperties = totalProperties,
            ApprovedProperties = approvedProperties,
            PendingProperties = pendingProperties,
            RejectedProperties = rejectedProperties,
            SoldProperties = soldProperties,
            DraftProperties = draftProperties,
            TotalUsers = totalUsers,
            NewListingsLast30Days = newListingsLast30Days
        });
    }

    [HttpGet("overview-trends")]
    public async Task<IActionResult> GetOverviewTrends()
    {
        var now = DateTime.UtcNow;
        var currentStart = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);
        var currentEnd = currentStart.AddMonths(1);
        var previousStart = currentStart.AddMonths(-1);
        var previousEnd = currentStart;

        static TrendMetric BuildTrend(int current, int previous)
        {
            var delta = current - previous;
            double percentChange;
            if (previous == 0)
                percentChange = current == 0 ? 0 : 100;
            else
                percentChange = Math.Round((delta / (double)previous) * 100, 1);
            return new TrendMetric
            {
                Current = current,
                Previous = previous,
                Delta = delta,
                PercentChange = percentChange
            };
        }

        var totalPropertiesCurrent = await _db.Properties.CountAsync(p => p.CreatedAt >= currentStart && p.CreatedAt < currentEnd);
        var totalPropertiesPrevious = await _db.Properties.CountAsync(p => p.CreatedAt >= previousStart && p.CreatedAt < previousEnd);

        var pendingCurrent = await _db.Properties.CountAsync(p => (p.Status == PropertyStatus.Draft || p.Status == PropertyStatus.VerificationPending) && p.CreatedAt >= currentStart && p.CreatedAt < currentEnd);
        var pendingPrevious = await _db.Properties.CountAsync(p => (p.Status == PropertyStatus.Draft || p.Status == PropertyStatus.VerificationPending) && p.CreatedAt >= previousStart && p.CreatedAt < previousEnd);

        var approvedCurrent = await _db.Properties.CountAsync(p => p.Status == PropertyStatus.Verified && p.CreatedAt >= currentStart && p.CreatedAt < currentEnd);
        var approvedPrevious = await _db.Properties.CountAsync(p => p.Status == PropertyStatus.Verified && p.CreatedAt >= previousStart && p.CreatedAt < previousEnd);

        var rejectedCurrent = await _db.Properties.CountAsync(p => p.Status == PropertyStatus.Archived && p.CreatedAt >= currentStart && p.CreatedAt < currentEnd);
        var rejectedPrevious = await _db.Properties.CountAsync(p => p.Status == PropertyStatus.Archived && p.CreatedAt >= previousStart && p.CreatedAt < previousEnd);

        var soldCurrent = await _db.Properties.CountAsync(p => p.Status == PropertyStatus.SoldRented && p.CreatedAt >= currentStart && p.CreatedAt < currentEnd);
        var soldPrevious = await _db.Properties.CountAsync(p => p.Status == PropertyStatus.SoldRented && p.CreatedAt >= previousStart && p.CreatedAt < previousEnd);

        var totalUsersCurrent = await _db.Users.CountAsync(u => u.CreatedAt >= currentStart && u.CreatedAt < currentEnd);
        var totalUsersPrevious = await _db.Users.CountAsync(u => u.CreatedAt >= previousStart && u.CreatedAt < previousEnd);

        var draftsCurrent = await _db.PropertyDrafts.CountAsync(d => d.UpdatedAt >= currentStart && d.UpdatedAt < currentEnd);
        var draftsPrevious = await _db.PropertyDrafts.CountAsync(d => d.UpdatedAt >= previousStart && d.UpdatedAt < previousEnd);

        return Ok(new
        {
            PeriodStart = currentStart,
            PeriodEnd = currentEnd,
            PreviousPeriodStart = previousStart,
            PreviousPeriodEnd = previousEnd,
            TotalProperties = BuildTrend(totalPropertiesCurrent, totalPropertiesPrevious),
            PendingApprovals = BuildTrend(pendingCurrent, pendingPrevious),
            TotalUsers = BuildTrend(totalUsersCurrent, totalUsersPrevious),
            Approved = BuildTrend(approvedCurrent, approvedPrevious),
            Rejected = BuildTrend(rejectedCurrent, rejectedPrevious),
            Sold = BuildTrend(soldCurrent, soldPrevious),
            Draft = BuildTrend(draftsCurrent, draftsPrevious)
        });
    }

    [HttpGet("listings-by-type")]
    public async Task<IActionResult> GetListingsByType()
    {
        var data = await _db.Properties
            .Where(p => p.PropertyTypeId != null)
            .Include(p => p.PropertyType)
            .GroupBy(p => p.PropertyType!.Name)
            .Select(g => new ChartData
            {
                Label = g.Key.ToString(),
                Value = g.Count()
            })
            .ToListAsync();

        return Ok(data);
    }

    [HttpGet("approved/property-types")]
    public async Task<IActionResult> GetApprovedPropertyTypes()
    {
        var data = await _db.Properties
            .Where(p => p.Status == PropertyStatus.Verified && p.PropertyTypeId != null)
            .Include(p => p.PropertyType)
            .GroupBy(p => p.PropertyType!.Name)
            .Select(g => new ChartData
            {
                Label = g.Key.ToString(),
                Value = g.Count()
            })
            .ToListAsync();

        return Ok(data);
    }

    [HttpGet("approved/listing-types")]
    public async Task<IActionResult> GetApprovedListingTypes()
    {
        var data = await _db.Properties
            .Where(p => p.Status == PropertyStatus.Verified && p.ListingTypeId != null)
            .Include(p => p.ListingType)
            .GroupBy(p => p.ListingType!.Name)
            .Select(g => new ChartData
            {
                Label = g.Key.ToString(),
                Value = g.Count()
            })
            .ToListAsync();

        return Ok(data);
    }

    [HttpGet("properties-by-location")]
    public async Task<IActionResult> GetPropertiesByLocation()
    {
        var houseCounts = await _db.HouseFlatDetails
            .Where(d => d.LocationId != null)
            .Join(_db.Locations, d => d.LocationId, l => l.Id, (d, l) => l.City)
            .GroupBy(city => city)
            .Select(g => new CityCount { City = g.Key, Count = g.Count() })
            .ToListAsync();

        var shopCounts = await _db.ShopDetails
            .Where(d => d.LocationId != null)
            .Join(_db.Locations, d => d.LocationId, l => l.Id, (d, l) => l.City)
            .GroupBy(city => city)
            .Select(g => new CityCount { City = g.Key, Count = g.Count() })
            .ToListAsync();

        var commercialCounts = await _db.CommercialLandDetails
            .Where(d => d.LocationId != null)
            .Join(_db.Locations, d => d.LocationId, l => l.Id, (d, l) => l.City)
            .GroupBy(city => city)
            .Select(g => new CityCount { City = g.Key, Count = g.Count() })
            .ToListAsync();

        var pgCounts = await _db.PgDetails
            .Where(d => d.LocationId != null)
            .Join(_db.Locations, d => d.LocationId, l => l.Id, (d, l) => l.City)
            .GroupBy(city => city)
            .Select(g => new CityCount { City = g.Key, Count = g.Count() })
            .ToListAsync();

        var combined = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);

        void AddCounts(IEnumerable<CityCount> counts)
        {
            foreach (var entry in counts)
            {
                if (entry == null || string.IsNullOrWhiteSpace(entry.City)) continue;
                if (!combined.ContainsKey(entry.City))
                    combined[entry.City] = 0;
                combined[entry.City] += entry.Count;
            }
        }

        AddCounts(houseCounts);
        AddCounts(shopCounts);
        AddCounts(commercialCounts);
        AddCounts(pgCounts);

        var data = combined
            .OrderByDescending(kv => kv.Value)
            .Take(8)
            .Select(kv => new ChartData { Label = kv.Key, Value = kv.Value })
            .ToList();

        return Ok(data);
    }

    [HttpGet("listings-by-status")]
    public async Task<IActionResult> GetListingsByStatus()
    {
        var grouped = await _db.Properties
            .GroupBy(p => p.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync();

        var data = grouped
            .Select(g => new ChartData { Label = g.Status.ToString(), Value = g.Count })
            .ToList();

        return Ok(data);
    }

    [HttpGet("listings-by-listing-type")]
    public async Task<IActionResult> GetListingsByListingType()
    {
        var grouped = await _db.Properties
            .Where(p => p.ListingTypeId != null)
            .Join(_db.PublicListingTypes, p => p.ListingTypeId, lt => lt.Id, (p, lt) => lt.Name)
            .GroupBy(name => name)
            .Select(g => new { Name = g.Key, Count = g.Count() })
            .ToListAsync();

        var data = grouped
            .Select(g => new ChartData { Label = g.Name.ToString(), Value = g.Count })
            .ToList();

        return Ok(data);
    }

    [HttpGet("requirements-by-listing-type")]
    public async Task<IActionResult> GetRequirementsByListingType()
    {
        var grouped = await _db.PropertyRequirements
            .GroupBy(r => r.ListingType)
            .Select(g => new { Type = g.Key, Count = g.Count() })
            .ToListAsync();

        var data = grouped
            .Select(g => new ChartData { Label = g.Type.ToString(), Value = g.Count })
            .ToList();

        return Ok(data);
    }

    [HttpGet("saves-trend")]
    public async Task<IActionResult> GetSavesTrend()
    {
        var data = await _db.SavedItems
            .GroupBy(s => new { s.SavedAt.Year, s.SavedAt.Month })
            .OrderBy(g => g.Key.Year)
            .ThenBy(g => g.Key.Month)
            .Select(g => new TimeSeries
            {
                Period = $"{g.Key.Year}-{g.Key.Month:D2}",
                Count = g.Count()
            })
            .ToListAsync();

        return Ok(data);
    }

    [HttpGet("top-saved-properties")]
    public async Task<IActionResult> GetTopSavedProperties()
    {
        var data = await _db.SavedItems
            .GroupBy(s => s.PropertyId)
            .Select(g => new { PropertyId = g.Key, Count = g.Count() })
            .OrderByDescending(g => g.Count)
            .Take(10)
            .ToListAsync();

        var result = data
            .Select(d => new ChartData { Label = $"Property #{d.PropertyId}", Value = d.Count })
            .ToList();

        return Ok(result);
    }

    [HttpGet("reviews-distribution")]
    public async Task<IActionResult> GetReviewsDistribution()
    {
        var grouped = await _db.Reviews
            .GroupBy(r => r.Rating)
            .Select(g => new { Rating = g.Key, Count = g.Count() })
            .ToListAsync();

        var counts = grouped.ToDictionary(g => g.Rating, g => g.Count);
        var data = Enumerable.Range(1, 5)
            .Select(rating => new ChartData
            {
                Label = rating.ToString(),
                Value = counts.TryGetValue(rating, out var count) ? count : 0
            })
            .ToList();

        return Ok(data);
    }

    [HttpGet("user-growth")]
    public async Task<IActionResult> GetUserGrowth()
    {
        var data = await _db.Users
            .GroupBy(u => new { u.CreatedAt.Year, u.CreatedAt.Month })
            .OrderBy(g => g.Key.Year)
            .ThenBy(g => g.Key.Month)
            .Select(g => new TimeSeries
            {
                Period = $"{g.Key.Year}-{g.Key.Month:D2}",
                Count = g.Count()
            })
            .ToListAsync();

        return Ok(data);
    }
}
