import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, Link } from "react-router-dom";

import Title from "../components/Title";
import { AppDispatch, RootState } from "../redux/store";
import { AddressCreateDto } from "../types/Address";
import { createOrderThunk } from "../redux/thunks/orderThunks";
import { clearCart } from "../redux/slices/cartSlice";
import { CartItemReadDto } from "../types/CartItem";

const Checkout = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();

  const { cartItems, totalPrice } = useSelector(
    (state: RootState) => state.cartR,
  );
  const { authenticated, userId } = useSelector(
    (state: RootState) => state.authR,
  );
  const { loading, error, currentOrder } = useSelector(
    (state: RootState) => state.orderR,
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AddressCreateDto>();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!authenticated) {
      navigate("/login", { state: { from: "/checkout" } });
    }
  }, [authenticated, navigate]);

  // Redirect to confirmation page after successful order
  useEffect(() => {
    if (currentOrder) {
      dispatch(clearCart());
      navigate("/order-confirmation", { state: { orderId: currentOrder.id } });
    }
  }, [currentOrder, dispatch, navigate]);

  const onSubmit = async (addressData: AddressCreateDto) => {
    if (!userId) {
      navigate("/login");
      return;
    }

    dispatch(
      createOrderThunk({
        userId,
        shippingAddress: addressData,
        cartItems,
      }),
    );
  };

  // Show empty cart message
  if (cartItems.length === 0 && !currentOrder) {
    return (
      <div className="text-center py-12">
        <div className="text-center py-8 text-3xl">
          <Title text1="Your" text2="Cart is Empty" />
        </div>
        <p className="text-gray-600 mb-4">
          Add some items to your cart before checking out.
        </p>
        <Link
          to="/collection"
          className="bg-black text-white px-6 py-3 rounded-md inline-block"
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  if (loading) {
    return <p className="text-center py-12">Processing your order...</p>;
  }

  return (
    <div className="max-w-4xl mx-auto py-8">
      <div className="text-center py-8 text-3xl">
        <Title text1="Checkout" text2="Details" />
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-8">
        {/* Order Summary */}
        <div className="bg-gray-50 p-6 rounded-lg">
          <h2 className="text-xl font-semibold mb-4">Order Summary</h2>
          <div className="space-y-4">
            {cartItems.map((item: CartItemReadDto) => (
              <div
                key={item.id}
                className="flex justify-between items-center border-b pb-2"
              >
                <div>
                  <p className="font-medium">{item.product}</p>
                  <p className="text-sm text-gray-600">
                    {item.size && `Size: ${item.size}`}
                    {item.size && item.color && " | "}
                    {item.color && `Color: ${item.color}`}
                  </p>
                  <p className="text-sm text-gray-600">Qty: {item.quantity}</p>
                </div>
                <p className="font-medium">${item.totalPrice.toFixed(2)}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-4 border-t">
            <div className="flex justify-between text-lg font-semibold">
              <span>Total</span>
              <span>${totalPrice.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Shipping Address Form */}
        <div>
          <h2 className="text-xl font-semibold mb-4">Shipping Address</h2>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <input
                  type="text"
                  placeholder="Unit Number"
                  className="w-full px-3 py-2 border border-gray-300 rounded"
                  {...register("unitNumber", {
                    required: "Unit number is required",
                  })}
                />
                {errors.unitNumber && (
                  <span className="text-red-500 text-sm">
                    {errors.unitNumber.message}
                  </span>
                )}
              </div>
              <div>
                <input
                  type="text"
                  placeholder="Street Number"
                  className="w-full px-3 py-2 border border-gray-300 rounded"
                  {...register("streetNumber", {
                    required: "Street number is required",
                  })}
                />
                {errors.streetNumber && (
                  <span className="text-red-500 text-sm">
                    {errors.streetNumber.message}
                  </span>
                )}
              </div>
            </div>

            <div>
              <input
                type="text"
                placeholder="Address Line 1"
                className="w-full px-3 py-2 border border-gray-300 rounded"
                {...register("addressLine1", {
                  required: "Address is required",
                })}
              />
              {errors.addressLine1 && (
                <span className="text-red-500 text-sm">
                  {errors.addressLine1.message}
                </span>
              )}
            </div>

            <div>
              <input
                type="text"
                placeholder="Address Line 2 (Optional)"
                className="w-full px-3 py-2 border border-gray-300 rounded"
                {...register("addressLine2")}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <input
                  type="text"
                  placeholder="City"
                  className="w-full px-3 py-2 border border-gray-300 rounded"
                  {...register("city", {
                    required: "City is required",
                  })}
                />
                {errors.city && (
                  <span className="text-red-500 text-sm">
                    {errors.city.message}
                  </span>
                )}
              </div>
              <div>
                <input
                  type="text"
                  placeholder="Postal Code"
                  className="w-full px-3 py-2 border border-gray-300 rounded"
                  {...register("postalCode", {
                    required: "Postal code is required",
                  })}
                />
                {errors.postalCode && (
                  <span className="text-red-500 text-sm">
                    {errors.postalCode.message}
                  </span>
                )}
              </div>
            </div>

            <div>
              <input
                type="text"
                placeholder="Country"
                className="w-full px-3 py-2 border border-gray-300 rounded"
                {...register("country", {
                  required: "Country is required",
                })}
              />
              {errors.country && (
                <span className="text-red-500 text-sm">
                  {errors.country.message}
                </span>
              )}
            </div>

            <div className="flex gap-4 pt-4">
              <Link
                to="/cart"
                className="flex-1 text-center px-6 py-3 border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Back to Cart
              </Link>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-black text-white px-6 py-3 rounded-md hover:bg-gray-800 disabled:bg-gray-400"
              >
                {loading ? "Processing..." : "Place Order"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
