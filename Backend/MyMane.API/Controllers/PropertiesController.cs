using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Contracts;
using MyMane.API.Data;
using MyMane.API.Models;
using MyMane.API.Services;
using System.Security.Claims;

namespace MyMane.API.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
public sealed class PropertiesController : ControllerBase
{
    private readonly AppDbContext dbContext;
    private readonly ActivityLogService activityLog;

    public PropertiesController(AppDbContext dbContext, ActivityLogService activityLog)
    {
        this.dbContext = dbContext;
        this.activityLog = activityLog;
    }

    private bool IsFieldAssociate => User.IsInRole("FieldAssociate");
    private bool IsOpsHead => User.IsInRole("OpsHead");

    [HttpGet]
    public async Task<ActionResult<IEnumerable<object>>> GetAll(
        [FromQuery] string? search,
        [FromQuery] string? status,
        [FromQuery] string? type,
        [FromQuery] string? locality,
        [FromQuery] decimal? priceMin,
        [FromQuery] decimal? priceMax,
        CancellationToken ct)
    {
        var query = dbContext.Properties.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(p =>
                p.PropertyCode.ToLower().Contains(term) ||
                p.Locality.ToLower().Contains(term) ||
                p.OwnerName.ToLower().Contains(term) ||
                (p.Description != null && p.Description.ToLower().Contains(term)));
        }

        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<PropertyStatus>(status, true, out var ps))
            query = query.Where(p => p.Status == ps);

        if (!string.IsNullOrWhiteSpace(type))
            query = query.Where(p => p.Type == type);

        if (!string.IsNullOrWhiteSpace(locality))
            query = query.Where(p => p.Locality.ToLower().Contains(locality.ToLower()));

        if (priceMin.HasValue)
            query = query.Where(p => p.Price >= priceMin.Value);

        if (priceMax.HasValue)
            query = query.Where(p => p.Price <= priceMax.Value);

        var properties = await query.OrderByDescending(p => p.CreatedAt).ToListAsync(ct);

        var result = properties.Select(p => new
        {
            p.Id,
            p.PropertyCode,
            p.OwnerName,
            OwnerMobile = IsFieldAssociate ? MaskMobile(p.OwnerMobile) : p.OwnerMobile,
            p.Type,
            p.Locality,
            p.Price,
            p.Bedrooms,
            p.AreaSqFt,
            p.Description,
            ExactAddress = IsFieldAssociate ? null : p.ExactAddress,
            p.Latitude,
            p.Longitude,
            p.UrgencyScore,
            p.IsPublished,
            p.IsCrystalClearTitle,
            p.ListingFee,
            p.ListingFeePaid,
            p.OwnerOfficeVisitScheduledAt,
            p.OwnerOfficeVisitCompletedAt,
            p.Status,
            p.CreatedAt,
            p.UpdatedAt
        });

        return Ok(result);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<object>> GetById(int id, CancellationToken ct)
    {
        var p = await dbContext.Properties
            .Include(x => x.Evaluations)
            .Include(x => x.DocumentSubmission)
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == id, ct);

        if (p is null) return NotFound();

        return Ok(new
        {
            p.Id,
            p.PropertyCode,
            p.OwnerName,
            OwnerMobile = IsFieldAssociate ? MaskMobile(p.OwnerMobile) : p.OwnerMobile,
            p.Type,
            p.Locality,
            p.Price,
            p.Bedrooms,
            p.AreaSqFt,
            p.Description,
            ExactAddress = IsFieldAssociate ? null : p.ExactAddress,
            p.Latitude,
            p.Longitude,
            p.UrgencyScore,
            p.IsPublished,
            p.IsCrystalClearTitle,
            p.ListingFee,
            p.ListingFeePaid,
            p.FeePaymentDate,
            p.OwnerOfficeVisitScheduledAt,
            p.OwnerOfficeVisitCompletedAt,
            p.Status,
            p.CreatedAt,
            p.UpdatedAt,
            Evaluations = p.Evaluations?.Select(e => new
            {
                e.Id,
                e.Recommendation,
                e.ReviewedById,
                e.ReviewedAt,
                e.CreatedAt
            }),
            DocumentSubmission = p.DocumentSubmission == null ? null : new
            {
                p.DocumentSubmission.Id,
                p.DocumentSubmission.Status,
                p.DocumentSubmission.CollectedById,
                p.DocumentSubmission.VerifiedById,
                p.DocumentSubmission.VerifiedAt
            }
        });
    }

    [HttpPost]
    public async Task<ActionResult<Property>> Create(PropertyRequest request, CancellationToken ct)
    {
        var property = new Property
        {
            PropertyCode = $"P-{DateTime.UtcNow:yyyyMMddHHmmssfff}",
            OwnerName = request.OwnerName,
            OwnerMobile = request.OwnerMobile,
            Type = request.Type,
            Locality = request.Locality,
            Price = request.Price,
            Bedrooms = request.Bedrooms,
            AreaSqFt = request.AreaSqFt,
            Description = request.Description,
            ExactAddress = request.ExactAddress,
            Latitude = request.Latitude,
            Longitude = request.Longitude,
            UrgencyScore = request.UrgencyScore,
            Status = PropertyStatus.Draft,
            IsPublished = false
        };

        dbContext.Properties.Add(property);
        await dbContext.SaveChangesAsync(ct);

        await activityLog.LogAsync(GetCurrentUserId(), $"Created property '{property.PropertyCode}'", "Property", property.Id.ToString(), ct);
        return CreatedAtAction(nameof(GetById), new { id = property.Id }, property);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, PropertyRequest request, CancellationToken ct)
    {
        var property = await dbContext.Properties.FirstOrDefaultAsync(p => p.Id == id, ct);
        if (property is null) return NotFound();

        property.OwnerName = request.OwnerName;
        property.OwnerMobile = request.OwnerMobile;
        property.Type = request.Type;
        property.Locality = request.Locality;
        property.Price = request.Price;
        property.Bedrooms = request.Bedrooms;
        property.AreaSqFt = request.AreaSqFt;
        property.Description = request.Description;
        property.ExactAddress = request.ExactAddress;
        property.Latitude = request.Latitude;
        property.Longitude = request.Longitude;
        property.UrgencyScore = request.UrgencyScore;
        property.UpdatedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogAsync(GetCurrentUserId(), $"Updated property '{property.PropertyCode}'", "Property", id.ToString(), ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/publish")]
    // [Authorize(Roles = "OpsHead")]
    public async Task<IActionResult> Publish(int id, CancellationToken ct)
    {
        var property = await dbContext.Properties.FirstOrDefaultAsync(p => p.Id == id, ct);
        if (property is null) return NotFound();

        property.IsPublished = true;
        property.Status = PropertyStatus.Published;
        property.UpdatedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogAsync(GetCurrentUserId(), $"Published property '{property.PropertyCode}'", "Property", id.ToString(), ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/verify")]
    // [Authorize(Roles = "DocumentationTeam")]
    public async Task<IActionResult> Verify(int id, CancellationToken ct)
    {
        var property = await dbContext.Properties.FirstOrDefaultAsync(p => p.Id == id, ct);
        if (property is null) return NotFound();

        property.Status = PropertyStatus.Verified;
        property.VerifiedById = GetCurrentUserId();
        property.VerifiedAt = DateTime.UtcNow;
        property.UpdatedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogAsync(GetCurrentUserId(), $"Verified property '{property.PropertyCode}'", "Property", id.ToString(), ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/status")]
    // [Authorize(Roles = "OpsHead")]
    public async Task<IActionResult> UpdateStatus(int id, PropertyStatusRequest request, CancellationToken ct)
    {
        var property = await dbContext.Properties.FirstOrDefaultAsync(p => p.Id == id, ct);
        if (property is null) return NotFound();

        if (Enum.TryParse<PropertyStatus>(request.Status, true, out var status))
            property.Status = status;

        property.IsPublished = request.IsPublished;
        property.UpdatedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogAsync(GetCurrentUserId(), $"Updated property '{property.PropertyCode}' status to {request.Status}", "Property", id.ToString(), ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/office-visit")]
    public async Task<IActionResult> ScheduleOfficeVisit(int id, PropertyOfficeVisitRequest request, CancellationToken ct)
    {
        var property = await dbContext.Properties.FirstOrDefaultAsync(p => p.Id == id, ct);
        if (property is null) return NotFound();

        property.OwnerOfficeVisitScheduledAt = request.ScheduledAt?.Kind == DateTimeKind.Unspecified
            ? DateTime.SpecifyKind(request.ScheduledAt.Value, DateTimeKind.Local).ToUniversalTime()
            : request.ScheduledAt?.ToUniversalTime();
        property.UpdatedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogAsync(GetCurrentUserId(), $"Scheduled office visit for property '{property.PropertyCode}'", "Property", id.ToString(), ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/office-visit/complete")]
    public async Task<IActionResult> CompleteOfficeVisit(int id, CancellationToken ct)
    {
        var property = await dbContext.Properties.FirstOrDefaultAsync(p => p.Id == id, ct);
        if (property is null) return NotFound();

        property.OwnerOfficeVisitCompletedAt = DateTime.UtcNow;
        property.UpdatedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogAsync(GetCurrentUserId(), $"Completed office visit for property '{property.PropertyCode}'", "Property", id.ToString(), ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/listing-fee")]
    // [Authorize(Roles = "OpsHead")]
    public async Task<IActionResult> SetListingFee(int id, PropertyListingFeeRequest request, CancellationToken ct)
    {
        var property = await dbContext.Properties.FirstOrDefaultAsync(p => p.Id == id, ct);
        if (property is null) return NotFound();

        property.ListingFee = request.ListingFee;
        property.UpdatedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogAsync(GetCurrentUserId(), $"Set listing fee for property '{property.PropertyCode}' to {request.ListingFee}", "Property", id.ToString(), ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/listing-fee/pay")]
    public async Task<IActionResult> MarkFeePaid(int id, PropertyFeePaymentRequest request, CancellationToken ct)
    {
        var property = await dbContext.Properties.FirstOrDefaultAsync(p => p.Id == id, ct);
        if (property is null) return NotFound();

        property.ListingFeePaid = true;
        property.FeePaymentDate = request.PaymentDate;
        property.UpdatedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogAsync(GetCurrentUserId(), $"Marked listing fee as paid for property '{property.PropertyCode}'", "Property", id.ToString(), ct);
        return NoContent();
    }

    [HttpPatch("{id:int}/crystal-clear-title")]
    // [Authorize(Roles = "OpsHead")]
    public async Task<IActionResult> SetCrystalClearTitle(int id, CrystalClearTitleRequest request, CancellationToken ct)
    {
        var property = await dbContext.Properties.FirstOrDefaultAsync(p => p.Id == id, ct);
        if (property is null) return NotFound();

        property.IsCrystalClearTitle = request.IsCrystalClearTitle;
        property.UpdatedAt = DateTime.UtcNow;

        await dbContext.SaveChangesAsync(ct);
        await activityLog.LogAsync(GetCurrentUserId(), $"Set Crystal Clear Title to {request.IsCrystalClearTitle} for property '{property.PropertyCode}'", "Property", id.ToString(), ct);
        return NoContent();
    }

    private static string MaskMobile(string mobile)
    {
        if (string.IsNullOrEmpty(mobile) || mobile.Length < 6) return mobile;
        return mobile[..2] + "****" + mobile[^2..];
    }

    private int GetCurrentUserId() =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)
                  ?? User.FindFirstValue("sub")
                  ?? "1");

    // ─── Public-facing endpoints (website) ──────────────────────────

    [HttpGet("featured")]
    // [AllowAnonymous]
    public async Task<ActionResult<IEnumerable<object>>> GetFeatured(CancellationToken ct)
    {
        var featured = await dbContext.Properties
            .AsNoTracking()
            .Where(p => p.IsFeatured && p.Status == PropertyStatus.Verified)
            .OrderByDescending(p => p.CreatedAt)
            .Select(p => new
            {
                p.Id,
                p.PropertyCode,
                p.OwnerName,
                p.Type,
                p.Locality,
                p.Price,
                p.Description,
                p.Status,
                p.CreatedAt
            })
            .ToListAsync(ct);

        return Ok(featured);
    }

    [HttpGet("search")]
    // [AllowAnonymous]
    public async Task<ActionResult<PropertySearchResponseDto>> Search([FromQuery] PropertySearchRequestDto request, CancellationToken ct)
    {
        var page = request.Page < 1 ? 1 : request.Page;
        var pageSize = request.PageSize < 1 ? 12 : Math.Min(request.PageSize, 24);

        var summaries = new List<PropertySearchItemDto>();
        summaries.AddRange(await BuildHouseSummaries().ToListAsync(ct));
        summaries.AddRange(await BuildShopSummaries().ToListAsync(ct));
        summaries.AddRange(await BuildCommercialLandSummaries().ToListAsync(ct));
        summaries.AddRange(await BuildPgSummaries().ToListAsync(ct));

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

        var priceValues = filtered.Select(x => x.SortPrice).Where(x => x > 0);
        var priceRange = priceValues.Any()
            ? new PriceRangeDto { Min = priceValues.Min(), Max = priceValues.Max() }
            : new PriceRangeDto { Min = 0, Max = 10000000 };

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
    // [AllowAnonymous]
    public async Task<ActionResult<IEnumerable<PropertySearchItemDto>>> GetByIds([FromQuery] string ids, CancellationToken ct)
    {
        var idList = (ids ?? "")
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Select(s => { int.TryParse(s, out var id); return id; })
            .Where(id => id > 0)
            .ToHashSet();

        if (idList.Count == 0) return Ok(Array.Empty<PropertySearchItemDto>());

        var summaries = new List<PropertySearchItemDto>();
        summaries.AddRange(await BuildHouseSummaries().ToListAsync(ct));
        summaries.AddRange(await BuildShopSummaries().ToListAsync(ct));
        summaries.AddRange(await BuildCommercialLandSummaries().ToListAsync(ct));
        summaries.AddRange(await BuildPgSummaries().ToListAsync(ct));

        return Ok(summaries.Where(s => idList.Contains(s.Id)).ToList());
    }

    [HttpPost("withPricing")]
    // [AllowAnonymous]
    public async Task<ActionResult<object>> CreatePropertyWithPricing([FromBody] PropertyWithPricingDto dto, CancellationToken ct)
    {
        if (dto == null) return BadRequest("Invalid request");

        var property = new Property
        {
            PropertyCode = $"P-{DateTime.UtcNow:yyyyMMddHHmmssfff}",
            OwnerId = dto.OwnerId,
            PropertyTypeId = dto.PropertyTypeId,
            ListingTypeId = dto.ListingTypeId,
            OwnerName = dto.OwnerName ?? string.Empty,
            OwnerMobile = dto.OwnerMobile ?? string.Empty,
            Type = dto.Type ?? string.Empty,
            Locality = dto.Locality ?? string.Empty,
            Price = dto.SalePrice ?? dto.Rent ?? 0,
            Status = PropertyStatus.Draft,
            IsPublished = false,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        dbContext.Properties.Add(property);
        await dbContext.SaveChangesAsync(ct);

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

        dbContext.PublicPropertyPricings.Add(pricing);
        await dbContext.SaveChangesAsync(ct);

        return Ok(new { property, pricing });
    }

    [HttpPost("public")]
    // [AllowAnonymous]
    public async Task<ActionResult<Property>> CreatePublicProperty([FromBody] PropertyPublicCreateDto dto, CancellationToken ct)
    {
        var property = new Property
        {
            PropertyCode = $"P-{DateTime.UtcNow:yyyyMMddHHmmssfff}",
            OwnerId = dto.OwnerId,
            PropertyTypeId = dto.PropertyTypeId,
            ListingTypeId = dto.ListingTypeId,
            OwnerName = dto.OwnerName ?? string.Empty,
            OwnerMobile = dto.OwnerMobile ?? string.Empty,
            Type = dto.Type ?? string.Empty,
            Locality = dto.Locality ?? string.Empty,
            Price = dto.Price ?? 0,
            Description = dto.Description,
            Status = PropertyStatus.Draft,
            IsPublished = false,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        dbContext.Properties.Add(property);
        await dbContext.SaveChangesAsync(ct);

        return CreatedAtAction(nameof(GetById), new { id = property.Id }, property);
    }

    [HttpPut("public/{id:int}")]
    // [AllowAnonymous]
    public async Task<ActionResult> UpdatePublicProperty(int id, [FromBody] PropertyPublicUpdateDto dto, CancellationToken ct)
    {
        var property = await dbContext.Properties.FirstOrDefaultAsync(p => p.Id == id, ct);
        if (property is null) return NotFound();

        if (dto.OwnerId.HasValue) property.OwnerId = dto.OwnerId;
        if (dto.PropertyTypeId.HasValue) property.PropertyTypeId = dto.PropertyTypeId;
        if (dto.ListingTypeId.HasValue) property.ListingTypeId = dto.ListingTypeId;
        if (!string.IsNullOrEmpty(dto.OwnerName)) property.OwnerName = dto.OwnerName;
        if (!string.IsNullOrEmpty(dto.OwnerMobile)) property.OwnerMobile = dto.OwnerMobile;
        if (!string.IsNullOrEmpty(dto.Type)) property.Type = dto.Type;
        if (!string.IsNullOrEmpty(dto.Locality)) property.Locality = dto.Locality;
        if (dto.Price.HasValue) property.Price = dto.Price.Value;
        if (!string.IsNullOrEmpty(dto.Description)) property.Description = dto.Description;
        if (dto.Status.HasValue) property.Status = dto.Status.Value;
        if (dto.IsFeatured.HasValue) property.IsFeatured = dto.IsFeatured.Value;
        if (dto.CreatedAt.HasValue) property.CreatedAt = dto.CreatedAt.Value;

        property.UpdatedAt = DateTime.UtcNow;
        await dbContext.SaveChangesAsync(ct);

        return Ok(property);
    }

    [HttpDelete("public/{id:int}")]
    // [AllowAnonymous]
    public async Task<ActionResult> DeletePublicProperty(int id, CancellationToken ct)
    {
        var property = await dbContext.Properties.FirstOrDefaultAsync(p => p.Id == id, ct);
        if (property is null) return NotFound();

        dbContext.Properties.Remove(property);
        await dbContext.SaveChangesAsync(ct);

        return NoContent();
    }

    private IQueryable<PropertySearchItemDto> BuildHouseSummaries()
    {
        return
            from p in dbContext.Properties.AsNoTracking()
            join detail in dbContext.HouseFlatDetails.AsNoTracking() on p.Id equals detail.PropertyId into detailJoin
            from detail in detailJoin.DefaultIfEmpty()
            join priceGroup in dbContext.PublicPropertyPricings.AsNoTracking() on p.Id equals priceGroup.PropertyId into priceJoin
            from price in priceJoin.DefaultIfEmpty()
            join locationGroup in dbContext.Locations.AsNoTracking() on detail.LocationId equals locationGroup.Id into locationJoin
            from location in locationJoin.DefaultIfEmpty()
            where p.Status == PropertyStatus.Verified && p.PropertyTypeId == 1
            let listingLabel = p.ListingTypeId == 2 ? "Lease" : p.ListingTypeId == 3 ? "Sale" : "Rent"
            let bhkLabel = detail == null || detail.Config == null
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
            let title = detail == null || detail.Title == null ? (
                detail != null && detail.Config != null
                    ? (bhkLabel == "RK"
                        ? "RK House for " + listingLabel
                        : detail.Config + " BHK House for " + listingLabel)
                    : "House for " + listingLabel)
                : detail.Title
            let locationLabel = location == null
                ? null
                : (location.AddressLine2 ?? location.City ?? location.State)
            let sortPrice = p.ListingTypeId == 2
                ? (price != null ? price.LeaseAmount ?? 0 : 0)
                : p.ListingTypeId == 3
                    ? (price != null ? price.SalePrice ?? 0 : 0)
                    : (price != null ? price.Rent ?? 0 : 0)
            let image = (
                from media in dbContext.Media.AsNoTracking()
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
                Config = detail == null ? null : detail.Config,
                BhkLabel = bhkLabel,
                BuiltUpArea = detail == null ? null : detail.BuiltUpArea,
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
                    (detail == null ? "" : (detail.Config ?? "")) + " " +
                    (bhkLabel ?? "") + " " +
                    (detail == null ? "" : (detail.Facing ?? "")) + " " +
                    (detail == null ? "" : (detail.Furnishing ?? "")) + " " +
                    (detail == null ? "" : (detail.Parking ?? ""))
                ).ToLower(),
                SortPrice = sortPrice,
                CreatedAt = p.CreatedAt
            };
    }

    private IQueryable<PropertySearchItemDto> BuildShopSummaries()
    {
        return
            from p in dbContext.Properties.AsNoTracking()
            join detail in dbContext.ShopDetails.AsNoTracking() on p.Id equals detail.PropertyId into detailJoin
            from detail in detailJoin.DefaultIfEmpty()
            join priceGroup in dbContext.PublicPropertyPricings.AsNoTracking() on p.Id equals priceGroup.PropertyId into priceJoin
            from price in priceJoin.DefaultIfEmpty()
            join locationGroup in dbContext.Locations.AsNoTracking() on detail.LocationId equals locationGroup.Id into locationJoin
            from location in locationJoin.DefaultIfEmpty()
            where p.Status == PropertyStatus.Verified && p.PropertyTypeId == 2
            let listingLabel = p.ListingTypeId == 2 ? "Lease" : p.ListingTypeId == 3 ? "Sale" : "Rent"
            let title = detail == null || detail.Title == null ? (
                detail != null && detail.BuiltUpArea.HasValue
                    ? detail.BuiltUpArea.Value + " sqft Shop for " + listingLabel
                    : "Shop for " + listingLabel)
                : detail.Title
            let locationLabel = location == null
                ? null
                : (location.AddressLine2 ?? location.City ?? location.State)
            let sortPrice = p.ListingTypeId == 2
                ? (price != null ? price.LeaseAmount ?? 0 : 0)
                : p.ListingTypeId == 3
                    ? (price != null ? price.SalePrice ?? 0 : 0)
                    : (price != null ? price.Rent ?? 0 : 0)
            let image = (
                from media in dbContext.Media.AsNoTracking()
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
                BuiltUpArea = detail == null ? null : detail.BuiltUpArea,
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
                    (detail == null ? "" : (detail.Facing ?? "")) + " " +
                    (detail == null ? "" : (detail.Parking ?? ""))
                ).ToLower(),
                SortPrice = sortPrice,
                CreatedAt = p.CreatedAt
            };
    }

    private IQueryable<PropertySearchItemDto> BuildCommercialLandSummaries()
    {
        return
            from p in dbContext.Properties.AsNoTracking()
            join detail in dbContext.CommercialLandDetails.AsNoTracking() on p.Id equals detail.PropertyId into detailJoin
            from detail in detailJoin.DefaultIfEmpty()
            join priceGroup in dbContext.PublicPropertyPricings.AsNoTracking() on p.Id equals priceGroup.PropertyId into priceJoin
            from price in priceJoin.DefaultIfEmpty()
            join locationGroup in dbContext.Locations.AsNoTracking() on detail.LocationId equals locationGroup.Id into locationJoin
            from location in locationJoin.DefaultIfEmpty()
            where p.Status == PropertyStatus.Verified && p.PropertyTypeId == 3
            let listingLabel = p.ListingTypeId == 2 ? "Lease" : p.ListingTypeId == 3 ? "Sale" : "Rent"
            let title = detail == null || detail.Area == null ? "Commercial Land for " + listingLabel
                : detail.Area.Value + " sqft Commercial Land for " + listingLabel
            let locationLabel = location == null
                ? null
                : (location.AddressLine2 ?? location.City ?? location.State)
            let sortPrice = p.ListingTypeId == 2
                ? (price != null ? price.LeaseAmount ?? 0 : 0)
                : p.ListingTypeId == 3
                    ? (price != null ? price.SalePrice ?? 0 : 0)
                    : (price != null ? price.Rent ?? 0 : 0)
            let image = (
                from media in dbContext.Media.AsNoTracking()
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
                Area = detail == null ? null : detail.Area,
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
                    (detail == null ? "" : (detail.Description ?? "")) + " " +
                    (detail == null ? "" : (detail.Facing ?? ""))
                ).ToLower(),
                SortPrice = sortPrice,
                CreatedAt = p.CreatedAt
            };
    }

    private IQueryable<PropertySearchItemDto> BuildPgSummaries()
    {
        return
            from p in dbContext.Properties.AsNoTracking()
            join detail in dbContext.PgDetails.AsNoTracking() on p.Id equals detail.PropertyId into detailJoin
            from detail in detailJoin.DefaultIfEmpty()
            join priceGroup in dbContext.PublicPropertyPricings.AsNoTracking() on p.Id equals priceGroup.PropertyId into priceJoin
            from price in priceJoin.DefaultIfEmpty()
            join locationGroup in dbContext.Locations.AsNoTracking() on detail.LocationId equals locationGroup.Id into locationJoin
            from location in locationJoin.DefaultIfEmpty()
            where p.Status == PropertyStatus.Verified && p.PropertyTypeId == 4
            let listingLabel = p.ListingTypeId == 2 ? "Lease" : p.ListingTypeId == 3 ? "Sale" : "Rent"
            let title = detail == null || detail.Title == null ? ("PG for " + listingLabel) : detail.Title
            let locationLabel = location == null
                ? null
                : (location.AddressLine2 ?? location.City ?? location.State)
            let sortPrice = p.ListingTypeId == 2
                ? (price != null ? price.LeaseAmount ?? 0 : 0)
                : p.ListingTypeId == 3
                    ? (price != null ? price.SalePrice ?? 0 : 0)
                    : (price != null ? price.Rent ?? 0 : 0)
            let image = (
                from media in dbContext.Media.AsNoTracking()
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
                    (detail == null ? "" : (detail.Category.ToString())) + " " +
                    (detail == null ? "" : (detail.SharingTypes ?? "")) + " " +
                    (detail == null ? "" : (detail.WashroomType ?? "")) + " " +
                    (detail == null ? "" : (detail.RentForType ?? ""))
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
        return System.Text.RegularExpressions.Regex.Replace(
            System.Text.RegularExpressions.Regex.Replace((value ?? string.Empty).Trim().ToLowerInvariant(), @"(\d)\s*bhk", "$1 bhk"),
            @"\s+",
            " ");
    }
}
