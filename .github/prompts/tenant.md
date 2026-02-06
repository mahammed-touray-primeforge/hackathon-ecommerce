Multi-Tenancy Implementation
Architecture Overview
┌─────────────────────────────────────────────────────────────┐
│                      Request Pipeline                        │
├─────────────────────────────────────────────────────────────┤
│ 1. Authentication Middleware (JWT validation)                │
│ 2. TenantResolutionMiddleware (extract TenantId from JWT)   │
│ 3. Authorization Middleware                                  │
│ 4. Controller → Service → Repository                        │
│ 5. DbContext with Global Query Filters (auto-filter)        │
└─────────────────────────────────────────────────────────────┘
Step 3.1: Create Domain Entities
New File: backend/Ecommerce.Domain/src/Shared/ITenantEntity.cs

namespace Ecommerce.Domain.src.Shared
{
    public interface ITenantEntity
    {
        Guid TenantId { get; set; }
    }
}
New File: backend/Ecommerce.Domain/src/Entities/TenantAggregate/Tenant.cs

using System.ComponentModel.DataAnnotations;
using Ecommerce.Domain.src.Shared;

namespace Ecommerce.Domain.src.Entities.TenantAggregate
{
    public class Tenant : BaseEntity
    {
        [Required]
        [MaxLength(100)]
        public string Name { get; set; } = string.Empty;

        [Required]
        [MaxLength(100)]
        public string Subdomain { get; set; } = string.Empty;

        public bool IsActive { get; set; } = true;
    }
}
New File: backend/Ecommerce.Domain/src/Entities/UserAggregate/UserTenant.cs

using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Ecommerce.Domain.src.Entities.TenantAggregate;
using Ecommerce.Domain.src.Shared;

namespace Ecommerce.Domain.src.Entities.UserAggregate
{
    public class UserTenant : BaseEntity
    {
        [Required]
        public Guid UserId { get; set; }

        [Required]
        public Guid TenantId { get; set; }

        public virtual User? User { get; set; }
        public virtual Tenant? Tenant { get; set; }
    }
}
Step 3.2: Add TenantId to Existing Entities
Modify these entities to implement ITenantEntity: - Product.cs - Add TenantId property - Category.cs - Add TenantId property - Order.cs - Add TenantId property - Cart.cs - Add TenantId property - Review.cs - Add TenantId property

Example for Product:

public class Product : BaseEntity, ITenantEntity
{
    // Existing properties...

    [Required]
    public Guid TenantId { get; set; }  // ADD THIS
}
Step 3.3: Create Tenant Context Service
New File: backend/Ecommerce.Service/src/TenantService/ITenantContextService.cs

namespace Ecommerce.Service.src.TenantService
{
    public interface ITenantContextService
    {
        Guid TenantId { get; }
        bool HasTenant { get; }
        void SetTenant(Guid tenantId);
    }
}
New File: backend/Ecommerce.Service/src/TenantService/TenantContextService.cs

namespace Ecommerce.Service.src.TenantService
{
    public class TenantContextService : ITenantContextService
    {
        private Guid _tenantId;

        public Guid TenantId => _tenantId;
        public bool HasTenant => _tenantId != Guid.Empty;

        public void SetTenant(Guid tenantId)
        {
            _tenantId = tenantId;
        }
    }
}
Step 3.4: Create Tenant Resolution Middleware
New File: backend/Ecommerce.Presentation/src/Middleware/TenantResolutionMiddleware.cs

using Ecommerce.Service.src.TenantService;
using System.Security.Claims;

namespace Ecommerce.Presentation.src.Middleware
{
    public class TenantResolutionMiddleware
    {
        private readonly RequestDelegate _next;

        public TenantResolutionMiddleware(RequestDelegate next)
        {
            _next = next;
        }

        public async Task InvokeAsync(HttpContext context, ITenantContextService tenantContextService)
        {
            if (context.User.Identity?.IsAuthenticated == true)
            {
                var tenantIdClaim = context.User.FindFirst("tenant_id");
                if (tenantIdClaim != null && Guid.TryParse(tenantIdClaim.Value, out var tenantId))
                {
                    tenantContextService.SetTenant(tenantId);
                }
            }

            await _next(context);
        }
    }
}
Step 3.5: Update ApplicationDbContext
File: backend/Ecommerce.Infrastructure/src/Database/ApplicationDbContext.cs

