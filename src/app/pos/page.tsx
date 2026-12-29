import { requireAuth } from "@/lib/auth";
import { getAllCategories, getAllProducts, getStoreSettings } from "@/lib/data";
import { PosClient } from "@/components/pos-client";

export const dynamic = "force-dynamic";

export default async function PosPage() {
  await requireAuth();
  const [products, categories, store] = await Promise.all([
    getAllProducts(),
    getAllCategories(),
    getStoreSettings(),
  ]);

  return (
    <PosClient
      products={products.map((p) => ({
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
      categories={categories}
      store={{
        storeName: store.storeName,
        address: store.address,
        phone: store.phone,
        receiptFooter: store.receiptFooter,
      }}
    />
  );
}
