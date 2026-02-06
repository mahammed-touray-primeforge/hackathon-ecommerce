import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router-dom";

import Title from "../components/Title";
import { AppDispatch, RootState } from "../redux/store";
import { clearCurrentOrder } from "../redux/slices/orderSlice";

const OrderConfirmation = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();

  const { currentOrder } = useSelector((state: RootState) => state.orderR);
  const orderId = location.state?.orderId || currentOrder?.id;

  // Clear order on unmount
  useEffect(() => {
    return () => {
      dispatch(clearCurrentOrder());
    };
  }, [dispatch]);

  // Redirect if no order data
  useEffect(() => {
    if (!orderId) {
      navigate("/");
    }
  }, [orderId, navigate]);

  if (!orderId) {
    return null;
  }

  return (
    <div className="max-w-2xl mx-auto py-16 text-center">
      <div className="mb-8">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg
            className="w-10 h-10 text-green-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 13l4 4L19 7"
            />
          </svg>
        </div>
        <Title text1="Order" text2="Confirmed!" />
      </div>

      <div className="bg-gray-50 p-6 rounded-lg mb-8">
        <p className="text-gray-600 mb-2">
          Your order has been placed successfully!
        </p>
        <p className="text-sm text-gray-500">Order ID:</p>
        <p className="font-mono text-sm bg-white px-3 py-2 rounded border inline-block mt-1">
          {orderId}
        </p>
      </div>

      <p className="text-gray-600 mb-8">
        Thank you for your purchase. You will receive an email confirmation
        shortly.
      </p>

      <div className="flex gap-4 justify-center">
        <Link
          to="/orders"
          className="px-6 py-3 border border-gray-300 rounded-md hover:bg-gray-50"
        >
          View Orders
        </Link>
        <Link
          to="/collection"
          className="bg-black text-white px-6 py-3 rounded-md hover:bg-gray-800"
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
};

export default OrderConfirmation;
