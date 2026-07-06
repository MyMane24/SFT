using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane_API.Contracts;
using MyMane_API.Models;
using MyMane_API.Models.Admin;
using System;

namespace MyMane_API.Controllers
{
    [Route("api/admin/stats")]
    [Authorize(Roles = "admin")]
    [ApiController]
    public class AdminStatsController : ControllerBase
    {
        private sealed class CityCount
        {
            public string City { get; set; } = string.Empty;
            public int Count { get; set; }
        }

        private readonly IRepository<Property> _propertyRepo;
        private readonly IRepository<Users> _userRepo;
        private readonly IRepository<PropertyDraft> _draftRepo;
        private readonly MyManeDbContext _context;

        public AdminStatsController(
            IRepository<Property> propertyRepo,
            IRepository<Users> userRepo,
            IRepository<PropertyDraft> draftRepo,
            MyManeDbContext context)
        {
            _propertyRepo = propertyRepo;
            _userRepo = userRepo;
            _draftRepo = draftRepo;
            _context = context;
        }

        // =======================
        // OVERVIEW KPIs
        // =======================
        [HttpGet("overview")]
        public async Task<IActionResult> GetOverview()
        {
            var properties = (await _propertyRepo.GetAllAsync()).ToList();
            var users = (await _userRepo.GetAllAsync()).ToList();
            var drafts = (await _draftRepo.GetAllAsync()).ToList();

            var dto = new AdminOverview
            {
                TotalProperties = properties.Count,
                ApprovedProperties = properties.Count(p => p.Status == PropertyStatus.Approved),
                PendingProperties = properties.Count(p => p.Status == PropertyStatus.Pending),
                RejectedProperties = properties.Count(p => p.Status == PropertyStatus.Rejected),
                SoldProperties = properties.Count(p => p.Status == PropertyStatus.Sold),
                DraftProperties = drafts.Count,


                TotalUsers = users.Count,
                Buyers = users.Count(u => u.Role == UserRole.user),
                Sellers = users.Count(u => u.Role == UserRole.owner),

                NewListingsLast30Days = properties.Count(p =>
                    p.Created_At >= DateTime.UtcNow.AddDays(-30))
            };

            return Ok(dto);
        }

        [HttpGet("overview-trends")]
        public async Task<IActionResult> GetOverviewTrends()
        {
            var properties = (await _propertyRepo.GetAllAsync()).ToList();
            var users = (await _userRepo.GetAllAsync()).ToList();
            var drafts = (await _draftRepo.GetAllAsync()).ToList();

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
                double? percentChange = null;
                if (previous == 0)
                {
                    // Define a deterministic % when previous is 0
                    // 0 -> 0 is 0%, 0 -> positive is treated as 100%
                    percentChange = current == 0 ? 0 : 100;
                }
                else
                {
                    percentChange = Math.Round((delta / (double)previous) * 100, 1);
                }

                return new TrendMetric
                {
                    Current = current,
                    Previous = previous,
                    Delta = delta,
                    PercentChange = percentChange
                };
            }

            var totalPropertiesCurrent = CountInRange(properties, p => p.Created_At, currentStart, currentEnd);
            var totalPropertiesPrevious = CountInRange(properties, p => p.Created_At, previousStart, previousEnd);

            var pendingCurrent = CountInRange(properties.Where(p => p.Status == PropertyStatus.Pending), p => p.Created_At, currentStart, currentEnd);
            var pendingPrevious = CountInRange(properties.Where(p => p.Status == PropertyStatus.Pending), p => p.Created_At, previousStart, previousEnd);

            var approvedCurrent = CountInRange(properties.Where(p => p.Status == PropertyStatus.Approved), p => p.Created_At, currentStart, currentEnd);
            var approvedPrevious = CountInRange(properties.Where(p => p.Status == PropertyStatus.Approved), p => p.Created_At, previousStart, previousEnd);

            var rejectedCurrent = CountInRange(properties.Where(p => p.Status == PropertyStatus.Rejected), p => p.Created_At, currentStart, currentEnd);
            var rejectedPrevious = CountInRange(properties.Where(p => p.Status == PropertyStatus.Rejected), p => p.Created_At, previousStart, previousEnd);

            var soldCurrent = CountInRange(properties.Where(p => p.Status == PropertyStatus.Sold), p => p.Created_At, currentStart, currentEnd);
            var soldPrevious = CountInRange(properties.Where(p => p.Status == PropertyStatus.Sold), p => p.Created_At, previousStart, previousEnd);

            var totalUsersCurrent = CountInRange(users, u => u.Created_At, currentStart, currentEnd);
            var totalUsersPrevious = CountInRange(users, u => u.Created_At, previousStart, previousEnd);

            var draftsCurrent = CountInRange(drafts, d => d.Updated_At, currentStart, currentEnd);
            var draftsPrevious = CountInRange(drafts, d => d.Updated_At, previousStart, previousEnd);

            var dto = new AdminOverviewTrends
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
            };

