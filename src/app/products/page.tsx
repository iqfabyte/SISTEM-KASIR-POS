import { requireAdmin } from "@/lib/auth";
import { getAllCategories, getAllProducts } from "@/lib/data";
import { ProductsClient } from "@/components/products-client";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  await requireAdmin();
  const [products, categories] = await Promise.all([
    getAllProducts(),
    getAllCategories(),
  ]);

  return (
    <ProductsClient
      initialProducts={products.map((p) => ({
        id: p.id,
        categoryId: p.categoryId,
        categoryName: p.categoryName,
        sku: p.sku,
        name: p.name,
        costPrice: p.costPrice,
        sellingPrice: p.sellingPrice,
        stock: p.stock,
        imageUrl: p.imageUrl,
      }))}
      initialCategories={categories}
    />
  );
}
