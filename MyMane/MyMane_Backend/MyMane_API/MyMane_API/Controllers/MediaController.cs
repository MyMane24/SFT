using System;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using MyMane_AP.Services;
using MyMane_API.Contracts;
using MyMane_API.Models;
using MyMane_API.Models.Request;
using MyMane_API.Services;

namespace MyMane_API.Controllers
{

    [ApiController]
    [Route("api/[controller]")]
    public class MediaController : ControllerBase
    {
        private readonly GcsService _gcsService;
        private readonly MyManeDbContext _context;
        private readonly IRepository<Media> _repository;

        public MediaController(MyManeDbContext context, GcsService gcsService, IRepository<Media> repository)
        {
            _context = context;
            _gcsService = gcsService;
            _repository = repository;
        }

        [HttpPost("upload")]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> UploadMedia([FromForm] UploadMediaRequest request)
        {
            if (request.File == null || request.File.Length == 0)
                return BadRequest("File is empty");

            // Ensure exactly one foreign key is set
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
                Property_Id = request.PropertyId,
                Blog_Id = request.BlogId,
                Project_Id = request.ProjectId,
                Url = url,
                Media_Type = request.MediaType,
                Is_Primary = false
            };

            await _repository.AddAsync(media);
            await _context.SaveChangesAsync();

            return Ok(media);
        }

        // ─────────────────────────────────────────────────────────────────────
        // PDF UPLOAD (admin only — links a property brochure PDF to a property)
        // POST /api/media/upload-pdf
        // ─────────────────────────────────────────────────────────────────────

        [HttpPost("upload-pdf")]
        public async Task<IActionResult> UploadPropertyPdf(
            [FromForm] IFormFile file,
            [FromForm] int propertyId,
            [FromForm] string? whatsappCode)
        {
            try
            {
                // ── Validate ──────────────────────────────────────────────────
                if (file == null || file.Length == 0)
                    return BadRequest(new { error = "No file provided." });

                if (propertyId <= 0)
                    return BadRequest(new { error = "A valid propertyId is required." });

                var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
                if (ext != ".pdf")
                    return BadRequest(new { error = "Only PDF files are accepted." });

                // Build the final code: use custom or fall back to P{id}
                var code = string.IsNullOrWhiteSpace(whatsappCode)
                    ? $"P{propertyId}"
                    : whatsappCode.Trim().ToUpperInvariant();

                // ── Check property exists ──────────────────────────────────────
                var propertyExists = _context.Properties.Any(p => p.Id == propertyId);
                if (!propertyExists)
                    return NotFound(new { error = $"Property {propertyId} not found." });

                // ── Ensure code not taken by a different property ──────────────
                var codeTaken = _context.Media.Any(
                    m => m.WhatsApp_Code == code &&
                         m.Property_Id  != propertyId &&
                         m.Media_Type   == MediaType.pdf);

                if (codeTaken)
                    return BadRequest(new { error = $"The code '{code}' is already used by another property." });

                // ── Remove previous PDF for this property (one PDF per property) ─
                var existing = _context.Media
                    .FirstOrDefault(m => m.Property_Id == propertyId && m.Media_Type == MediaType.pdf);

                if (existing != null)
                {
                    try
                    {
                        var oldFileName = existing.Url.Split('/').LastOrDefault();
                        if (!string.IsNullOrWhiteSpace(oldFileName))
                            await _gcsService.DeleteFileAsync(oldFileName, MediaType.pdf, null, null, propertyId);
                    }
                    catch (Exception ex)
                    {
                        Console.WriteLine($"GCS old-PDF deletion failed: {ex.Message}");
                    }
                    _context.Media.Remove(existing);
                    await _context.SaveChangesAsync();
                }

                // ── Upload to GCS ──────────────────────────────────────────────
                var fileName = $"{Guid.NewGuid()}.pdf";
                var url = await _gcsService.UploadFileAsync(
                    file.OpenReadStream(),
                    fileName,
                    "application/pdf",
                    MediaType.pdf,
                    null,
                    null,
                    propertyId
                );

                // ── Save to DB ─────────────────────────────────────────────────
                var media = new Media
                {
                    Property_Id   = propertyId,
                    Url           = url,
                    Media_Type    = MediaType.pdf,
                    WhatsApp_Code = code,
                    Is_Primary    = false
                };

                _context.Media.Add(media);
                await _context.SaveChangesAsync();

                return Ok(new
                {
                    message      = "PDF uploaded successfully.",
                    propertyCode = code,
                    url          = url,
                    mediaId      = media.Id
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

        [HttpGet("property/{propertyId}/cover")]
        public async Task<IActionResult> GetPropertyCover(int propertyId)
        {
            if (propertyId <= 0) return BadRequest("Invalid propertyId.");

            var media = await _context.Media
                .Where(m => m.Property_Id == propertyId && m.Media_Type == MediaType.image)
                .OrderByDescending(m => m.Is_Primary)
                .ThenByDescending(m => m.Uploaded_At)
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
                    media.Media_Type,
                    media.Blog_Id,
                    media.Project_Id,
                    media.Property_Id
                );
            }
            catch (Exception ex)
            {
                Console.WriteLine($"GCS deletion failed for file '{fileName}': {ex.Message}");
                // You may return a warning but still delete DB entry if needed
            }
        }

        await _repository.DeleteAsync(id);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Media deleted successfully." });
    }
    }
}
