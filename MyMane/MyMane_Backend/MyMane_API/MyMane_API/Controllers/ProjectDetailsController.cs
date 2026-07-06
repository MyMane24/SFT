using Microsoft.AspNetCore.Mvc;
using MyMane_API.Contracts;
using MyMane_API.Models;

namespace MyMane_API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ProjectDetailsController : Controller
    {
        private readonly IRepository<ProjectDetail> _repository;

        public ProjectDetailsController(IRepository<ProjectDetail> repository)
        {
            _repository = repository;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<ProjectDetail>>> GetAll()
        {
            return Ok(await _repository.GetAllAsync());
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<ProjectDetail>> Get(int id)
        {
            var detail = await _repository.GetByIdAsync(id);
            if (detail == null)
                return NotFound();
            return Ok(detail);
        }

        [HttpPost]
        public async Task<ActionResult<ProjectDetail>> Create(ProjectDetail projectDetail)
        {
            await _repository.AddAsync(projectDetail);
            return CreatedAtAction(nameof(Get), new { id = projectDetail.Project_Id }, projectDetail);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id, ProjectDetail projectDetail)
        {
            if (id != projectDetail.Project_Id)
                return BadRequest();

            var exists = await _repository.GetByIdAsync(id);
            if (exists == null)
                return NotFound();

            await _repository.UpdateAsync(id,projectDetail);
            return NoContent();
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var detail = await _repository.GetByIdAsync(id);
            if (detail == null)
                return NotFound();

            await _repository.DeleteAsync(id);
            return NoContent();
        }
        [HttpGet("columns")]
        public IActionResult GetColumns()
        {
            var columns = typeof(ProjectDetail)
                .GetProperties()
                .Select(p => p.Name)
                .ToList();

            return Ok(columns);
        }
    }
}
