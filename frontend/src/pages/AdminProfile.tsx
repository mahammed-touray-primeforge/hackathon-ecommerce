import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Title from "../components/Title";
import ProductForm from "../components/admin/ProductForm";
import ProductTable from "../components/admin/ProductTable";
import { AppDispatch, RootState } from "../redux/store";
import {
  fetchAllProductThunk,
  createProductThunk,
  updateProductThunk,
  deleteProductThunk,
} from "../redux/thunks/productThunks";
import { fetchAllCategoriesThunk } from "../redux/thunks/categoryThunks";
import {
  ProductCreateDto,
  ProductReadDto,
  ProductUpdateDto,
} from "../types/Product";

const AdminProfile = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { products, loading, error, totalPages } = useSelector(
    (state: RootState) => state.productR,
  );

  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductReadDto | null>(
    null,
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const perPage = 10;

  useEffect(() => {
    dispatch(fetchAllProductThunk({ page: currentPage, perPage }));
    dispatch(fetchAllCategoriesThunk());
  }, [dispatch, currentPage]);

  const handleAddNew = () => {
    setEditingProduct(null);
    setShowForm(true);
  };

  const handleEdit = (product: ProductReadDto) => {
    setEditingProduct(product);
    setShowForm(true);
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingProduct(null);
  };

  const showSuccess = (message: string) => {
    setSuccessMessage(message);
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  const handleSubmit = async (data: ProductCreateDto) => {
    try {
      if (editingProduct) {
        // Update existing product
        const updateData: ProductUpdateDto = {
          ...data,
          id: editingProduct.id,
          createdAt: editingProduct.createdAt as string,
        };
        await dispatch(
          updateProductThunk({
            productId: editingProduct.id,
            productData: updateData,
          }),
        ).unwrap();
        showSuccess("Product updated successfully!");
      } else {
        // Create new product
        await dispatch(createProductThunk(data)).unwrap();
        showSuccess("Product created successfully!");
      }
      setShowForm(false);
      setEditingProduct(null);
      // Refresh the product list
      dispatch(fetchAllProductThunk({ page: currentPage, perPage }));
    } catch (err) {
      console.error("Error saving product:", err);
    }
  };

  const handleDelete = async (productId: string) => {
    try {
      await dispatch(deleteProductThunk(productId)).unwrap();
      showSuccess("Product deleted successfully!");
      // Refresh the product list
      dispatch(fetchAllProductThunk({ page: currentPage, perPage }));
    } catch (err) {
      console.error("Error deleting product:", err);
    }
  };

  return (
    <div className="py-8">
      <div className="text-center text-3xl mb-8">
        <Title text1={"ADMIN"} text2={"DASHBOARD"} />
      </div>

      {/* Success Message */}
      {successMessage && (
        <div className="mb-4 p-4 bg-green-100 text-green-800 rounded-lg text-center">
          {successMessage}
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="mb-4 p-4 bg-red-100 text-red-800 rounded-lg text-center">
          Error: {error}
        </div>
      )}

      {/* Product Management Section */}
      <div className="mb-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-gray-800">
            Product Management
          </h2>
          {!showForm && (
            <button
              onClick={handleAddNew}
              className="bg-black text-white px-4 py-2 rounded-md hover:bg-gray-800 transition-colors"
            >
              + Add New Product
            </button>
          )}
        </div>

        {/* Product Form (Add/Edit) */}
        {showForm && (
          <div className="mb-6">
            <ProductForm
              onSubmit={handleSubmit}
              initialData={editingProduct}
              isEditing={!!editingProduct}
              onCancel={handleCancel}
            />
          </div>
        )}

        {/* Product Table */}
        <ProductTable
          products={products}
          onEdit={handleEdit}
          onDelete={handleDelete}
          loading={loading}
        />

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center gap-2 mt-6">
            <button
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="px-4 py-2 border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100"
            >
              Previous
            </button>
            <span className="px-4 py-2 text-gray-700">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() =>
                setCurrentPage((prev) => Math.min(prev + 1, totalPages))
              }
              disabled={currentPage === totalPages}
              className="px-4 py-2 border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminProfile;
