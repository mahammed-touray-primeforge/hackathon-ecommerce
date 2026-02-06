import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";

import Title from "../components/Title";
import { AppDispatch, RootState } from "../redux/store";
import {
  fetchUserOrdersThunk,
  cancelOrderThunk,
} from "../redux/thunks/orderThunks";
import { clearOrderError } from "../redux/slices/orderSlice";
import { OrderReadDto, OrderStatus } from "../types/Order";

const getStatusLabel = (status: OrderStatus): string => {
  switch (status) {
    case OrderStatus.Pending:
      return "Pending";
    case OrderStatus.Processing:
      return "Processing";
    case OrderStatus.Completed:
      return "Completed";
    case OrderStatus.Canceled:
      return "Canceled";
    default:
      return "Unknown";
  }
};

const getStatusColor = (status: OrderStatus): string => {
  switch (status) {
    case OrderStatus.Pending:
      return "bg-yellow-100 text-yellow-800";
    case OrderStatus.Processing:
      return "bg-blue-100 text-blue-800";
    case OrderStatus.Completed:
      return "bg-green-100 text-green-800";
    case OrderStatus.Canceled:
      return "bg-red-100 text-red-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
};

const Orders = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [cancelSuccess, setCancelSuccess] = useState(false);

  const { orders, loading, error } = useSelector(
    (state: RootState) => state.orderR,
  );
  const { authenticated, userId } = useSelector(
    (state: RootState) => state.authR,
  );

  useEffect(() => {
    if (!authenticated) {
      navigate("/login");
      return;
    }

    if (userId) {
      dispatch(fetchUserOrdersThunk(userId));
    }

    return () => {
      dispatch(clearOrderError());
      setCancelSuccess(false);
    };
  }, [authenticated, userId, dispatch, navigate]);

  const canCancelOrder = (status: OrderStatus) => {
    return status === OrderStatus.Pending || status === OrderStatus.Processing;
  };

  const handleCancelClick = (e: React.MouseEvent, orderId: string) => {
    e.stopPropagation(); // Prevent navigation to order details
    setSelectedOrderId(orderId);
    setShowCancelModal(true);
  };

  const handleCancelOrder = async () => {
    if (!selectedOrderId) return;

    try {
      await dispatch(cancelOrderThunk(selectedOrderId)).unwrap();
      setCancelSuccess(true);
      setShowCancelModal(false);
      // Refresh orders list
      if (userId) {
        setTimeout(() => {
          dispatch(fetchUserOrdersThunk(userId));
          setCancelSuccess(false);
        }, 2000);
      }
    } catch (error) {
      setShowCancelModal(false);
    }
    setSelectedOrderId(null);
  };

  const handleOrderClick = (orderId: string) => {
    navigate(`/orders/${orderId}`);
  };

  if (loading) {
    return <p className="text-center py-12">Loading orders...</p>;
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500 mb-4">{error}</p>
        <button
          onClick={() => userId && dispatch(fetchUserOrdersThunk(userId))}
          className="bg-black text-white px-4 py-2 rounded-md"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      <div className="text-center py-8 text-3xl">
        <Title text1="My" text2="Orders" />
      </div>

      {/* Success Message */}
      {cancelSuccess && (
        <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg mb-6">
          <div className="flex items-center">
            <svg
              className="w-5 h-5 mr-2"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                clipRule="evenodd"
              />
            </svg>
            <span className="font-medium">Order cancelled successfully!</span>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <svg
                className="w-5 h-5 mr-2"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                  clipRule="evenodd"
                />
              </svg>
              <span className="font-medium">{error}</span>
            </div>
            <button
              onClick={() => dispatch(clearOrderError())}
              className="text-red-600 hover:text-red-800"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
          </div>
        </div>
      )}

      {orders.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-600 mb-4">
            You haven't placed any orders yet.
          </p>
          <Link
            to="/collection"
            className="bg-black text-white px-6 py-3 rounded-md inline-block"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order: OrderReadDto) => (
            <div
              key={order.id}
              onClick={() => handleOrderClick(order.id)}
              className="border rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
            >
              <div className="flex justify-between items-start mb-2">
                <div>
                  <p className="text-sm text-gray-500">Order ID</p>
                  <p className="font-mono text-sm">{order.id.slice(0, 8)}...</p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(
                    order.orderStatus,
                  )}`}
                >
                  {getStatusLabel(order.orderStatus)}
                </span>
              </div>

              <div className="flex justify-between items-end mt-4">
                <div>
                  <p className="text-sm text-gray-500">Order Date</p>
                  <p className="text-sm">
                    {new Date(order.orderDate).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500">Total</p>
                  <p className="text-lg font-semibold">
                    ${order.totalPrice.toFixed(2)}
                  </p>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t flex justify-between items-center">
                <span className="text-sm text-gray-500 flex items-center">
                  View Details
                  <svg
                    className="w-4 h-4 ml-1"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </span>
                {canCancelOrder(order.orderStatus) && (
                  <button
                    onClick={(e) => handleCancelClick(e, order.id)}
                    className="px-3 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
                  >
                    Cancel Order
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex items-center mb-4">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mr-4">
                <svg
                  className="w-6 h-6 text-red-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-semibold">Cancel Order?</h3>
            </div>

            <p className="text-gray-600 mb-6">
              Are you sure you want to cancel this order? This action cannot be
              undone. The items will be returned to inventory.
            </p>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowCancelModal(false);
                  setSelectedOrderId(null);
                }}
                disabled={loading}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 transition-colors"
              >
                Keep Order
              </button>
              <button
                onClick={handleCancelOrder}
                disabled={loading}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:bg-red-400 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? "Cancelling..." : "Yes, Cancel Order"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Orders;
