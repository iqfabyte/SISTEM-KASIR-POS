import { createClient, type Client } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import path from "path";
import * as schema from "./schema";

export const DB_PATH = path.join(process.cwd(), "pos.db");
export const DB_URL = "file:pos.db";

const globalForDb = globalThis as unknown as {
  libsql?: Client;
  pragmasInitialized?: boolean;
};

function createLibsqlClient() {
  return createClient({
    url: DB_URL,
  });
}

export const client = globalForDb.libsql ?? createLibsqlClient();

if (process.env.NODE_ENV !== "production") {
  globalForDb.libsql = client;
}

let pragmaPromise: Promise<void> | null = null;

export function ensurePragmas(): Promise<void> {
  if (globalForDb.pragmasInitialized) return Promise.resolve();
  if (!pragmaPromise) {
    pragmaPromise = (async () => {
      try {
        await client.execute("PRAGMA journal_mode = WAL");
        await client.execute("PRAGMA foreign_keys = ON");
        await client.execute("PRAGMA busy_timeout = 5000");
        globalForDb.pragmasInitialized = true;
      } catch {
        pragmaPromise = null;
      }
    })();
  }
  return pragmaPromise;
}

// Jalankan PRAGMA awal di background saat koneksi pertama dibuat
void ensurePragmas();

export const db = drizzle(client, { schema });