            return Ok(dto);
        }

        [HttpGet("listings-by-type")]
        public async Task<IActionResult> GetListingsByType()
        {
            var properties = await _propertyRepo.GetAllAsync();

            var data = properties
                .Where(p => p.Property_Type_Id != null)
                .GroupBy(p => p.Property_Type_Id)
                .Select(g => new ChartData
                {
                    Label = g.Key.ToString() ?? string.Empty,
                    Value = g.Count()
                })
                .ToList();

            return Ok(data);
        }
        [HttpGet("approved/property-types")]
        public async Task<IActionResult> GetApprovedPropertyTypes()
        {
            var properties = await _propertyRepo.GetAllAsync();

            var data = properties
                .Where(p => p.Status == PropertyStatus.Approved && p.Property_Type_Id != null)
                .GroupBy(p => p.Property_Type_Id)
                .Select(g => new ChartData
                {
                    Label = g.Key.ToString() ?? string.Empty,
                    Value = g.Count()
                })
                .ToList();

            return Ok(data);
        }

        [HttpGet("approved/listing-types")]
        public async Task<IActionResult> GetApprovedListingTypes()
        {
            var properties = await _propertyRepo.GetAllAsync();

            var data = properties
                .Where(p => p.Status == PropertyStatus.Approved && p.Listing_Type_Id != null)
                .GroupBy(p => p.Listing_Type_Id)
                .Select(g => new ChartData
                {
                    Label = g.Key.ToString() ?? string.Empty,
                    Value = g.Count()
                })
                .ToList();

            return Ok(data);
        }

        [HttpGet("properties-by-location")]
        public async Task<IActionResult> GetPropertiesByLocation()
        {
            var houseCounts = await _context.House_Flat_Details
                .Where(d => d.Location_Id != null)
                .Join(_context.Locations, d => d.Location_Id, l => l.Id, (d, l) => l.City)
                .GroupBy(city => city)
                .Select(g => new CityCount { City = g.Key, Count = g.Count() })
                .ToListAsync();

            var shopCounts = await _context.Shop_Details
                .Where(d => d.Location_Id != null)
                .Join(_context.Locations, d => d.Location_Id, l => l.Id, (d, l) => l.City)
                .GroupBy(city => city)
                .Select(g => new CityCount { City = g.Key, Count = g.Count() })
                .ToListAsync();

            var commercialCounts = await _context.Commercial_Land_Details
                .Where(d => d.Location_Id != null)
                .Join(_context.Locations, d => d.Location_Id, l => l.Id, (d, l) => l.City)
                .GroupBy(city => city)
                .Select(g => new CityCount { City = g.Key, Count = g.Count() })
                .ToListAsync();

            var pgCounts = await _context.Pg_Details
                .Where(d => d.Location_Id != null)
                .Join(_context.Locations, d => d.Location_Id, l => l.Id, (d, l) => l.City)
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
                    {
                        combined[entry.City] = 0;
                    }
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
                .Select(kv => new ChartData
                {
                    Label = kv.Key,
                    Value = kv.Value
                })
                .ToList();

            return Ok(data);
        }

        [HttpGet("listings-by-status")]
        public async Task<IActionResult> GetListingsByStatus()
        {
            var grouped = await _context.Properties
                .GroupBy(p => p.Status)
                .Select(g => new { Status = g.Key, Count = g.Count() })
                .ToListAsync();

            var data = grouped
                .Select(g => new ChartData
                {
                    Label = g.Status.ToString(),
                    Value = g.Count
                })
                .ToList();

            return Ok(data);
        }

        [HttpGet("listings-by-listing-type")]
        public async Task<IActionResult> GetListingsByListingType()
        {
            var grouped = await _context.Properties
                .Where(p => p.Listing_Type_Id != null)
                .Join(
                    _context.Listing_Types,
                    p => p.Listing_Type_Id,
                    lt => lt.Id,
                    (p, lt) => lt.Name
                )
                .GroupBy(name => name)
                .Select(g => new { Name = g.Key, Count = g.Count() })
                .ToListAsync();

            var data = grouped
                .Select(g => new ChartData
                {
                    Label = g.Name.ToString(),
                    Value = g.Count
                })
                .ToList();

            return Ok(data);
        }

        [HttpGet("requirements-by-listing-type")]
        public async Task<IActionResult> GetRequirementsByListingType()
        {
            var grouped = await _context.Property_Requirements
                .GroupBy(r => r.Listing_Type)
                .Select(g => new { Type = g.Key, Count = g.Count() })
                .ToListAsync();

            var data = grouped
                .Select(g => new ChartData
                {
                    Label = g.Type.ToString(),
                    Value = g.Count
                })
                .ToList();

            return Ok(data);
        }

        [HttpGet("saves-trend")]
        public async Task<IActionResult> GetSavesTrend()
        {
            var data = await _context.Saved_Items
                .GroupBy(s => new { s.Saved_At.Year, s.Saved_At.Month })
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
            var data = await _context.Saved_Items
                .GroupBy(s => s.Property_Id)
                .Select(g => new { PropertyId = g.Key, Count = g.Count() })
                .OrderByDescending(g => g.Count)
                .Take(10)
                .ToListAsync();

            var result = data
                .Select(d => new ChartData
                {
                    Label = $"Property #{d.PropertyId}",
                    Value = d.Count
                })
                .ToList();

            return Ok(result);
        }

        [HttpGet("reviews-distribution")]
        public async Task<IActionResult> GetReviewsDistribution()
        {
            var grouped = await _context.Reviews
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


        // =======================
        // USER GROWTH
        // =======================
        [HttpGet("user-growth")]
        public async Task<IActionResult> GetUserGrowth()
        {
            var users = await _userRepo.GetAllAsync();

            var data = users
                .GroupBy(u => new
                {
                    u.Created_At.Year,
                    u.Created_At.Month
                })
                .OrderBy(g => g.Key.Year)
                .ThenBy(g => g.Key.Month)
                .Select(g => new TimeSeries
                {
                    Period = $"{g.Key.Year}-{g.Key.Month:D2}",
                    Count = g.Count()
                })
                .ToList();

            return Ok(data);
        }
    }
}


