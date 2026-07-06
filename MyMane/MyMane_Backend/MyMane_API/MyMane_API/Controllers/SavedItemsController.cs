using Microsoft.AspNetCore.Mvc;
using MyMane_API.Contracts;
using MyMane_API.Models;
using MyMane_API;

namespace MyMane_API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class SavedItemsController : Controller
    {
        private readonly IRepository<SavedItem> _repository;
        private readonly MyManeDbContext _context;

        public SavedItemsController(IRepository<SavedItem> repository, MyManeDbContext context)
        {
            _repository = repository;
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<SavedItem>>> GetAll()
        {
            return Ok(await _repository.GetAllAsync());
        }

        // Get saved item by id
        [HttpGet("{id}")]
        public async Task<ActionResult<SavedItem>> GetById(int id)
        {
            var all = await _repository.GetAllAsync();
            var item = all.FirstOrDefault(s => s.Id == id);
            if (item == null)
                return NotFound();
            return Ok(item);
        }

        // Get saved item by user and property (compatibility)
        [HttpGet("byUserProperty/{userId}/{propertyId}")]
        public async Task<ActionResult<SavedItem>> GetByUserProperty(int userId, int propertyId)
        {
            var all = await _repository.GetAllAsync();
            var item = all.FirstOrDefault(s => s.User_Id == userId && s.Property_Id == propertyId);
            if (item == null)
                return NotFound();
            return Ok(item);
        }

        [HttpPost]
        public async Task<ActionResult<SavedItem>> Create(SavedItem item)
        {
            var all = await _repository.GetAllAsync();
            var exists = all.Any(s => s.User_Id == item.User_Id && s.Property_Id == item.Property_Id);
            if (exists)
                return Conflict("Saved item already exists.");

            await _repository.AddAsync(item);
            // return created item including generated Id
            return CreatedAtAction(nameof(GetById), new { id = item.Id }, item);
        }

        // Delete by id
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteById(int id)
        {
            var all = await _repository.GetAllAsync();
            var item = all.FirstOrDefault(s => s.Id == id);
            if (item == null)
                return NotFound();

            _context.Saved_Items.Remove(item);
            await _context.SaveChangesAsync();
            return NoContent();
        }

        // Delete by user and property (compatibility)
        [HttpDelete("byUserProperty/{userId}/{propertyId}")]
        public async Task<IActionResult> DeleteByUserProperty(int userId, int propertyId)
        {
            var all = await _repository.GetAllAsync();
            var item = all.FirstOrDefault(s => s.User_Id == userId && s.Property_Id == propertyId);
            if (item == null)
                return NotFound();

            _context.Saved_Items.Remove(item);
            await _context.SaveChangesAsync();
            return NoContent();
        }
    }
}
