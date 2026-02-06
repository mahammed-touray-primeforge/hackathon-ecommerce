## Plan: Checkout Page Implementation

This plan implements a simple and effective checkout page that collects shipping address, displays order summary from cart, and submits orders to the backend API. The implementation follows existing patterns from [Login.tsx](frontend/src/pages/Login.tsx) for forms and [cartSlice.ts](frontend/src/redux/slices/cartSlice.ts) for state management.

**Key decision**: The current `CartItemBase` type lacks `productId`, storing only product name. The plan includes updating the cart type to track `productId` for proper order creation.

---

**Steps**

1. **Create TypeScript types** in [frontend/src/types/Order.ts](frontend/src/types/Order.ts) and [frontend/src/types/Address.ts](frontend/src/types/Address.ts)
   - Add `OrderStatus` enum, `OrderCreateDto`, `OrderReadDto`, `OrderItemCreateDto` (matching backend [OrderDtos.cs](backend/Ecommerce.Service/src/OrderService/OrderDtos.cs))
   - Add `AddressCreateDto`, `AddressReadDto` (matching backend [AddressDtos.cs](backend/Ecommerce.Service/src/AddressService/AddressDtos.cs))

2. **Update CartItem type** in [frontend/src/types/CartItem.ts](frontend/src/types/CartItem.ts)
   - Add `productId: string` field to `CartItemBase` interface
   - This enables order item creation with proper product reference

3. **Create API services** in [frontend/src/services/orderService.ts](frontend/src/services/orderService.ts)
   - `createAddress(addressData)` → `POST /api/v1/addresss`
   - `createOrder(orderData)` → `POST /api/v1/orders`
   - Follow pattern from [userService.ts](frontend/src/services/userService.ts)

4. **Create Redux thunks** in [frontend/src/redux/thunks/orderThunks.ts](frontend/src/redux/thunks/orderThunks.ts)
   - `createOrderThunk` — async thunk that:
     1. Creates address via API
     2. Creates order with address ID and cart items
     3. Returns order confirmation

5. **Create order slice** in [frontend/src/redux/slices/orderSlice.ts](frontend/src/redux/slices/orderSlice.ts)
   - State: `{ currentOrder, loading, error }`
   - Handle `createOrderThunk` pending/fulfilled/rejected
   - Add to store in [store.ts](frontend/src/redux/store.ts)

6. **Implement Checkout page** in [frontend/src/pages/Checkout.tsx](frontend/src/pages/Checkout.tsx)
   - **Header**: Use `Title` component with "Checkout"
   - **Order summary section**: Display cart items, quantities, prices from `state.cartR`
   - **Shipping address form**: 6 fields (unitNumber, streetNumber, addressLine1, addressLine2, city, postalCode, country) using `react-hook-form` with validation
   - **Submit button**: Dispatches `createOrderThunk`, clears cart via `clearCart()`, navigates to confirmation
   - **Loading/error states**: Match existing patterns
   - **Login guard**: Check `state.authR.authenticated`, redirect to `/login` if not authenticated

7. **Create OrderConfirmation page** in [frontend/src/pages/OrderConfirmation.tsx](frontend/src/pages/OrderConfirmation.tsx)
   - Display success message with order ID
   - Link to view orders or continue shopping

8. **Add route** in [frontend/src/App.tsx](frontend/src/App.tsx)
   - Add `/order-confirmation` route inside protected routes block

---

**Verification**

1. Navigate to `/cart` with items, click "Proceed to Checkout"
2. Fill shipping form, submit
3. Verify order created in backend (check `/api/v1/orders`)
4. Verify cart is cleared after successful order
5. Verify redirect to order confirmation page
6. Test unauthenticated users are redirected to login

---

**Decisions**

- **Authentication required**: Checkout requires login (matches backend `[Authorize]` on order endpoints)
- **Address creation inline**: Create new address with each order (no saved addresses feature in scope)
- **Simple payment**: No payment integration — order created with `Pending` status (payment can be added later)
- **CartItem update**: Requires adding `productId` to cart items for backend compatibility
