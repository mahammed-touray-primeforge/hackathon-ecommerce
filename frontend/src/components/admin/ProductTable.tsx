import { ProductReadDto } from "../../types/Product";

interface ProductTableProps {
  products: ProductReadDto[];
  onEdit: (product: ProductReadDto) => void;
  onDelete: (productId: string) => void;
  loading: boolean;
}

const ProductTable = ({
  products,
  onEdit,
  onDelete,
  loading,
}: ProductTableProps) => {
  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (!products || products.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        No products found. Add your first product!
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full bg-white border border-gray-200 rounded-lg overflow-hidden">
        <thead className="bg-gray-100">
          <tr>
            <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
              Title
            </th>
            <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
              Brand
            </th>
            <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
              Price
            </th>
            <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
              Quantity
            </th>
            <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
              Created
            </th>
            <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {products.map((product) => (
            <tr key={product.id} className="hover:bg-gray-50">
              <td className="px-4 py-3">
                <div className="font-medium text-gray-900 truncate max-w-xs">
                  {product.productTitle}
                </div>
                <div className="text-sm text-gray-500 truncate max-w-xs">
                  {product.description.substring(0, 50)}
                  {product.description.length > 50 ? "..." : ""}
                </div>
              </td>
              <td className="px-4 py-3 text-sm text-gray-700">
                {product.brandName}
              </td>
              <td className="px-4 py-3 text-sm text-gray-700">
                ${product.price.toFixed(2)}
              </td>
              <td className="px-4 py-3 text-sm">
                <span
                  className={`px-2 py-1 rounded-full text-xs ${
                    product.quantity > 10
                      ? "bg-green-100 text-green-800"
                      : product.quantity > 0
                        ? "bg-yellow-100 text-yellow-800"
                        : "bg-red-100 text-red-800"
                  }`}
                >
                  {product.quantity} in stock
                </span>
              </td>
              <td className="px-4 py-3 text-sm text-gray-500">
                {new Date(product.createdAt).toLocaleDateString()}
              </td>
              <td className="px-4 py-3">
                <div className="flex justify-center gap-2">
                  <button
                    onClick={() => onEdit(product)}
                    className="bg-blue-500 text-white px-3 py-1 rounded-md text-sm hover:bg-blue-600 transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      if (
                        window.confirm(
                          `Are you sure you want to delete "${product.productTitle}"?`,
                        )
                      ) {
                        onDelete(product.id);
                      }
                    }}
                    className="bg-red-500 text-white px-3 py-1 rounded-md text-sm hover:bg-red-600 transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default ProductTable;
