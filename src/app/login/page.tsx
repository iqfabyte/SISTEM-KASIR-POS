import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getStoreSettings } from "@/lib/data";
import { LoginClient } from "@/components/login-client";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect(user.role === "admin" ? "/" : "/pos");
  }

  let storeName = "Toko KasirKu";
  try {
    const store = await getStoreSettings();
    storeName = store.storeName;
  } catch {
    // fallback if DB not ready
  }

  return <LoginClient storeName={storeName} />;
}
