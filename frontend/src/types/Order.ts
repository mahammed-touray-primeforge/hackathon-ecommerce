// Order status enum matching backend OrderStatus
export enum OrderStatus {
  Pending = 0,
  Processing = 1,
  Completed = 2,
  Canceled = 3,
}

export type IOrderStatus = "Pending" | "Processing" | "Completed" | "Canceled";
// DTO for creating an order item
export interface OrderItemCreateDto {
  productId: string;
  quantity: number;
}

// DTO for reading an order item
export interface OrderItemReadDto {
  id: string;
  orderId: string;
  productId: string;
  quantity: number;
}

// DTO for creating an order
export interface OrderCreateDto {
  userId: string;
  shippingAddressId: string;
  orderStatus: OrderStatus;
  orderItems: OrderItemCreateDto[];
}

// DTO for reading an order
export interface OrderReadDto {
  id: string;
  userId: string;
  orderDate: string;
  totalPrice: number;
  shippingAddressId: string;
  orderStatus: OrderStatus;
}

// State interface for Redux order slice
export interface OrderState {
  currentOrder: OrderReadDto | null;
  orders: OrderReadDto[];
  loading: boolean;
  error: string | null;
}
