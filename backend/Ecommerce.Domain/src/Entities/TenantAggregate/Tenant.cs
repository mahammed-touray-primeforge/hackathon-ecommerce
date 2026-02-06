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
