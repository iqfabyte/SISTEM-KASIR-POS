"use client";

import React from "react";
import { formatDateTime, formatRupiah } from "@/lib/format";

export interface ReceiptStoreInfo {
  storeName: string;
  address: string;
  phone: string;
  receiptFooter: string;
}

export interface ReceiptItem {
  productName: string;
  quantity: number;
  sellingPrice: number;
  subtotal: number;
}

export interface ReceiptData {
  invoiceNumber: string;
  cashierName?: string;
  createdAt: Date | number | string;
  paymentMethod: string;
  subtotal: number;
  discount: number;
  total: number;
  paidAmount: number;
  changeAmount: number;
  status?: string;
  note?: string;
  items: ReceiptItem[];
}

interface ReceiptViewProps {
  store: ReceiptStoreInfo;
  receipt: ReceiptData;
  paperWidth?: "58mm" | "80mm";
}

/**
 * Komponen struk belanja yang dipakai baik untuk preview di modal
 * maupun saat mencetak menggunakan CSS @media print (58mm / 80mm thermal).
 */
export function ReceiptContent({
  store,
  receipt,
  paperWidth = "58mm",
}: ReceiptViewProps) {
  const widthClass = paperWidth === "80mm" ? "max-w-[302px]" : "max-w-[220px]";

  return (
    <div
      className={`mx-auto bg-white text-black font-mono text-[11px] leading-snug p-3 border border-dashed border-slate-300 rounded-md print:border-0 print:rounded-none print:p-0 print:m-0 ${widthClass}`}
    >
      {/* Header Toko */}
      <div className="text-center border-b border-dashed border-black pb-2 mb-2">
        <div className="font-bold text-[13px] uppercase tracking-wide">
          {store.storeName}
        </div>
        {store.address && <div className="mt-0.5 text-[10px]">{store.address}</div>}
        {store.phone && <div className="text-[10px]">Telp: {store.phone}</div>}
      </div>

      {/* Info Transaksi */}
      <div className="border-b border-dashed border-black pb-2 mb-2 text-[10px] space-y-0.5">
        <div className="flex justify-between gap-2">
          <span>No</span>
          <span className="font-semibold text-right">{receipt.invoiceNumber}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Waktu</span>
          <span className="text-right">{formatDateTime(receipt.createdAt)}</span>
        </div>
        {receipt.cashierName && (
          <div className="flex justify-between gap-2">
            <span>Kasir</span>
            <span className="text-right">{receipt.cashierName}</span>
          </div>
        )}
        <div className="flex justify-between gap-2">
          <span>Bayar</span>
          <span className="text-right">{receipt.paymentMethod}</span>
        </div>
        {receipt.status === "void" && (
          <div className="text-center font-bold border border-black py-0.5 mt-1">
            *** DIBATALKAN (VOID) ***
          </div>
        )}
      </div>

      {/* Daftar Item */}
      <div className="border-b border-dashed border-black pb-2 mb-2 space-y-1.5">
        {receipt.items.map((item, idx) => (
          <div key={`${item.productName}-${idx}`}>
            <div className="font-medium break-words">{item.productName}</div>
            <div className="flex justify-between text-[10px]">
              <span>
                {item.quantity} x {formatRupiah(item.sellingPrice)}
              </span>
              <span className="font-medium">{formatRupiah(item.subtotal)}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Ringkasan */}
      <div className="space-y-0.5 text-[10px] border-b border-dashed border-black pb-2 mb-2">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>{formatRupiah(receipt.subtotal)}</span>
        </div>
        {receipt.discount > 0 && (
          <div className="flex justify-between">
            <span>Diskon</span>
            <span>-{formatRupiah(receipt.discount)}</span>
          </div>
        )}
        <div className="flex justify-between font-bold text-[12px] pt-1 border-t border-dotted border-black">
          <span>TOTAL</span>
          <span>{formatRupiah(receipt.total)}</span>
        </div>
        <div className="flex justify-between pt-0.5">
          <span>Bayar ({receipt.paymentMethod})</span>
          <span>{formatRupiah(receipt.paidAmount)}</span>
        </div>
        <div className="flex justify-between font-semibold">
          <span>Kembalian</span>
          <span>{formatRupiah(receipt.changeAmount)}</span>
        </div>
      </div>

      {receipt.note && (
        <div className="border-b border-dashed border-black pb-2 mb-2 text-[10px] break-words">
          <span className="font-semibold">Catatan: </span>
          {receipt.note}
        </div>
      )}

      {/* Footer */}
      <div className="text-center text-[10px] pt-1 break-words">
        {store.receiptFooter || "Terima kasih atas kunjungan Anda!"}
      </div>
    </div>
  );
}