Add global query filters:

public class ApplicationDbContext : DbContext
{
    private readonly ITenantContextService? _tenantContextService;

    public ApplicationDbContext(
        DbContextOptions<ApplicationDbContext> options,
        ITenantContextService? tenantContextService = null) : base(options)
    {
        _tenantContextService = tenantContextService;
    }

    // Add new DbSets
    public DbSet<Tenant> Tenants { get; set; }
    public DbSet<UserTenant> UserTenants { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // Existing configuration...

        // Add global query filters for tenant isolation
        if (_tenantContextService != null)
        {
            modelBuilder.Entity<Product>()
                .HasQueryFilter(p => p.TenantId == _tenantContextService.TenantId);
            modelBuilder.Entity<Category>()
                .HasQueryFilter(c => c.TenantId == _tenantContextService.TenantId);
            modelBuilder.Entity<Order>()
                .HasQueryFilter(o => o.TenantId == _tenantContextService.TenantId);
            modelBuilder.Entity<Cart>()
                .HasQueryFilter(c => c.TenantId == _tenantContextService.TenantId);
            modelBuilder.Entity<Review>()
                .HasQueryFilter(r => r.TenantId == _tenantContextService.TenantId);
        }

        // Add indexes for performance
        modelBuilder.Entity<Product>().HasIndex(p => p.TenantId);
        modelBuilder.Entity<Category>().HasIndex(c => c.TenantId);
        modelBuilder.Entity<Order>().HasIndex(o => o.TenantId);
    }

    // Auto-set TenantId on save
    public override async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        if (_tenantContextService?.HasTenant == true)
        {
            foreach (var entry in ChangeTracker.Entries<ITenantEntity>()
                .Where(e => e.State == EntityState.Added && e.Entity.TenantId == Guid.Empty))
            {
                entry.Entity.TenantId = _tenantContextService.TenantId;
            }
        }
        return await base.SaveChangesAsync(cancellationToken);
    }
}
Step 3.6: Update TokenService
File: backend/Ecommerce.Infrastructure/src/Repository/Service/TokenService.cs

Add TenantId to JWT claims:

var claims = new List<Claim>
{
    new Claim(ClaimTypes.NameIdentifier, token.Id.ToString()),
    new Claim(ClaimTypes.Role, token.Role.ToString()),
    new Claim(ClaimTypes.Email, token.Email),
    new Claim("tenant_id", token.TenantId.ToString())  // ADD THIS
};
Step 3.7: Update Token Model
File: backend/Ecommerce.Domain/src/Auth/Token.cs

public class Token
{
    public Guid Id { get; set; }
    public UserRole Role { get; set; }
    public string Email { get; set; } = string.Empty;
    public Guid TenantId { get; set; }  // ADD THIS
}
Step 3.8: Update Program.cs
File: backend/Ecommerce.Infrastructure/Program.cs

// Add service registration
builder.Services.AddScoped<ITenantContextService, TenantContextService>();

// In middleware pipeline (after UseAuthentication, before UseAuthorization)
app.UseAuthentication();
app.UseMiddleware<TenantResolutionMiddleware>();  // ADD THIS
app.UseAuthorization();
Step 3.9: Update AuthManagement
File: backend/Ecommerce.Service/src/AuthService/AuthManagement.cs

Modify login to resolve tenant and include in token:

// After validating user, get their tenant
var userTenant = await _userTenantRepository.GetByUserIdAsync(foundUserByEmail.Id);
var tenantId = userTenant?.TenantId ?? Guid.Empty;

var token = new Token
{
    Id = foundUserByEmail.Id,
    Email = foundUserByEmail.Email,
    Role = foundUserByEmail.Role,
    TenantId = tenantId  // ADD THIS
};
Step 3.10: Create Migration
cd backend/Ecommerce.Infrastructure
dotnet ef migrations add AddMultiTenancy
dotnet ef database update