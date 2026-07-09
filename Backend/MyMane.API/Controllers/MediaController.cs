using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MyMane.API.Data;
using MyMane.API.Models;
using MyMane.API.Services.Public;

namespace MyMane.API.Controllers;

[ApiController]
[Route("api/media")]
public class MediaController : ControllerBase
{
    private readonly GcsService _gcsService;
    private readonly AppDbContext _db;
    private readonly IRepository<Media> _repository;

    public MediaController(AppDbContext db, GcsService gcsService, IRepository<Media> repository)
    {
        _db = db;
        _gcsService = gcsService;
        _repository = repository;
    }

    [HttpPost("upload")]
    [Consumes("multipart/form-data")]
    public async Task<IActionResult> UploadMedia([FromForm] UploadMediaRequest request)
    {
        if (request.File == null || request.File.Length == 0)
            return BadRequest("File is empty");

        int linkCount = 0;
        if (request.PropertyId > 0) linkCount++;
        if (request.BlogId > 0) linkCount++;
        if (request.ProjectId > 0) linkCount++;

        if (linkCount != 1)
            return BadRequest("Exactly one of PropertyId, BlogId, or ProjectId must be provided.");

        var fileName = Guid.NewGuid() + Path.GetExtension(request.File.FileName);
        var url = await _gcsService.UploadFileAsync(
            request.File.OpenReadStream(),
            fileName,
            request.File.ContentType,
            request.MediaType,
            request.BlogId,
            request.ProjectId,
            request.PropertyId
        );

        var media = new Media
        {
            PropertyId = request.PropertyId,
            BlogId = request.BlogId,
            ProjectId = request.ProjectId,
            Url = url,
            MediaType = request.MediaType,
            IsPrimary = false
        };

        await _repository.AddAsync(media);

        return Ok(media);
    }

    [HttpPost("upload-pdf")]
    public async Task<IActionResult> UploadPropertyPdf(
        [FromForm] IFormFile file,
        [FromForm] int propertyId,
        [FromForm] string? whatsappCode)
    {
        try
        {
            if (file == null || file.Length == 0)
                return BadRequest(new { error = "No file provided." });

            if (propertyId <= 0)
                return BadRequest(new { error = "A valid propertyId is required." });

            var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
            if (ext != ".pdf")
                return BadRequest(new { error = "Only PDF files are accepted." });

            var code = string.IsNullOrWhiteSpace(whatsappCode)
                ? $"P{propertyId}"
                : whatsappCode.Trim().ToUpperInvariant();

            var propertyExists = _db.PublicProperties.Any(p => p.Id == propertyId);
            if (!propertyExists)
                return NotFound(new { error = $"Property {propertyId} not found." });

            var codeTaken = _db.Media.Any(
                m => m.WhatsAppCode == code &&
                     m.PropertyId != propertyId &&
                     m.MediaType == MediaType.Pdf);

            if (codeTaken)
                return BadRequest(new { error = $"The code '{code}' is already used by another property." });

            var existing = _db.Media
                .FirstOrDefault(m => m.PropertyId == propertyId && m.MediaType == MediaType.Pdf);

            if (existing != null)
            {
                try
                {
                    var oldFileName = existing.Url.Split('/').LastOrDefault();
                    if (!string.IsNullOrWhiteSpace(oldFileName))
                        await _gcsService.DeleteFileAsync(oldFileName, MediaType.Pdf, null, null, propertyId);
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"GCS old-PDF deletion failed: {ex.Message}");
                }
                _db.Media.Remove(existing);
                await _db.SaveChangesAsync();
            }

            var fileName = $"{Guid.NewGuid()}.pdf";
            var url = await _gcsService.UploadFileAsync(
                file.OpenReadStream(),
                fileName,
                "application/pdf",
                MediaType.Pdf,
                null,
                null,
                propertyId
            );

            var media = new Media
            {
                PropertyId = propertyId,
                Url = url,
                MediaType = MediaType.Pdf,
                WhatsAppCode = code,
                IsPrimary = false
            };

            _db.Media.Add(media);
            await _db.SaveChangesAsync();

            return Ok(new
            {
                message = "PDF uploaded successfully.",
                propertyCode = code,
                url,
                mediaId = media.Id
            });
        }
        catch (Exception ex)
        {
            Console.WriteLine($"PDF upload error: {ex}");
            return StatusCode(500, new { error = "Upload failed. Please try again.", detail = ex.Message });
        }
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<Media>>> GetAll()
    {
        return Ok(await _repository.GetAllAsync());
    }

    [HttpGet("property/{propertyId}")]
    public async Task<ActionResult<IEnumerable<Media>>> GetPropertyMedia(int propertyId)
    {
        if (propertyId <= 0) return BadRequest("Invalid propertyId.");
        var media = await _db.Media
            .Where(m => m.PropertyId == propertyId)
            .OrderByDescending(m => m.IsPrimary)
            .ThenByDescending(m => m.UploadedAt)
            .ToListAsync();
        return Ok(media);
    }

    [HttpGet("property/{propertyId}/cover")]
    public async Task<IActionResult> GetPropertyCover(int propertyId)
    {
        if (propertyId <= 0) return BadRequest("Invalid propertyId.");

        var media = await _db.Media
            .Where(m => m.PropertyId == propertyId && m.MediaType == MediaType.Image)
            .OrderByDescending(m => m.IsPrimary)
            .ThenByDescending(m => m.UploadedAt)
            .FirstOrDefaultAsync();

        if (media == null) return NotFound();

        return Ok(media);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<Media>> Get(int id)
    {
        var media = await _repository.GetByIdAsync(id);
        if (media == null)
            return NotFound();
        return Ok(media);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, Media media)
    {
        if (id != media.Id)
            return BadRequest();

        var exists = await _repository.GetByIdAsync(id);
        if (exists == null)
            return NotFound();

        await _repository.UpdateAsync(id, media);
        return NoContent();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var media = await _repository.GetByIdAsync(id);
        if (media == null)
            return NotFound("Media not found.");

        var fileName = media.Url?.Split('/').LastOrDefault();

        if (!string.IsNullOrWhiteSpace(fileName))
        {
            try
            {
                await _gcsService.DeleteFileAsync(
                    fileName,
                    media.MediaType,
                    media.BlogId,
                    media.ProjectId,
                    media.PropertyId
                );
            }
            catch (Exception ex)
            {
                Console.WriteLine($"GCS deletion failed for file '{fileName}': {ex.Message}");
            }
        }

        await _repository.DeleteAsync(id);
        return Ok(new { message = "Media deleted successfully." });
    }
}

public class UploadMediaRequest
{
    public IFormFile? File { get; set; }
    public int PropertyId { get; set; }
    public int BlogId { get; set; }
    public int ProjectId { get; set; }
    public MediaType MediaType { get; set; }
}
