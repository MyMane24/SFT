using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Data;
using MyMane.API.Models;

namespace MyMane.API.Controllers;

[Route("api/admin/stats")]
[Authorize]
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
        var properties = await _db.PublicProperties.ToListAsync();
        var users = await _db.Users.Include(u => u.Role).ToListAsync();
        var drafts = await _db.PropertyDrafts.ToListAsync();

        return Ok(new
        {
            TotalProperties = properties.Count,
            ApprovedProperties = properties.Count(p => p.Status == PublicPropertyStatus.Approved),
            PendingProperties = properties.Count(p => p.Status == PublicPropertyStatus.Pending),
            RejectedProperties = properties.Count(p => p.Status == PublicPropertyStatus.Rejected),
            SoldProperties = properties.Count(p => p.Status == PublicPropertyStatus.Sold),
            DraftProperties = drafts.Count,
            TotalUsers = users.Count,
            NewListingsLast30Days = properties.Count(p => p.CreatedAt >= DateTime.UtcNow.AddDays(-30))
        });
    }

    [HttpGet("overview-trends")]
    public async Task<IActionResult> GetOverviewTrends()
    {
        var properties = await _db.PublicProperties.ToListAsync();
        var users = await _db.Users.ToListAsync();
        var drafts = await _db.PropertyDrafts.ToListAsync();

        var now = DateTime.UtcNow;
        var currentStart = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);
        var currentEnd = currentStart.AddMonths(1);
        var previousStart = currentStart.AddMonths(-1);
        var previousEnd = currentStart;

        static int CountInRange<T>(IEnumerable<T> items, Func<T, DateTime> selector, DateTime start, DateTime end)
        {
            return items.Count(item =>
            {
                var value = selector(item);
                return value >= start && value < end;
            });
        }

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

        var totalPropertiesCurrent = CountInRange(properties, p => p.CreatedAt, currentStart, currentEnd);
        var totalPropertiesPrevious = CountInRange(properties, p => p.CreatedAt, previousStart, previousEnd);

        var pendingCurrent = CountInRange(properties.Where(p => p.Status == PublicPropertyStatus.Pending), p => p.CreatedAt, currentStart, currentEnd);
        var pendingPrevious = CountInRange(properties.Where(p => p.Status == PublicPropertyStatus.Pending), p => p.CreatedAt, previousStart, previousEnd);

        var approvedCurrent = CountInRange(properties.Where(p => p.Status == PublicPropertyStatus.Approved), p => p.CreatedAt, currentStart, currentEnd);
        var approvedPrevious = CountInRange(properties.Where(p => p.Status == PublicPropertyStatus.Approved), p => p.CreatedAt, previousStart, previousEnd);

        var rejectedCurrent = CountInRange(properties.Where(p => p.Status == PublicPropertyStatus.Rejected), p => p.CreatedAt, currentStart, currentEnd);
        var rejectedPrevious = CountInRange(properties.Where(p => p.Status == PublicPropertyStatus.Rejected), p => p.CreatedAt, previousStart, previousEnd);

        var soldCurrent = CountInRange(properties.Where(p => p.Status == PublicPropertyStatus.Sold), p => p.CreatedAt, currentStart, currentEnd);
        var soldPrevious = CountInRange(properties.Where(p => p.Status == PublicPropertyStatus.Sold), p => p.CreatedAt, previousStart, previousEnd);

        var totalUsersCurrent = CountInRange(users, u => u.CreatedAt, currentStart, currentEnd);
        var totalUsersPrevious = CountInRange(users, u => u.CreatedAt, previousStart, previousEnd);

        var draftsCurrent = CountInRange(drafts, d => d.UpdatedAt, currentStart, currentEnd);
        var draftsPrevious = CountInRange(drafts, d => d.UpdatedAt, previousStart, previousEnd);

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
        var data = await _db.PublicProperties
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
        var data = await _db.PublicProperties
            .Where(p => p.Status == PublicPropertyStatus.Approved && p.PropertyTypeId != null)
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
        var data = await _db.PublicProperties
            .Where(p => p.Status == PublicPropertyStatus.Approved && p.ListingTypeId != null)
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
        var grouped = await _db.PublicProperties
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
        var grouped = await _db.PublicProperties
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
