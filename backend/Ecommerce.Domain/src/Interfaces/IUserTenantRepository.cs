using Ecommerce.Domain.src.Entities.UserAggregate;

namespace Ecommerce.Domain.src.Interfaces
{
    public interface IUserTenantRepository
    {
        Task<UserTenant?> GetByUserIdAsync(Guid userId);
        Task<IEnumerable<UserTenant>> GetTenantsByUserIdAsync(Guid userId);
        Task<UserTenant> CreateAsync(UserTenant userTenant);
        Task<bool> UserBelongsToTenantAsync(Guid userId, Guid tenantId);
    }
}
