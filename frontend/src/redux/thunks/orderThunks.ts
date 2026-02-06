import { createAsyncThunk } from "@reduxjs/toolkit";

import * as orderService from "../../services/orderService";
import { AddressCreateDto } from "../../types/Address";
import { OrderCreateDto, OrderReadDto, OrderStatus } from "../../types/Order";
import { CartItemReadDto } from "../../types/CartItem";

export interface CheckoutPayload {
  userId: string;
  shippingAddress: AddressCreateDto;
  cartItems: CartItemReadDto[];
}

export const createOrderThunk = createAsyncThunk<OrderReadDto, CheckoutPayload>(
  "order/create",
  async (payload: CheckoutPayload, thunkAPI) => {
    try {
      // Step 1: Create shipping address
      const addressResponse = await orderService.createAddress(
        payload.shippingAddress,
      );

      // Step 2: Build order items from cart
      const orderItems = payload.cartItems.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      }));

      // Step 3: Create order
      const orderData: OrderCreateDto = {
        userId: payload.userId,
        shippingAddressId: addressResponse.id,
        orderStatus: OrderStatus.Pending,
        orderItems,
      };

      const orderResponse = await orderService.createOrder(orderData);
      return orderResponse;
    } catch (error: any) {
      return thunkAPI.rejectWithValue(
        error.response?.data || "Failed to create order",
      );
    }
  },
);

export const fetchUserOrdersThunk = createAsyncThunk<OrderReadDto[], string>(
  "order/fetchUserOrders",
  async (userId: string, thunkAPI) => {
    try {
      const response = await orderService.fetchUserOrders(userId);
      return response;
    } catch (error: any) {
      return thunkAPI.rejectWithValue(
        error.response?.data || "Failed to fetch orders",
      );
    }
  },
);

export const fetchOrderByIdThunk = createAsyncThunk<OrderReadDto, string>(
  "order/fetchById",
  async (orderId: string, thunkAPI) => {
    try {
      const response = await orderService.fetchOrder(orderId);
      return response;
    } catch (error: any) {
      return thunkAPI.rejectWithValue(
        error.response?.data || "Failed to fetch order",
      );
    }
  },
);

export const cancelOrderThunk = createAsyncThunk<OrderReadDto, string>(
  "order/cancel",
  async (orderId: string, thunkAPI) => {
    try {
      const response = await orderService.cancelOrder(orderId);
      return response;
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data ||
        "Failed to cancel order";
      return thunkAPI.rejectWithValue(errorMessage);
    }
  },
);
