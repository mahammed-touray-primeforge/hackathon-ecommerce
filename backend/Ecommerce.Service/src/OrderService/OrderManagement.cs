using System.Transactions;
using Ecommerce.Domain.Enums;
using Ecommerce.Domain.src.Entities.OrderAggregate;
using Ecommerce.Domain.src.Interfaces;
using Ecommerce.Domain.src.Exceptions;
using Ecommerce.Service.src.Shared;

namespace Ecommerce.Service.src.OrderService
{
    public class OrderManagement : BaseService<Order, OrderReadDto, OrderCreateDto, OrderUpdateDto>, IOrderManagement
    {
        private readonly IOrderRepository _orderRepository;
        private readonly IUserRepository _userRepository;
        private readonly IAddressRepository _addressRepository;
        private readonly IOrderItemRepository _orderItemRepository;
        private readonly IProductRepository _productRepository;
        private readonly IShipmentRepository _shipmentRepository;


        public OrderManagement(
            IOrderRepository orderRepository,
            IUserRepository userRepository,
            IAddressRepository addressRepository,
            IOrderItemRepository orderItemRepository,
            IProductRepository productRepository,
            IShipmentRepository shipmentRepository) : base(orderRepository)
        {
            _orderRepository = orderRepository;
            _userRepository = userRepository;
            _addressRepository = addressRepository;
            _orderItemRepository = orderItemRepository;
            _productRepository = productRepository;
            _shipmentRepository = shipmentRepository;

        }

        public override async Task<OrderReadDto> CreateAsync(OrderCreateDto orderCreateDto)
        {
            try
            {
                // Step 1: Validate user and shipping address
                var user = await _userRepository.GetAsync(u => u.Id == orderCreateDto.UserId);
                if (user == null) throw new ArgumentException("Invalid user.");

                var address = await _addressRepository.GetAsync(a => a.Id == orderCreateDto.ShippingAddressId);
                if (address == null) throw new ArgumentException("Invalid shipping address.");

                // Step 2: Create the Order entity (TotalPrice will be calculated later)
                var newOrder = orderCreateDto.CreateEntity();
                newOrder.OrderDate = DateTime.UtcNow;  // Set order date to the current date

                // Step 3: Begin a transaction to ensure atomicity of order and order items creation
                using (var transaction = new TransactionScope(TransactionScopeAsyncFlowOption.Enabled))
                {
                    // Save the order
                    newOrder = await _orderRepository.CreateAsync(newOrder);

                    // Step 4: Create the associated order items and calculate total price
                    if (orderCreateDto.OrderItems != null && orderCreateDto.OrderItems.Any())
                    {
                        foreach (var itemDto in orderCreateDto.OrderItems)
                        {
                            // Fetch the product to get its price
                            var product = await _productRepository.GetAsync(p => p.Id == itemDto.ProductId);
                            if (product == null) throw new ArgumentException("Invalid product.");

                            // Set the price for the order item based on the product price
                            var orderItem = itemDto.CreateEntity();
                            orderItem.OrderId = newOrder.Id;  // Link order item to the newly created order
                            // orderItem.Price = product.Price;  // Set the product price for the order item
                            orderItem.Price = itemDto.UnitPrice > 0 ? itemDto.UnitPrice : product.Price; // Use provided unit price if valid, otherwise use product price

                            await _orderItemRepository.CreateAsync(orderItem);

                            // Add order item to the order and recalculate total price
                            newOrder.AddOrderItem(orderItem);
                        }
                    }

                    // Save the updated total price for the order
                    await _orderRepository.UpdateByIdAsync(newOrder);

                    // Commit transaction if all operations succeed
                    transaction.Complete();
                }

                // Step 5: Map the order entity to OrderReadDto and return
                var orderReadDto = new OrderReadDto();
                orderReadDto.FromEntity(newOrder);
                return orderReadDto;
            }
            catch (Exception ex)
            {
                throw new Exception("Failed to create order. Error: " + ex.Message);
            }
        }


        public async Task<IEnumerable<OrderReadDto>> GetOrdersByUserIdAsync(Guid userId)
        {
            var user = await _userRepository.GetAsync(u => u.Id == userId);
            if (user == null) throw new ArgumentException("Invalid user.");

            var orders = await _orderRepository.GetOrdersByUserIdAsync(userId);
            return orders.Select(order =>
            {
                var dto = new OrderReadDto();
                dto.FromEntity(order);
                return dto;
            });
        }

        public async Task<IEnumerable<OrderReadDto>> GetOrdersByStatusAsync(OrderStatus status)
        {
            var orders = await _orderRepository.GetOrdersByStatusAsync(status);
            return orders.Select(order =>
            {
                var dto = new OrderReadDto();
                dto.FromEntity(order);
                return dto;
            });
        }

