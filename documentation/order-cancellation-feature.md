# Order Cancellation with Inventory Recovery Feature

## Overview
This feature implements safe order cancellation with automatic inventory recovery, ensuring business rules are followed and stock levels are properly restored.

## Business Rules Implemented

### Order Cancellation Rules
An order **CAN** be cancelled if:
- Order status is `Pending` or `Processing`
- Order has **NOT** been shipped (Shipment status is not `Shipped` or `Delivered`)

An order **CANNOT** be cancelled if:
- Order status is `Completed`
- Order is already `Canceled`
- Order has been `Shipped` or `Delivered`

### Inventory Recovery Rules
When an order is successfully cancelled:
- Product stock is restored for all order items
- Stock is added back to each product's quantity
- The operation is wrapped in a transaction to ensure atomicity
- If cancellation fails, inventory remains unchanged

## Implementation Details

### 1. Custom Exception
**File:** `backend/Ecommerce.Domain/src/Exceptions/OrderCancellationException.cs`

Created a custom exception for order cancellation failures with clear error messages.

### 2. Service Layer
**Files:**
- `backend/Ecommerce.Service/src/OrderService/IOrderManagement.cs`
- `backend/Ecommerce.Service/src/OrderService/OrderManagement.cs`

**Added Method:** `Task<OrderReadDto> CancelOrderAsync(Guid orderId, Guid userId)`

**Process Flow:**
1. Retrieves the order by ID
2. Verifies the order belongs to the requesting user (authorization)
3. Validates order status (must be Pending or Processing)
4. Checks if order is already cancelled
5. Validates shipment status (cannot be Shipped or Delivered)
6. Within a transaction:
   - Restores inventory for each order item
   - Updates order status to Canceled
   - Updates shipment status to Canceled (if exists)
7. Returns the updated order

**Transaction Safety:**
The implementation uses `TransactionScope` to ensure that:
- All database changes are committed together
- If any operation fails, all changes are rolled back
- Inventory is never partially restored

### 3. Controller Layer
**File:** `backend/Ecommerce.Presentation/src/Controllers/OrderController.cs`

**Added Endpoint:** `POST /api/v1/orders/{orderId}/cancel`

**Features:**
- Requires authentication (`[Authorize]`)
- Extracts user ID from JWT claims
- Calls the service layer to cancel the order
- Returns appropriate HTTP status codes:
  - `200 OK` - Order cancelled successfully
  - `400 Bad Request` - Cannot cancel (business rule violation)
  - `401 Unauthorized` - User not authenticated
  - `403 Forbidden` - User doesn't own the order
  - `404 Not Found` - Order doesn't exist
  - `500 Internal Server Error` - Server error

### 4. Test Updates
**File:** `backend/Ecommerce.Tests/src/Service/OrderServiceTests.cs`

Updated the test constructor to include the new `IShipmentRepository` dependency.

## API Usage

### Request
```http
POST /api/v1/orders/{orderId}/cancel
Authorization: Bearer {jwt_token}
```

### Success Response (200 OK)
```json
{
  "message": "Order cancelled successfully",
  "order": {
    "id": "guid",
    "userId": "guid",
    "orderDate": "2026-02-06T10:00:00Z",
    "totalPrice": 99.99,
    "shippingAddressId": "guid",
    "orderStatus": "Canceled"
  }
}
```

### Error Response (400 Bad Request)
```json
{
  "message": "Cannot cancel order. The order has already been shipped."
}
```

## Security Features
- **Authorization:** Only the order owner can cancel their order
- **Authentication:** Requires valid JWT token
- **User Verification:** Confirms user ID from token matches order's user ID

## Data Integrity
- **Atomic Operations:** All changes are wrapped in a transaction
- **Rollback on Failure:** If any step fails, all changes are reverted
- **Stock Safety:** Product quantities are updated using the existing `UpdateStock` method
- **Validation:** Multiple checks ensure business rules are enforced

## Error Handling
The implementation handles various error scenarios:
- Order not found
- Unauthorized access
- Already cancelled orders
- Completed orders
- Shipped/delivered orders
- Database errors
- Transaction failures

## Testing Recommendations

### Unit Tests Needed
1. Test successful cancellation (Pending order)
2. Test successful cancellation (Processing order)
3. Test rejection for Completed orders
4. Test rejection for already Canceled orders
5. Test rejection for Shipped orders
6. Test rejection for Delivered orders
7. Test authorization (wrong user)
8. Test inventory recovery
9. Test transaction rollback on failure

### Integration Tests Needed
1. End-to-end cancellation flow
2. Verify stock restoration in database
3. Verify shipment status update
4. Test concurrent cancellation attempts

## Future Enhancements
Consider adding:
- Refund processing integration
- Email notifications on cancellation
- Cancellation reason tracking
- Time-based cancellation windows
- Admin override capabilities
- Partial order cancellation
- Webhook notifications for external systems

## Dependencies
The feature relies on:
- Entity Framework Core transactions
- ASP.NET Core authentication/authorization
- Existing repository pattern implementation
- Product inventory management system
