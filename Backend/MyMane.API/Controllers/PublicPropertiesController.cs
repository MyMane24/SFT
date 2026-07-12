using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Data;
using MyMane.API.Models;
using MyMane.API.Services;
using MyMane.API.Services.Public;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;

namespace MyMane.API.Controllers;

[ApiController]
[Route("api/public/properties")]
public class PublicPropertiesController : ControllerBase
{
    private readonly IRepository<PublicProperty> _repo;
    private readonly IRepository<PublicPropertyPricing> _pricerepo;
    private readonly AppDbContext _db;
    private readonly IActivityLogger _activityLogger;

    public PublicPropertiesController(IRepository<PublicProperty> repo, IRepository<PublicPropertyPricing> pricerepo, AppDbContext db, IActivityLogger activityLogger)
    {
        _repo = repo;
        _pricerepo = pricerepo;
        _db = db;
        _activityLogger = activityLogger;
    }

    [HttpPost("withPricing")]
    public async Task<IActionResult> CreatePropertyWithPricing([FromBody] PropertyWithPricingDto dto)
    {
        if (dto == null)
            return BadRequest("Invalid request");

        var property = new PublicProperty
        {
            OwnerId = dto.OwnerId,
            PropertyTypeId = dto.PropertyTypeId,
            ListingTypeId = dto.ListingTypeId,
            CreatedAt = DateTime.UtcNow
        };

        await _repo.AddAsync(property);

        var pricing = new PublicPropertyPricing
        {
            PropertyId = property.Id,
            Rent = dto.Rent,
            Deposit = dto.Deposit,
            LeaseAmount = dto.LeaseAmount,
            LeaseDuration = dto.LeaseDuration,
            SalePrice = dto.SalePrice,
            IsNegotiable = dto.IsNegotiable
        };

        await _pricerepo.AddAsync(pricing);

        try
        {
            await _activityLogger.LogAsync("Property", $"Property #{property.Id} uploaded", property.OwnerId, property.Id);
        }
        catch { }

        return Ok(new { property, pricing });
    }

