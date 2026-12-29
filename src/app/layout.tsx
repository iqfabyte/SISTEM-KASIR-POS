import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { Sidebar } from "@/components/sidebar";
import { getCurrentUser } from "@/lib/auth";
import { getStoreSettings } from "@/lib/data";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Sistem Kasir (POS) & Manajemen Keuangan",
  description:
    "Aplikasi Point of Sale (POS) dan manajemen keuangan toko berbasis lokal (SQLite).",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let storeName = "Toko KasirKu";
  let currentUser = null;
  try {
    const [store, user] = await Promise.all([
      getStoreSettings(),
      getCurrentUser(),
    ]);
    storeName = store.storeName;
    currentUser = user;
  } catch {
    // Database might not be initialized on first static check
  }

  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
        <Sidebar storeName={storeName} user={currentUser} />
        <main className="flex-1 min-w-0 flex flex-col">{children}</main>
        <Toaster
          position="top-right"
          richColors
          closeButton
          toastOptions={{
            className: "print:hidden",
          }}
        />
      </body>
    </html>
  );
}
