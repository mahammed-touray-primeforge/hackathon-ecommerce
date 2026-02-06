import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useParams, useNavigate } from "react-router-dom";

import Title from "../components/Title";
import { AppDispatch, RootState } from "../redux/store";
import {
  fetchOrderByIdThunk,
  cancelOrderThunk,
} from "../redux/thunks/orderThunks";
import { clearCurrentOrder, clearOrderError } from "../redux/slices/orderSlice";
import { IOrderStatus, OrderStatus } from "../types/Order";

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

const OrderDetails = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelSuccess, setCancelSuccess] = useState(false);

  const { currentOrder, loading, error } = useSelector(
    (state: RootState) => state.orderR,
  );
  const { authenticated } = useSelector((state: RootState) => state.authR);

  useEffect(() => {
    if (!authenticated) {
      navigate("/login");
      return;
    }

    if (orderId) {
      dispatch(fetchOrderByIdThunk(orderId));
    }

    return () => {
      dispatch(clearCurrentOrder());
      dispatch(clearOrderError());
      setCancelSuccess(false);
    };
  }, [authenticated, orderId, dispatch, navigate]);

  const canCancelOrder = () => {
    if (!currentOrder) return false;
    const status = currentOrder.orderStatus as unknown as IOrderStatus;
    return status === "Pending" || status === "Processing";
  };

  const handleCancelOrder = async () => {
    if (!orderId) return;

    try {
      await dispatch(cancelOrderThunk(orderId)).unwrap();
      setCancelSuccess(true);
      setShowCancelModal(false);
      // Refresh order data
      setTimeout(() => {
        dispatch(fetchOrderByIdThunk(orderId));
      }, 1000);
    } catch (error) {
      // Error is handled by Redux slice
      setShowCancelModal(false);
    }
  };

  if (loading) {
    return <p className="text-center py-12">Loading order details...</p>;
  }

  if (error && !currentOrder) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500 mb-4">{error}</p>
        <Link to="/orders" className="bg-black text-white px-4 py-2 rounded-md">
          Back to Orders
        </Link>
      </div>
    );
  }

  if (!currentOrder) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600 mb-4">Order not found.</p>
        <Link to="/orders" className="bg-black text-white px-4 py-2 rounded-md">
          Back to Orders
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      <div className="text-center py-8 text-3xl">
        <Title text1="Order" text2="Details" />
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

      {/* Order Header */}
      <div className="bg-gray-50 rounded-lg p-6 mb-6">
        <div className="flex justify-between items-start flex-wrap gap-4">
          <div>
            <p className="text-sm text-gray-500">Order ID</p>
            <p className="font-mono text-sm">{currentOrder.id}</p>
          </div>
          <span
            className={`px-4 py-2 rounded-full text-sm font-medium ${getStatusColor(
              currentOrder.orderStatus,
            )}`}
          >
            {getStatusLabel(currentOrder.orderStatus)}
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mt-6">
          <div>
            <p className="text-sm text-gray-500">Order Date</p>
            <p className="font-medium">
              {new Date(currentOrder.orderDate).toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Order Time</p>
            <p className="font-medium">
              {new Date(currentOrder.orderDate).toLocaleTimeString("en-US", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Total Amount</p>
            <p className="text-xl font-semibold text-green-600">
              ${currentOrder.totalPrice.toFixed(2)}
            </p>
          </div>
        </div>
      </div>

      {/* Order Timeline */}
      <div className="bg-white border rounded-lg p-6 mb-6">
        <h3 className="text-lg font-semibold mb-4">Order Status</h3>
        <div className="flex items-center justify-between">
          {[
            { status: OrderStatus.Pending, label: "Order Placed" },
            { status: OrderStatus.Processing, label: "Processing" },
            { status: OrderStatus.Completed, label: "Completed" },
          ].map((step, index) => {
            const isActive = currentOrder.orderStatus >= step.status;
            const isCanceled =
              currentOrder.orderStatus === OrderStatus.Canceled;

            return (
              <div key={step.status} className="flex items-center flex-1">
                <div className="flex flex-col items-center">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      isCanceled
                        ? "bg-red-100 text-red-600"
                        : isActive
                          ? "bg-green-500 text-white"
                          : "bg-gray-200 text-gray-400"
                    }`}
                  >
                    {isCanceled && step.status === currentOrder.orderStatus ? (
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    ) : isActive ? (
                      <svg
                        className="w-5 h-5"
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
                    ) : (
                      <span>{index + 1}</span>
                    )}
                  </div>
                  <p
                    className={`text-sm mt-2 ${
                      isActive ? "text-gray-900 font-medium" : "text-gray-400"
                    }`}
                  >
                    {isCanceled && step.status === OrderStatus.Pending
                      ? "Canceled"
                      : step.label}
                  </p>
                </div>
                {index < 2 && (
                  <div
                    className={`flex-1 h-1 mx-2 ${
                      currentOrder.orderStatus > step.status && !isCanceled
                        ? "bg-green-500"
                        : "bg-gray-200"
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Shipping Information */}
      <div className="bg-white border rounded-lg p-6 mb-6">
        <h3 className="text-lg font-semibold mb-4">Shipping Information</h3>
        <p className="text-sm text-gray-500">Shipping Address ID:</p>
        <p className="font-mono text-sm">{currentOrder.shippingAddressId}</p>
      </div>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-4">
        <Link
          to="/orders"
          className="flex-1 text-center px-6 py-3 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
        >
          Back to Orders
        </Link>

        {canCancelOrder() && (
          <button
            onClick={() => setShowCancelModal(true)}
            disabled={loading}
            className="flex-1 px-6 py-3 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? "Processing..." : "Cancel Order"}
          </button>
        )}

        <Link
          to="/collection"
          className="flex-1 text-center bg-black text-white px-6 py-3 rounded-md hover:bg-gray-800 transition-colors"
        >
          Continue Shopping
        </Link>
      </div>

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
                onClick={() => setShowCancelModal(false)}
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

export default OrderDetails;
