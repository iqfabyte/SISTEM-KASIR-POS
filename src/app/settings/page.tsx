import { requireAdmin } from "@/lib/auth";
import { getStoreSettings } from "@/lib/data";
import { SettingsClient } from "@/components/settings-client";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  await requireAdmin();
  const store = await getStoreSettings();

  return (
    <SettingsClient
      initialSettings={{
        storeName: store.storeName,
        address: store.address,
        phone: store.phone,
        receiptFooter: store.receiptFooter,
      }}
    />
  );
}
