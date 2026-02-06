namespace Ecommerce.Service.src.TenantService
{
    public interface ITenantContextService
    {
        Guid TenantId { get; }
        bool HasTenant { get; }
        void SetTenant(Guid tenantId);
    }
}
