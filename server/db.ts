import { eq, desc, and } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { 
  InsertUser, 
  users, 
  storeSettings, 
  InsertStoreSettings,
  browsingHistory,
  InsertBrowsingHistory,
  cartItems,
  InsertCartItem
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Store Settings helpers
export async function getStoreSettings() {
  const db = await getDb();
  if (!db) return null;

  const result = await db.select().from(storeSettings).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function upsertStoreSettings(settings: Partial<InsertStoreSettings>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const existing = await getStoreSettings();
  
  if (existing) {
    await db.update(storeSettings)
      .set(settings)
      .where(eq(storeSettings.id, existing.id));
    return { ...existing, ...settings };
  } else {
    await db.insert(storeSettings).values(settings as InsertStoreSettings);
    return settings;
  }
}

// Browsing History helpers
export async function addBrowsingHistory(history: InsertBrowsingHistory) {
  const db = await getDb();
  if (!db) return;

  await db.insert(browsingHistory).values(history);
}

export async function getBrowsingHistoryBySession(sessionId: string, limit = 20) {
  const db = await getDb();
  if (!db) return [];

  return db.select()
    .from(browsingHistory)
    .where(eq(browsingHistory.sessionId, sessionId))
    .orderBy(desc(browsingHistory.viewedAt))
    .limit(limit);
}

export async function getBrowsingHistoryByUser(userId: number, limit = 20) {
  const db = await getDb();
  if (!db) return [];

  return db.select()
    .from(browsingHistory)
    .where(eq(browsingHistory.userId, userId))
    .orderBy(desc(browsingHistory.viewedAt))
    .limit(limit);
}

// Cart helpers
export async function getCartItems(sessionId: string, userId?: number) {
  const db = await getDb();
  if (!db) return [];

  const condition = userId 
    ? eq(cartItems.userId, userId)
    : eq(cartItems.sessionId, sessionId);

  return db.select().from(cartItems).where(condition);
}

export async function addCartItem(item: InsertCartItem) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(cartItems).values(item);
}

export async function updateCartItemQuantity(id: number, quantity: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(cartItems)
    .set({ quantity })
    .where(eq(cartItems.id, id));
}

export async function removeCartItem(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(cartItems).where(eq(cartItems.id, id));
}

export async function clearCart(sessionId: string, userId?: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const condition = userId 
    ? eq(cartItems.userId, userId)
    : eq(cartItems.sessionId, sessionId);

  await db.delete(cartItems).where(condition);
}
