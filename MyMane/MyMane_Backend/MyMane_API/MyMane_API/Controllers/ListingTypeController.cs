using Microsoft.AspNetCore.Mvc;
using MyMane_API.Contracts;
using MyMane_API.Models;

namespace MyMane_API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ListingTypeController : Controller
    {
        private readonly IRepository<ListingType> _repository;

        public ListingTypeController(IRepository<ListingType> repository)
        {
            _repository = repository;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<ListingType>>> GetAll()
        {
            return Ok(await _repository.GetAllAsync());
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<ListingType>> Get(int id)
        {
            var item = await _repository.GetByIdAsync(id);
            if (item == null)
                return NotFound();
            return Ok(item);
        }

        [HttpPost]
        public async Task<ActionResult<ListingType>> Create(ListingType listingType)
        {
            await _repository.AddAsync(listingType);
            return CreatedAtAction(nameof(Get), new { id = listingType.Id }, listingType);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id, ListingType updated)
        {
            var existing = await _repository.GetByIdAsync(id);
            if (existing == null)
                return NotFound();

            existing.Name = updated.Name;
            await _repository.UpdateAsync(id, existing);
            return NoContent();
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var existing = await _repository.GetByIdAsync(id);
            if (existing == null)
                return NotFound();

            await _repository.DeleteAsync(id);
            return NoContent();
        }
    }
}
