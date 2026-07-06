using MyMane_API.Models;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace MyMane_API.Contracts
{
    public interface IRepository<T>
    {
        Task<IEnumerable<T>> GetAllAsync();
        Task<T?> GetByIdAsync(int id);
        Task<T> AddAsync(T entity);
        Task<T?> UpdateAsync(int id, T entity);
        Task<T?> DeleteAsync(int id);
        Task<object> GetPriceRange();
        Task UpdateAsync(T entity);
        Task<IEnumerable<Property>> GetAllWithLookupsAsync();
    }
}
