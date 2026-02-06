using System.ComponentModel.DataAnnotations;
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
