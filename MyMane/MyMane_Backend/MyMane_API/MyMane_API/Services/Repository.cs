using Microsoft.EntityFrameworkCore;
using MyMane_API;
using MyMane_API.Contracts;
using MyMane_API.Models;
namespace MyMane_AP.Services
{
    public class Repository<T> : IRepository<T> where T : class
    {
        private readonly MyManeDbContext _context;
        private readonly DbSet<T> _dbSet;

        public Repository(MyManeDbContext context)
        {
            _context = context;
            _dbSet = _context.Set<T>();
        }

        public async Task<IEnumerable<T>> GetAllAsync()
        {
            return await _dbSet.ToListAsync();
        }

        public async Task<T?> GetByIdAsync(int id)
        {
            return await _dbSet.FindAsync(id);
        }

        public async Task<T> AddAsync(T entity)
        {
            await _dbSet.AddAsync(entity);
            await _context.SaveChangesAsync();
            return entity;
        }
        public async Task UpdateAsync(T entity)
        {
            _dbSet.Update(entity);
            await _context.SaveChangesAsync();
        }
        public async Task<T?> UpdateAsync(int id, T entity)
        {
            var existingEntity = await _dbSet.FindAsync(id);
            if (existingEntity == null) return default;

            _context.Entry(existingEntity).CurrentValues.SetValues(entity);
            await _context.SaveChangesAsync();
            return existingEntity;
        }

        public async Task<T?> DeleteAsync(int id)
        {
            var entity = await _dbSet.FindAsync(id);
            if (entity == null) return default;

            _dbSet.Remove(entity);
            await _context.SaveChangesAsync();
            return entity;
        }

        public async Task<object>GetPriceRange()
        {
            var prices = await _context.Property_Pricing
              .Select(p => new {
                  Rent = p.Rent,
                  SalePrice = p.Sale_Price,
                  LeaseAmount = p.Lease_Amount
              })
              .ToListAsync();

            var allPrices = prices.SelectMany(p => new[] {
        p.Rent ?? 0,
        p.SalePrice ?? 0,
        p.LeaseAmount ?? 0
    }).Where(price => price > 0).ToList();

            if (!allPrices.Any())
            {
                return new { min = 0, max = 1000000 };
            }

            return new
            {
                min = allPrices.Min(),
                max = allPrices.Max()
            };
        }
        public async Task<IEnumerable<Property>> GetAllWithLookupsAsync()
        {
            return await _context.Properties
                .Include(p => p.PropertyType)
                .Include(p => p.ListingType)
                .ToListAsync();
        }

    }
}
