using Microsoft.AspNetCore.Mvc;
using MyMane_API.Contracts;
using MyMane_API.Models;

namespace MyMane_API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class PropertyTypeController : Controller
    {
        private readonly IRepository<PropertyType> _repository;

        public PropertyTypeController(IRepository<PropertyType> repository)
        {
            _repository = repository;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<PropertyType>>> GetAll()
        {
            return Ok(await _repository.GetAllAsync());
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<PropertyType>> Get(int id)
        {
            var item = await _repository.GetByIdAsync(id);
            if (item == null)
                return NotFound();
            return Ok(item);
        }

        [HttpPost]
        public async Task<ActionResult<PropertyType>> Create(PropertyType propertyType)
        {
            await _repository.AddAsync(propertyType);
            return CreatedAtAction(nameof(Get), new { id = propertyType.Id }, propertyType);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id, PropertyType updated)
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
