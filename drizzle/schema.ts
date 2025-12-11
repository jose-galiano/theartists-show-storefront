import { int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Store settings table for admin configuration.
 * Stores Shopify credentials and general store settings.
 */
export const storeSettings = mysqlTable("storeSettings", {
  id: int("id").autoincrement().primaryKey(),
  storeTitle: varchar("storeTitle", { length: 255 }).notNull().default("The Artists Show"),
  shopifyStoreDomain: varchar("shopifyStoreDomain", { length: 255 }),
  shopifyAccessToken: text("shopifyAccessToken"),
  shopifyApiVersion: varchar("shopifyApiVersion", { length: 20 }).default("2024-10"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type StoreSettings = typeof storeSettings.$inferSelect;
export type InsertStoreSettings = typeof storeSettings.$inferInsert;

/**
 * User browsing history for personalized recommendations.
 * Tracks which products users view and interact with.
 */
export const browsingHistory = mysqlTable("browsingHistory", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").references(() => users.id, { onDelete: "cascade" }),
  sessionId: varchar("sessionId", { length: 64 }).notNull(), // For anonymous users
  productId: varchar("productId", { length: 255 }).notNull(), // Shopify product ID
  productTitle: varchar("productTitle", { length: 500 }),
  productType: varchar("productType", { length: 255 }),
  viewedAt: timestamp("viewedAt").defaultNow().notNull(),
});

export type BrowsingHistory = typeof browsingHistory.$inferSelect;
export type InsertBrowsingHistory = typeof browsingHistory.$inferInsert;

/**
 * Shopping cart items for persistent cart state.
 */
export const cartItems = mysqlTable("cartItems", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").references(() => users.id, { onDelete: "cascade" }),
  sessionId: varchar("sessionId", { length: 64 }).notNull(), // For anonymous users
  productId: varchar("productId", { length: 255 }).notNull(),
  variantId: varchar("variantId", { length: 255 }).notNull(),
  quantity: int("quantity").notNull().default(1),
  productData: text("productData"), // JSON string of product details
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type CartItem = typeof cartItems.$inferSelect;
export type InsertCartItem = typeof cartItems.$inferInsert;