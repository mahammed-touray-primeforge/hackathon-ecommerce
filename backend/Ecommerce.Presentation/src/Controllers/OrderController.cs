using System.Security.Claims;
using Asp.Versioning;
using Ecommerce.Domain.Enums;
using Ecommerce.Domain.src.Entities.OrderAggregate;
using Ecommerce.Domain.src.Exceptions;
using Ecommerce.Service.src.OrderService;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;

namespace Ecommerce.Presentation.src.Controllers
{
    [ApiVersion("1.0")]
    [ApiController]
    [Route("api/v{version:apiVersion}/[Controller]s")]
    public class OrderController : AppController<Order, OrderReadDto, OrderCreateDto, OrderUpdateDto>
    {
        private readonly IOrderManagement _orderManagement;
        private readonly ILogger<OrderController> _logger;

        public OrderController(IOrderManagement orderManagement, ILogger<OrderController> logger) : base(orderManagement, logger)
        {
            _orderManagement = orderManagement;
            _logger = logger;
        }

        // POST: api/v1/orders
        [HttpPost]
        [Authorize]
        public override async Task<ActionResult<OrderReadDto>> CreateAsync([FromBody] OrderCreateDto createDto)
        {
            if (createDto == null)
            {
                return BadRequest("Invalid order data.");
            }

            if (createDto.UserId == Guid.Empty)
            {
                return BadRequest("User ID is required.");
            }

            if (createDto.ShippingAddressId == Guid.Empty)
            {
                return BadRequest("Shipping address ID is required.");
            }

            if (createDto.OrderItems == null || !createDto.OrderItems.Any())
            {
                return BadRequest("Order must contain at least one item.");
            }

            try
            {
                var createdOrder = await _orderManagement.CreateAsync(createDto);
                _logger.LogInformation($"Order created successfully. Order ID: {createdOrder.Id}, User ID: {createDto.UserId}");
                return Ok(createdOrder);
            }
            catch (ArgumentException ex)
            {
                _logger.LogWarning(ex, $"Invalid order data for user {createDto.UserId}");
                return BadRequest(ex.Message);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error creating order for user {createDto.UserId}");
                return StatusCode(500, "Error creating order.");
            }
        }

        // GET: api/v1/order/user/{userId}
        [HttpGet("user/{userId}")]
        [Authorize]
        public async Task<IActionResult> GetOrdersByUserId(Guid userId)
        {
        try
            {
                var currentUserId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                if (currentUserId == null || currentUserId != userId.ToString())
                {
                    return Forbid("You are not authorized to view orders for this user.");
                }

                var orders = await _orderManagement.GetOrdersByUserIdAsync(userId);
                Console.WriteLine($"Retrieved {orders.Count()} orders for user {userId}");
                return Ok(orders);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error getting orders for user {userId}");
                return StatusCode(500, "Error retrieving orders.");
            }
        }

        // GET: api/v1/order/status/{status}
        [HttpGet("status/{status}")]
        [Authorize]
        public async Task<IActionResult> GetOrdersByStatus(OrderStatus status)
        {
            try
            {
                var orders = await _orderManagement.GetOrdersByStatusAsync(status);
                return Ok(orders);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error getting orders by status {status}");
                return StatusCode(500, "Error retrieving orders.");
            }
        }

        // GET: api/v1/order/date-range
        [HttpGet("date-range")]
        public async Task<IActionResult> GetOrdersByDateRange([FromQuery] DateTime startDate, [FromQuery] DateTime endDate)
        {
            try
            {
                var orders = await _orderManagement.GetOrdersByDateRangeAsync(startDate, endDate);
                return Ok(orders);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error getting orders by date range: {startDate} to {endDate}");
                return StatusCode(500, "Error retrieving orders.");
            }
        }

        // GET: api/v1/order/total-price/{orderId}
        [HttpGet("total-price/{orderId}")]
        public async Task<IActionResult> GetTotalPriceByOrderId(Guid orderId)
        {
            try
            {
                var totalPrice = await _orderManagement.GetTotalPriceByOrderIdAsync(orderId);
                return Ok(new { OrderId = orderId, TotalPrice = totalPrice });
            }
            catch (InvalidOperationException ex)
            {
                _logger.LogError(ex, $"Order not found: {orderId}");
                return NotFound(ex.Message);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error getting total price for order {orderId}");
                return StatusCode(500, "Error retrieving order total price.");
            }
        }

        // POST: api/v1/orders/{orderId}/cancel
        [HttpPost("{orderId}/cancel")]
        [Authorize]
        public async Task<IActionResult> CancelOrder(Guid orderId)
        {
            try
            {
                // Get the current user ID from the claims
                var currentUserId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                if (string.IsNullOrEmpty(currentUserId))
                {
                    _logger.LogWarning($"Unauthorized cancellation attempt for order {orderId}");
                    return Unauthorized("User not authenticated.");
                }

                if (!Guid.TryParse(currentUserId, out var userId))
                {
                    _logger.LogWarning($"Invalid user ID format: {currentUserId}");
                    return BadRequest("Invalid user ID format.");
                }

                // Call the service to cancel the order
                var cancelledOrder = await _orderManagement.CancelOrderAsync(orderId, userId);
                _logger.LogInformation($"Order {orderId} successfully cancelled by user {userId}");
                
                return Ok(new 
                { 
                    Message = "Order cancelled successfully", 
                    Order = cancelledOrder 
                });
            }
            catch (EntityNotFoundException ex)
            {
                _logger.LogWarning(ex, $"Order not found: {orderId}");
                return NotFound(ex.Message);
            }
            catch (UnauthorizedActionException ex)
            {
                _logger.LogWarning(ex, $"Unauthorized cancellation attempt for order {orderId}");
                return Forbid(ex.Message);
            }
            catch (OrderCancellationException ex)
            {
                _logger.LogWarning(ex, $"Cannot cancel order {orderId}: {ex.Message}");
                return BadRequest(ex.Message);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error cancelling order {orderId}");
                return StatusCode(500, "Error cancelling order. Please try again later.");
            }
        }
    }
}
