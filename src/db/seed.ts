import { client, db, ensurePragmas } from "./index";
import {
  settings,
  categories,
  products,
  transactions,
  transactionItems,
  cashFlows,
  users,
} from "./schema";
import { hashPassword } from "../lib/password";
import { count, eq } from "drizzle-orm";

function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function makeInvoice(date: Date, seq: number): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `INV-${y}${m}${d}-${String(seq).padStart(4, "0")}`;
}

async function seed() {
  await ensurePragmas();
  console.log("Menjalankan seeding database...");

  // 1. Settings default
  const existingSettings = await db
    .select({ value: count() })
    .from(settings)
    .get();
  if (!existingSettings || existingSettings.value === 0) {
    await db
      .insert(settings)
      .values({
        storeName: "Toko Berkah Mandiri",
        address: "Jl. Merdeka No. 45, Jakarta Pusat",
        phone: "0812-3456-7890",
        receiptFooter:
          "Terima kasih telah berbelanja! Barang yang sudah dibeli tidak dapat ditukar atau dikembalikan.",
      })
      .run();
    console.log("- Pengaturan toko default ditambahkan.");
  }

  // 1b. Akun default admin & kasir (idempotent)
  const defaultUsers: Array<{
    name: string;
    username: string;
    password: string;
    role: "admin" | "kasir";
  }> = [
    {
      name: "Administrator",
      username: "admin",
      password: "admin123",
      role: "admin",
    },
    {
      name: "Kasir 1",
      username: "kasir1",
      password: "kasir123",
      role: "kasir",
    },
    {
      name: "Kasir 2",
      username: "kasir2",
      password: "kasir123",
      role: "kasir",
    },
  ];

  const existingAdmin = await db
    .select({ value: count() })
    .from(users)
    .where(eq(users.role, "admin"))
    .get();

  let seededUserCount = 0;
  for (const u of defaultUsers) {
    // Pastikan admin selalu tersedia jika belum ada admin; kasir default hanya jika belum ada user tersebut
    if (u.role === "admin" && existingAdmin && existingAdmin.value > 0) {
      continue;
    }
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.username, u.username))
      .get();
    if (!existing) {
      const now = new Date();
      await db
        .insert(users)
        .values({
          name: u.name,
          username: u.username,
          passwordHash: hashPassword(u.password),
          role: u.role,
          isActive: true,
          createdAt: now,
          updatedAt: now,
        })
        .run();
      seededUserCount++;
    }
  }
  console.log(
    seededUserCount > 0
      ? `- ${seededUserCount} akun default ditambahkan (admin/admin123, kasir1/kasir123, kasir2/kasir123).`
      : "- Akun default sudah tersedia."
  );

  // 2. 4 Kategori
  const categoryNames = [
    "Minuman",
    "Makanan Ringan",
    "Sembako",
    "Kebutuhan Harian",
  ];
  const categoryMap = new Map<string, number>();

  for (const name of categoryNames) {
    await db.insert(categories).values({ name }).onConflictDoNothing().run();
    const row = await db
      .select()
      .from(categories)
      .where(eq(categories.name, name))
      .get();
    if (row) categoryMap.set(name, row.id);
  }
  console.log(`- ${categoryMap.size} kategori siap.`);

  // 3. 10 Produk contoh
  const sampleProducts = [
    {
      sku: "8991001001",
      name: "Aqua Botol 600ml",
      category: "Minuman",
      costPrice: 2500,
      sellingPrice: 4000,
      stock: 48,
    },
    {
      sku: "8991001002",
      name: "Teh Botol Sosro 450ml",
      category: "Minuman",
      costPrice: 4000,
      sellingPrice: 6000,
      stock: 24,
    },
    {
      sku: "8991001003",
      name: "Kopi Susu Kaleng 240ml",
      category: "Minuman",
      costPrice: 6000,
      sellingPrice: 9000,
      stock: 4, // stok menipis
    },
    {
      sku: "8992002001",
      name: "Chitato Sapi Panggang 68g",
      category: "Makanan Ringan",
      costPrice: 8500,
      sellingPrice: 12000,
      stock: 18,
    },
    {
      sku: "8992002002",
      name: "Oreo Vanilla 133g",
      category: "Makanan Ringan",
      costPrice: 7000,
      sellingPrice: 10000,
      stock: 15,
    },
    {
      sku: "8992002003",
      name: "Kacang Garuda 180g",
      category: "Makanan Ringan",
      costPrice: 11000,
      sellingPrice: 15000,
      stock: 3, // stok menipis
    },
    {
      sku: "8993003001",
      name: "Beras Ramos 5kg",
      category: "Sembako",
      costPrice: 65000,
      sellingPrice: 75000,
      stock: 12,
    },
    {
      sku: "8993003002",
      name: "Minyak Goreng 1L",
      category: "Sembako",
      costPrice: 14500,
      sellingPrice: 18000,
      stock: 20,
    },
    {
      sku: "8994004001",
      name: "Sabun Mandi Cair 250ml",
      category: "Kebutuhan Harian",
      costPrice: 16000,
      sellingPrice: 22000,
      stock: 5, // stok menipis
    },
    {
      sku: "8994004002",
      name: "Pasta Gigi 190g",
      category: "Kebutuhan Harian",
      costPrice: 12000,
      sellingPrice: 16500,
      stock: 14,
    },
  ];

  for (const p of sampleProducts) {
    const extBySku: Record<string, string> = {
      "8991001001": ".svg",
      "8991001002": ".jpg",
      "8991001003": ".jpg",
      "8992002001": ".jpg",
      "8992002002": ".svg",
      "8992002003": ".svg",
      "8993003001": ".jpg",
      "8993003002": ".svg",
      "8994004001": ".jpg",
      "8994004002": ".jpg",
    };
    const imgFile = `${p.sku}${extBySku[p.sku] ?? ".jpg"}`;
    await db
      .insert(products)
      .values({
        sku: p.sku,
        name: p.name,
        categoryId: categoryMap.get(p.category) ?? null,
        costPrice: p.costPrice,
        sellingPrice: p.sellingPrice,
        stock: p.stock,
        imageUrl: `/api/uploads/products/${imgFile}`,
      })
      .onConflictDoNothing()
      .run();
  }
  console.log("- 10 produk contoh siap.");

  // 4. Transaksi contoh 7 hari terakhir (hanya jika belum ada transaksi)
  const existingTx = await db
    .select({ value: count() })
    .from(transactions)
    .get();
  if (!existingTx || existingTx.value === 0) {
    const allProducts = await db.select().from(products).all();
    const bySku = new Map(allProducts.map((p) => [p.sku, p]));

    const now = new Date();
    const daysPlan: Array<{
      daysAgo: number;
      method: "Tunai" | "QRIS" | "Transfer";
      discount: number;
      note: string;
      lines: Array<{ sku: string; qty: number }>;
    }> = [
      {
        daysAgo: 6,
        method: "Tunai",
        discount: 0,
        note: "",
        lines: [
          { sku: "8993003001", qty: 1 },
          { sku: "8993003002", qty: 2 },
        ],
      },
      {
        daysAgo: 5,
        method: "QRIS",
        discount: 2000,
        note: "",
        lines: [
          { sku: "8991001001", qty: 6 },
          { sku: "8992002001", qty: 3 },
          { sku: "8992002002", qty: 2 },
        ],
      },
      {
        daysAgo: 4,
        method: "Tunai",
        discount: 0,
        note: "",
        lines: [
          { sku: "8994004001", qty: 2 },
          { sku: "8994004002", qty: 2 },
          { sku: "8991001002", qty: 4 },
        ],
      },
      {
        daysAgo: 3,
        method: "Transfer",
        discount: 5000,
        note: "Pesanan kantor sebelah",
        lines: [
          { sku: "8993003001", qty: 2 },
          { sku: "8991001003", qty: 5 },
          { sku: "8992002003", qty: 2 },
        ],
      },
      {
        daysAgo: 2,
        method: "QRIS",
        discount: 0,
        note: "",
        lines: [
          { sku: "8993003002", qty: 4 },
          { sku: "8992002001", qty: 4 },
          { sku: "8991001001", qty: 5 },
        ],
      },
      {
        daysAgo: 1,
        method: "Tunai",
        discount: 0,
        note: "",
        lines: [
          { sku: "8993003001", qty: 1 },
          { sku: "8991001002", qty: 5 },
          { sku: "8992002002", qty: 3 },
          { sku: "8994004002", qty: 1 },
        ],
      },
      {
        daysAgo: 0,
        method: "Tunai",
        discount: 0,
        note: "Pelanggan langganan",
        lines: [
          { sku: "8991001001", qty: 3 },
          { sku: "8992002001", qty: 2 },
          { sku: "8993003002", qty: 1 },
        ],
      },
      {
        daysAgo: 0,
        method: "QRIS",
        discount: 2000,
        note: "",
        lines: [
          { sku: "8993003001", qty: 1 },
          { sku: "8994004001", qty: 1 },
          { sku: "8991001003", qty: 2 },
        ],
      },
    ];

    const seqByDay = new Map<string, number>();
    for (const plan of daysPlan) {
      const txDate = new Date(now);
      txDate.setDate(now.getDate() - plan.daysAgo);
      txDate.setHours(plan.daysAgo === 0 ? 10 : 14, seqByDay.get(formatLocalDate(txDate)) ? 40 : 15, 0, 0);

      const dateKey = formatLocalDate(txDate);
      const nextSeq = (seqByDay.get(dateKey) ?? 0) + 1;
      seqByDay.set(dateKey, nextSeq);

      let subtotal = 0;
      let totalCost = 0;
      const itemsToInsert: Array<{
        productId: number;
        productName: string;
        quantity: number;
        costPrice: number;
        sellingPrice: number;
        subtotal: number;
      }> = [];

      for (const line of plan.lines) {
        const prod = bySku.get(line.sku);
        if (!prod) continue;
        const lineSub = prod.sellingPrice * line.qty;
        subtotal += lineSub;
        totalCost += prod.costPrice * line.qty;
        itemsToInsert.push({
          productId: prod.id,
          productName: prod.name,
          quantity: line.qty,
          costPrice: prod.costPrice,
          sellingPrice: prod.sellingPrice,
          subtotal: lineSub,
        });
      }

      const total = Math.max(0, subtotal - plan.discount);
      const paidAmount =
        plan.method === "Tunai" ? Math.ceil(total / 50000) * 50000 : total;
      const changeAmount = paidAmount - total;

      const inserted = await db
        .insert(transactions)
        .values({
          invoiceNumber: makeInvoice(txDate, nextSeq),
          subtotal,
          discount: plan.discount,
          total,
          totalCost,
          paymentMethod: plan.method,
          paidAmount,
          changeAmount,
          status: "completed",
          note: plan.note,
          createdAt: txDate,
        })
        .returning({ id: transactions.id })
        .get();

      for (const item of itemsToInsert) {
        await db
          .insert(transactionItems)
          .values({
            transactionId: inserted.id,
            ...item,
          })
          .run();
      }
    }
    console.log("- 8 transaksi contoh 7 hari terakhir ditambahkan.");
  }

  // 5. Arus kas contoh
  const existingCf = await db
    .select({ value: count() })
    .from(cashFlows)
    .get();
  if (!existingCf || existingCf.value === 0) {
    const today = formatLocalDate(new Date());
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
    const d3 = formatLocalDate(threeDaysAgo);

    await db
      .insert(cashFlows)
      .values([
        {
          type: "out",
          category: "Listrik & Air",
          amount: 150000,
          description: "Token listrik toko",
          date: d3,
        },
        {
          type: "out",
          category: "Belanja Bahan",
          amount: 45000,
          description: "Kantong plastik & kertas struk thermal",
          date: today,
        },
        {
          type: "in",
          category: "Pemasukan Lain",
          amount: 50000,
          description: "Komisi titik paket kurir",
          date: today,
        },
      ])
      .run();
    console.log("- 3 arus kas contoh ditambahkan.");
  }

  console.log("Seeding selesai!");
}

seed()
  .catch((err) => {
    console.error("Gagal menjalankan seed:", err);
    process.exitCode = 1;
  })
  .finally(() => {
    client.close();
  });