    [HttpGet]
    public async Task<IActionResult> Get() => Ok(await _repo.GetAllAsync());

    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id) => await _repo.GetByIdAsync(id) is PublicProperty o ? Ok(o) : NotFound();

    [HttpGet("featured")]
    public async Task<IActionResult> GetFeatured()
    {
        var featured = await _db.PublicProperties
            .AsNoTracking()
            .Where(p => p.IsFeatured && p.Status == PublicPropertyStatus.Approved)
            .ToListAsync();
        return Ok(featured);
    }

    [HttpGet("search")]
    public async Task<IActionResult> Search([FromQuery] PropertySearchRequestDto request)
    {
        var page = request.Page < 1 ? 1 : request.Page;
        var pageSize = request.PageSize < 1 ? 12 : Math.Min(request.PageSize, 24);

        var summaries = new List<PropertySearchItemDto>();
        summaries.AddRange(await BuildHouseSummaries().ToListAsync());
        summaries.AddRange(await BuildShopSummaries().ToListAsync());
        summaries.AddRange(await BuildCommercialLandSummaries().ToListAsync());
        summaries.AddRange(await BuildPgSummaries().ToListAsync());

        var filtered = ApplySearchFilters(summaries.AsQueryable(), request).ToList();

        var totalCount = filtered.Count;
        var items = filtered
            .OrderByDescending(x => x.CreatedAt)
            .ThenByDescending(x => x.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToList();

        var locations = filtered
            .Select(x => x.LocationLabel ?? string.Empty)
            .Where(x => !string.IsNullOrWhiteSpace(x))
            .Distinct()
            .OrderBy(x => x)
            .ToList();

        var priceValues = filtered
            .Select(x => x.SortPrice)
            .Where(x => x > 0);

        var priceRange = priceValues.Any()
            ? new PriceRangeDto
            {
                Min = priceValues.Min(),
                Max = priceValues.Max(),
            }
            : new PriceRangeDto
            {
                Min = 0,
                Max = 10000000,
            };

        return Ok(new PropertySearchResponseDto
        {
            Items = items,
            Page = page,
            PageSize = pageSize,
            TotalCount = totalCount,
            Locations = locations,
            PriceRange = priceRange,
        });
    }

    [HttpGet("byIds")]
    public async Task<IActionResult> GetByIds([FromQuery] string ids)
    {
        var idList = (ids ?? "")
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Select(s => { int.TryParse(s, out var id); return id; })
            .Where(id => id > 0)
            .ToHashSet();

        if (idList.Count == 0) return Ok(Array.Empty<PropertySearchItemDto>());

        var summaries = new List<PropertySearchItemDto>();
        summaries.AddRange(await BuildHouseSummaries().ToListAsync());
        summaries.AddRange(await BuildShopSummaries().ToListAsync());
        summaries.AddRange(await BuildCommercialLandSummaries().ToListAsync());
        summaries.AddRange(await BuildPgSummaries().ToListAsync());

        return Ok(summaries.Where(s => idList.Contains(s.Id)).ToList());
    }

    [HttpPost]
    public async Task<IActionResult> Post(PublicProperty obj)
    {
        var created = await _repo.AddAsync(obj);
        try
        {
            await _activityLogger.LogAsync("Property", $"Property #{created.Id} uploaded", created.OwnerId, created.Id);
        }
        catch { }

        return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Put(int id, [FromBody] PropertyUpdateDto dto)
    {
        if (dto == null) return BadRequest("Invalid request");

        var existing = await _repo.GetByIdAsync(id);
        if (existing == null) return NotFound();

        if (dto.OwnerId.HasValue) existing.OwnerId = dto.OwnerId;
        if (dto.PropertyTypeId.HasValue) existing.PropertyTypeId = dto.PropertyTypeId;
        if (dto.ListingTypeId.HasValue) existing.ListingTypeId = dto.ListingTypeId;
        var removeSavedItems = false;
        if (dto.Status.HasValue)
        {
            var newStatus = dto.Status.Value;
            if (existing.Status == PublicPropertyStatus.Approved && newStatus != PublicPropertyStatus.Approved)
                removeSavedItems = true;
            existing.Status = newStatus;
        }
        if (dto.IsFeatured.HasValue) existing.IsFeatured = dto.IsFeatured.Value;
        if (dto.CreatedAt.HasValue) existing.CreatedAt = dto.CreatedAt.Value;

        await _repo.UpdateAsync(id, existing);
        if (removeSavedItems)
            await RemoveSavedItemsForProperty(id);

        try
        {
            await _activityLogger.LogAsync("Property", $"Property #{id} updated", existing.OwnerId, id);
        }
        catch { }
        return Ok(existing);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id) => await _repo.DeleteAsync(id) is PublicProperty o ? Ok(o) : NotFound();

    private IQueryable<PropertySearchItemDto> BuildHouseSummaries()
    {
        return
            from p in _db.PublicProperties.AsNoTracking()
            join detail in _db.HouseFlatDetails.AsNoTracking() on p.Id equals detail.PropertyId
            join priceGroup in _db.PublicPropertyPricings.AsNoTracking() on p.Id equals priceGroup.PropertyId into priceJoin
            from price in priceJoin.DefaultIfEmpty()
            join locationGroup in _db.Locations.AsNoTracking() on detail.LocationId equals locationGroup.Id into locationJoin
            from location in locationJoin.DefaultIfEmpty()
            where p.Status == PublicPropertyStatus.Approved && p.PropertyTypeId == 1
            let listingLabel = p.ListingTypeId == 2 ? "Lease" : p.ListingTypeId == 3 ? "Sale" : "Rent"
            let bhkLabel = detail.Config == null
                ? null
                : detail.Config.ToUpper().Contains("RK")
                    ? "RK"
                    : detail.Config == "1"
                        ? "1 BHK"
                        : detail.Config == "2"
                            ? "2 BHK"
                            : detail.Config == "3"
                                ? "3 BHK"
                                : "3+ BHK"
            let title = detail.Title ?? (
                detail.Config != null
                    ? (bhkLabel == "RK"
                        ? "RK House for " + listingLabel
                        : detail.Config + " BHK House for " + listingLabel)
                    : "House for " + listingLabel)
            let locationLabel = location == null
                ? null
                : (location.AddressLine2 ?? location.City ?? location.State)
            let sortPrice = p.ListingTypeId == 2
                ? (price != null ? price.LeaseAmount ?? 0 : 0)
                : p.ListingTypeId == 3
                    ? (price != null ? price.SalePrice ?? 0 : 0)
                    : (price != null ? price.Rent ?? 0 : 0)
            let image = (
                from media in _db.Media.AsNoTracking()
                where media.PropertyId == p.Id && media.MediaType == MediaType.Image
                orderby media.IsPrimary descending, media.Id
                select media.Url
            ).FirstOrDefault()
            select new PropertySearchItemDto
            {
                Id = p.Id,
                PropertyTypeId = p.PropertyTypeId,
                ListingTypeId = p.ListingTypeId,
                Title = title,
                AddressLine2 = locationLabel,
                City = location == null ? null : location.City,
                State = location == null ? null : location.State,
                LocationLabel = locationLabel,
                Config = detail.Config,
                BhkLabel = bhkLabel,
                BuiltUpArea = detail.BuiltUpArea,
                Area = null,
                Rent = price == null ? null : price.Rent,
                LeaseAmount = price == null ? null : price.LeaseAmount,
                SalePrice = price == null ? null : price.SalePrice,
                IsNegotiable = price != null && price.IsNegotiable,
                Image = image,
                SearchText = (
                    (title ?? "") + " " +
                    "house" + " " +
                    listingLabel + " " +
                    (locationLabel ?? "") + " " +
                    (location == null ? "" : (location.City ?? "")) + " " +
                    (location == null ? "" : (location.State ?? "")) + " " +
                    (detail.Config ?? "") + " " +
                    (bhkLabel ?? "") + " " +
                    (detail.Facing ?? "") + " " +
                    (detail.Furnishing ?? "") + " " +
                    (detail.Parking ?? "")
                ).ToLower(),
                SortPrice = sortPrice,
                CreatedAt = p.CreatedAt
            };
    }

    private IQueryable<PropertySearchItemDto> BuildShopSummaries()
    {
        return
            from p in _db.PublicProperties.AsNoTracking()
            join detail in _db.ShopDetails.AsNoTracking() on p.Id equals detail.PropertyId
            join priceGroup in _db.PublicPropertyPricings.AsNoTracking() on p.Id equals priceGroup.PropertyId into priceJoin
            from price in priceJoin.DefaultIfEmpty()
            join locationGroup in _db.Locations.AsNoTracking() on detail.LocationId equals locationGroup.Id into locationJoin
            from location in locationJoin.DefaultIfEmpty()
            where p.Status == PublicPropertyStatus.Approved && p.PropertyTypeId == 2
            let listingLabel = p.ListingTypeId == 2 ? "Lease" : p.ListingTypeId == 3 ? "Sale" : "Rent"
            let title = detail.Title ?? (
                detail.BuiltUpArea.HasValue
                    ? detail.BuiltUpArea.Value + " sqft Shop for " + listingLabel
                    : "Shop for " + listingLabel)
            let locationLabel = location == null
                ? null
                : (location.AddressLine2 ?? location.City ?? location.State)
            let sortPrice = p.ListingTypeId == 2
                ? (price != null ? price.LeaseAmount ?? 0 : 0)
                : p.ListingTypeId == 3
                    ? (price != null ? price.SalePrice ?? 0 : 0)
                    : (price != null ? price.Rent ?? 0 : 0)
            let image = (
                from media in _db.Media.AsNoTracking()
                where media.PropertyId == p.Id && media.MediaType == MediaType.Image
                orderby media.IsPrimary descending, media.Id
                select media.Url
            ).FirstOrDefault()
            select new PropertySearchItemDto
            {
                Id = p.Id,
                PropertyTypeId = p.PropertyTypeId,
                ListingTypeId = p.ListingTypeId,
                Title = title,
                AddressLine2 = locationLabel,
                City = location == null ? null : location.City,
                State = location == null ? null : location.State,
                LocationLabel = locationLabel,
                Config = null,
                BhkLabel = null,
                BuiltUpArea = detail.BuiltUpArea,
                Area = null,
                Rent = price == null ? null : price.Rent,
                LeaseAmount = price == null ? null : price.LeaseAmount,
                SalePrice = price == null ? null : price.SalePrice,
                IsNegotiable = price != null && price.IsNegotiable,
                Image = image,
                SearchText = (
                    (title ?? "") + " " +
                    "shop" + " " +
                    listingLabel + " " +
                    (locationLabel ?? "") + " " +
                    (location == null ? "" : (location.City ?? "")) + " " +
                    (location == null ? "" : (location.State ?? "")) + " " +
                    (detail.Facing ?? "") + " " +
                    (detail.Parking ?? "")
                ).ToLower(),
                SortPrice = sortPrice,
                CreatedAt = p.CreatedAt
            };
    }

    private IQueryable<PropertySearchItemDto> BuildCommercialLandSummaries()
    {
        return
            from p in _db.PublicProperties.AsNoTracking()
            join detail in _db.CommercialLandDetails.AsNoTracking() on p.Id equals detail.PropertyId
            join priceGroup in _db.PublicPropertyPricings.AsNoTracking() on p.Id equals priceGroup.PropertyId into priceJoin
            from price in priceJoin.DefaultIfEmpty()
            join locationGroup in _db.Locations.AsNoTracking() on detail.LocationId equals locationGroup.Id into locationJoin
            from location in locationJoin.DefaultIfEmpty()
            where p.Status == PublicPropertyStatus.Approved && p.PropertyTypeId == 3
            let listingLabel = p.ListingTypeId == 2 ? "Lease" : p.ListingTypeId == 3 ? "Sale" : "Rent"
            let title = detail.Area.HasValue
                ? detail.Area.Value + " sqft Commercial Land for " + listingLabel
                : "Commercial Land for " + listingLabel
            let locationLabel = location == null
                ? null
                : (location.AddressLine2 ?? location.City ?? location.State)
            let sortPrice = p.ListingTypeId == 2
                ? (price != null ? price.LeaseAmount ?? 0 : 0)
                : p.ListingTypeId == 3
                    ? (price != null ? price.SalePrice ?? 0 : 0)
                    : (price != null ? price.Rent ?? 0 : 0)
            let image = (
                from media in _db.Media.AsNoTracking()
                where media.PropertyId == p.Id && media.MediaType == MediaType.Image
                orderby media.IsPrimary descending, media.Id
                select media.Url
            ).FirstOrDefault()
            select new PropertySearchItemDto
            {
                Id = p.Id,
                PropertyTypeId = p.PropertyTypeId,
                ListingTypeId = p.ListingTypeId,
                Title = title,
                AddressLine2 = locationLabel,
                City = location == null ? null : location.City,
                State = location == null ? null : location.State,
                LocationLabel = locationLabel,
                Config = null,
                BhkLabel = null,
                BuiltUpArea = null,
                Area = detail.Area,
                Rent = price == null ? null : price.Rent,
                LeaseAmount = price == null ? null : price.LeaseAmount,
                SalePrice = price == null ? null : price.SalePrice,
                IsNegotiable = price != null && price.IsNegotiable,
                Image = image,
                SearchText = (
                    (title ?? "") + " " +
                    "commercial land" + " " +
                    listingLabel + " " +
                    (locationLabel ?? "") + " " +
                    (location == null ? "" : (location.City ?? "")) + " " +
                    (location == null ? "" : (location.State ?? "")) + " " +
                    (detail.Description ?? "") + " " +
                    (detail.Facing ?? "")
                ).ToLower(),
                SortPrice = sortPrice,
                CreatedAt = p.CreatedAt
            };
    }

    private IQueryable<PropertySearchItemDto> BuildPgSummaries()
    {
        return
            from p in _db.PublicProperties.AsNoTracking()
            join detail in _db.PgDetails.AsNoTracking() on p.Id equals detail.PropertyId
            join priceGroup in _db.PublicPropertyPricings.AsNoTracking() on p.Id equals priceGroup.PropertyId into priceJoin
            from price in priceJoin.DefaultIfEmpty()
            join locationGroup in _db.Locations.AsNoTracking() on detail.LocationId equals locationGroup.Id into locationJoin
            from location in locationJoin.DefaultIfEmpty()
            where p.Status == PublicPropertyStatus.Approved && p.PropertyTypeId == 4
            let listingLabel = p.ListingTypeId == 2 ? "Lease" : p.ListingTypeId == 3 ? "Sale" : "Rent"
            let title = detail.Title ?? ("PG for " + listingLabel)
            let locationLabel = location == null
                ? null
                : (location.AddressLine2 ?? location.City ?? location.State)
            let sortPrice = p.ListingTypeId == 2
                ? (price != null ? price.LeaseAmount ?? 0 : 0)
                : p.ListingTypeId == 3
                    ? (price != null ? price.SalePrice ?? 0 : 0)
                    : (price != null ? price.Rent ?? 0 : 0)
            let image = (
                from media in _db.Media.AsNoTracking()
                where media.PropertyId == p.Id && media.MediaType == MediaType.Image
                orderby media.IsPrimary descending, media.Id
                select media.Url
            ).FirstOrDefault()
            select new PropertySearchItemDto
            {
                Id = p.Id,
                PropertyTypeId = p.PropertyTypeId,
                ListingTypeId = p.ListingTypeId,
                Title = title,
                AddressLine2 = locationLabel,
                City = location == null ? null : location.City,
                State = location == null ? null : location.State,
                LocationLabel = locationLabel,
                Config = null,
                BhkLabel = null,
                BuiltUpArea = null,
                Area = null,
                Rent = price == null ? null : price.Rent,
                LeaseAmount = price == null ? null : price.LeaseAmount,
                SalePrice = price == null ? null : price.SalePrice,
                IsNegotiable = price != null && price.IsNegotiable,
                Image = image,
                SearchText = (
                    (title ?? "") + " " +
                    "pg" + " " +
                    listingLabel + " " +
                    (locationLabel ?? "") + " " +
                    (location == null ? "" : (location.City ?? "")) + " " +
                    (location == null ? "" : (location.State ?? "")) + " " +
                    (detail.Category.ToString()) + " " +
                    (detail.SharingTypes ?? "") + " " +
                    (detail.WashroomType ?? "") + " " +
                    (detail.RentForType ?? "")
                ).ToLower(),
                SortPrice = sortPrice,
                CreatedAt = p.CreatedAt
            };
    }

    private static IQueryable<PropertySearchItemDto> ApplySearchFilters(IQueryable<PropertySearchItemDto> query, PropertySearchRequestDto request)
    {
        foreach (var token in GetSearchTokens(request.Q))
            query = query.Where(x => x.SearchText != null && x.SearchText.Contains(token));

        foreach (var location in (request.Locations ?? Array.Empty<string>()).Where(value => !string.IsNullOrWhiteSpace(value)))
        {
            var normalized = NormalizeText(location);
            query = query.Where(x =>
                (x.LocationLabel != null && x.LocationLabel.ToLower().Contains(normalized)) ||
                (x.AddressLine2 != null && x.AddressLine2.ToLower().Contains(normalized)) ||
                (x.City != null && x.City.ToLower().Contains(normalized)) ||
                (x.State != null && x.State.ToLower().Contains(normalized)));
        }

        foreach (var propertyType in request.PropertyTypes ?? Array.Empty<int>())
            query = query.Where(x => x.PropertyTypeId == propertyType);

        foreach (var listingType in request.ListingTypes ?? Array.Empty<int>())
            query = query.Where(x => x.ListingTypeId == listingType);

        foreach (var bhkType in (request.BhkTypes ?? Array.Empty<string>()).Where(value => !string.IsNullOrWhiteSpace(value)))
        {
            var normalized = NormalizeText(bhkType);
            query = query.Where(x => x.BhkLabel != null && x.BhkLabel.ToLower().Contains(normalized));
        }

        if (request.NegotiableOnly)
            query = query.Where(x => x.IsNegotiable);

        if (request.MinPrice.HasValue)
            query = query.Where(x => x.SortPrice >= request.MinPrice.Value);

        if (request.MaxPrice.HasValue)
            query = query.Where(x => x.SortPrice <= request.MaxPrice.Value);

        return query;
    }

    private static IEnumerable<string> GetSearchTokens(string? query)
    {
        var normalized = NormalizeText(query);
        return normalized.Split(' ', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
    }

    private static string NormalizeText(string? value)
    {
        return Regex.Replace(
            Regex.Replace((value ?? string.Empty).Trim().ToLowerInvariant(), @"(\d)\s*bhk", "$1 bhk"),
            @"\s+",
            " ");
    }

    private async Task RemoveSavedItemsForProperty(int propertyId)
    {
        var items = await _db.SavedItems
            .Where(si => si.PropertyId == propertyId)
            .ToListAsync();
        if (items.Count == 0)
            return;
        _db.SavedItems.RemoveRange(items);
        await _db.SaveChangesAsync();
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// DTOs
// ─────────────────────────────────────────────────────────────────────────────

public class PropertyWithPricingDto
{
    public int OwnerId { get; set; }
    public int PropertyTypeId { get; set; }
    public int ListingTypeId { get; set; }

    public decimal? Rent { get; set; }
    public decimal? Deposit { get; set; }
    public decimal? LeaseAmount { get; set; }
    public int? LeaseDuration { get; set; }
    public decimal? SalePrice { get; set; }
    public bool IsNegotiable { get; set; }
}

public class PropertyUpdateDto
{
    public int? OwnerId { get; set; }
    public int? PropertyTypeId { get; set; }
    public int? ListingTypeId { get; set; }
    public PublicPropertyStatus? Status { get; set; }
    public bool? IsFeatured { get; set; }
    public DateTime? CreatedAt { get; set; }
}

public class PropertySearchRequestDto
{
    public string? Q { get; set; }
    public string[]? Locations { get; set; }
    public int[]? PropertyTypes { get; set; }
    public int[]? ListingTypes { get; set; }
    public string[]? BhkTypes { get; set; }
    public bool NegotiableOnly { get; set; }
    public decimal? MinPrice { get; set; }
    public decimal? MaxPrice { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 12;
}

public class PropertySearchResponseDto
{
    public List<PropertySearchItemDto> Items { get; set; } = new();
    public int Page { get; set; }
    public int PageSize { get; set; }
    public int TotalCount { get; set; }
    public List<string> Locations { get; set; } = new();
    public PriceRangeDto PriceRange { get; set; } = new();
}

public class PriceRangeDto
{
    public decimal Min { get; set; }
    public decimal Max { get; set; }
}

public class PropertySearchItemDto
{
    public int Id { get; set; }
    public int? PropertyTypeId { get; set; }
    public int? ListingTypeId { get; set; }
    public string? Title { get; set; }
    public string? AddressLine2 { get; set; }
    public string? City { get; set; }
    public string? State { get; set; }
    public string? LocationLabel { get; set; }
    public string? Config { get; set; }
    public string? BhkLabel { get; set; }
    public decimal? BuiltUpArea { get; set; }
    public decimal? Area { get; set; }
    public decimal? Rent { get; set; }
    public decimal? LeaseAmount { get; set; }
    public decimal? SalePrice { get; set; }
    public bool IsNegotiable { get; set; }
    public string? Image { get; set; }

    [JsonIgnore]
    public string? SearchText { get; set; }

    [JsonIgnore]
    public decimal SortPrice { get; set; }

    [JsonIgnore]
    public DateTime CreatedAt { get; set; }
}
