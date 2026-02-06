import axios from "axios";

import { AddressCreateDto, AddressReadDto } from "../types/Address";
import { OrderCreateDto, OrderReadDto } from "../types/Order";
import { base_localhost_URL } from "../types/Auth";

const API_URL = base_localhost_URL;

// Create Address
export const createAddress = async (
  addressData: AddressCreateDto,
): Promise<AddressReadDto> => {
  const response = await axios.post(`${API_URL}/addresses`, addressData);
  return response.data;
};

// Create Order
export const createOrder = async (
  orderData: OrderCreateDto,
): Promise<OrderReadDto> => {
  const response = await axios.post(`${API_URL}/orders`, orderData, {
    headers: {
      Authorization: `Bearer ${JSON.parse(localStorage.getItem("Token") || "{}").token}`,
    },
  });
  return response.data;
};

// Get Orders by User ID
export const fetchUserOrders = async (
  userId: string,
): Promise<OrderReadDto[]> => {
  const response = await axios.get(`${API_URL}/orders/user/${userId}`, {
    headers: {
      Authorization: `Bearer ${JSON.parse(localStorage.getItem("Token") || "{}").token}`,
    },
  });
  return response.data;
};

// Get Order by ID
export const fetchOrder = async (orderId: string): Promise<OrderReadDto> => {
  const response = await axios.get(`${API_URL}/orders/${orderId}`, {
    headers: {
      Authorization: `Bearer ${JSON.parse(localStorage.getItem("Token") || "{}").token}`,
    },
  });
  return response.data;
};

// Cancel Order
export const cancelOrder = async (orderId: string): Promise<OrderReadDto> => {
  const response = await axios.post(
    `${API_URL}/orders/${orderId}/cancel`,
    {},
    {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem("Token") || "{}").token}`,
      },
    },
  );
  return response.data.order;
};