        public async Task<IEnumerable<OrderReadDto>> GetOrdersByDateRangeAsync(DateTime startDate, DateTime endDate)
        {
            var orders = await _orderRepository.GetOrdersByDateRangeAsync(startDate, endDate);
            return orders.Select(order =>
            {
                var dto = new OrderReadDto();
                dto.FromEntity(order);
                return dto;
            });
        }

        public async Task<decimal> GetTotalPriceByOrderIdAsync(Guid orderId)
        {
            var order = await _orderRepository.GetAsync(o => o.Id == orderId);
            if (order == null) throw new ArgumentException("Order not found.");

            return await _orderRepository.GetTotalPriceByOrderIdAsync(orderId);
        }

        public async Task<OrderReadDto> CancelOrderAsync(Guid orderId, Guid userId)
        {
            try
            {
                // Step 1: Retrieve the order with related entities
                var order = await _orderRepository.GetAsync(o => o.Id == orderId);
                if (order == null)
                {
                    throw new EntityNotFoundException($"Order with ID {orderId} not found.");
                }

                // Step 2: Verify the order belongs to the user
                if (order.UserId != userId)
                {
                    throw new UnauthorizedActionException("You are not authorized to cancel this order.");
                }

                // Step 3: Check if the order can be cancelled based on OrderStatus
                // Can cancel if: Pending or Processing
                // Cannot cancel if: Completed or already Canceled
                if (order.OrderStatus == OrderStatus.Completed)
                {
                    throw new OrderCancellationException("Cannot cancel an order that has been completed.");
                }

                if (order.OrderStatus == OrderStatus.Canceled)
                {
                    throw new OrderCancellationException("Order is already cancelled.");
                }

                // Step 4: Check shipment status if shipment exists
                var shipment = await _shipmentRepository.GetAsync(s => s.OrderId == orderId);
                if (shipment != null)
                {
                    // Cannot cancel if order has been shipped or delivered
                    if (shipment.ShipmentStatus == ShippingStatus.Shipped ||
                        shipment.ShipmentStatus == ShippingStatus.Delivered)
                    {
                        throw new OrderCancellationException(
                            $"Cannot cancel order. The order has already been {shipment.ShipmentStatus.ToString().ToLower()}.");
                    }
                }

                // Step 5: Restore inventory within a transaction
                using (var transaction = new TransactionScope(TransactionScopeAsyncFlowOption.Enabled))
                {
                    // Get all order items for this order
                    var orderItems = await _orderItemRepository.GetAsync(oi => oi.OrderId == orderId);
                    
                    // Create a list to track all order items if orderItems is a single entity
                    var itemsList = new List<OrderItem>();
                    if (orderItems != null)
                    {
                        itemsList.Add(orderItems);
                    }

                    // If we need to get all items, we should query differently
                    // Since GetAsync returns a single item, we need to load the order with its items
                    // Let's reload the order to get the navigation properties
                    order = await _orderRepository.GetAsync(o => o.Id == orderId);
                    if (order?.OrderItems != null && order.OrderItems.Any())
                    {
                        foreach (var orderItem in order.OrderItems)
                        {
                            // Restore stock for each product
                            var product = await _productRepository.GetAsync(p => p.Id == orderItem.ProductId);
                            if (product != null)
                            {
                                // Add the ordered quantity back to the product stock
                                product.UpdateStock(orderItem.Quantity);
                                await _productRepository.UpdateByIdAsync(product);
                            }
                        }
                    }

                    // Step 6: Update order status to Canceled
                    order.UpdateOrderStatus(OrderStatus.Canceled);
                    await _orderRepository.UpdateByIdAsync(order);

                    // Step 7: Update shipment status to Canceled if exists
                    if (shipment != null)
                    {
                        shipment.ShipmentStatus = ShippingStatus.Canceled;
                        await _shipmentRepository.UpdateByIdAsync(shipment);
                    }

                    // Commit the transaction
                    transaction.Complete();
                }

                // Step 8: Return the updated order
                var orderReadDto = new OrderReadDto();
                orderReadDto.FromEntity(order);
                return orderReadDto;
            }
            catch (EntityNotFoundException)
            {
                throw;
            }
            catch (UnauthorizedActionException)
            {
                throw;
            }
            catch (OrderCancellationException)
            {
                throw;
            }
            catch (Exception ex)
            {
                throw new Exception($"Failed to cancel order. Error: {ex.Message}", ex);
            }
        }
    }
}
