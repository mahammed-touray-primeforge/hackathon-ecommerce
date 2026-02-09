using Ecommerce.Domain.src.Entities.UserAggregate;
using Ecommerce.Domain.src.Interfaces;
using Ecommerce.Infrastructure.src.Database;
using Microsoft.EntityFrameworkCore;

namespace Ecommerce.Infrastructure.src.Repository
{
    public class UserTenantRepository : IUserTenantRepository
    {
        private readonly ApplicationDbContext _context;

        public UserTenantRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<UserTenant?> GetByUserIdAsync(Guid userId)
        {
            return await _context.UserTenants
                .FirstOrDefaultAsync(ut => ut.UserId == userId);
        }

        public async Task<IEnumerable<UserTenant>> GetTenantsByUserIdAsync(Guid userId)
        {
            return await _context.UserTenants
                .Where(ut => ut.UserId == userId)
                .Include(ut => ut.Tenant)
                .ToListAsync();
        }

        public async Task<UserTenant> CreateAsync(UserTenant userTenant)
        {
            await _context.UserTenants.AddAsync(userTenant);
            await _context.SaveChangesAsync();
            return userTenant;
        }

        public async Task<bool> UserBelongsToTenantAsync(Guid userId, Guid tenantId)
        {
            return await _context.UserTenants
                .AnyAsync(ut => ut.UserId == userId && ut.TenantId == tenantId);
        }
    }
}
