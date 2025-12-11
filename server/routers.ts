import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // Admin settings router
  settings: router({
    get: publicProcedure.query(async () => {
      const { getStoreSettings } = await import("./db");
      return getStoreSettings();
    }),
    update: protectedProcedure
      .input(
        z.object({
          storeTitle: z.string().optional(),
          shopifyStoreDomain: z.string().optional(),
          shopifyAccessToken: z.string().optional(),
          shopifyApiVersion: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        // Only admin can update settings
        if (ctx.user.role !== "admin") {
          throw new Error("Unauthorized: Admin access required");
        }
        const { upsertStoreSettings } = await import("./db");
        return upsertStoreSettings(input);
      }),
    testConnection: protectedProcedure.mutation(async ({ ctx }) => {
      if (ctx.user.role !== "admin") {
        throw new Error("Unauthorized: Admin access required");
      }
      const { testShopifyConnection } = await import("./shopify");
      return { success: await testShopifyConnection() };
    }),
  }),

  // Products router
  products: router({
    list: publicProcedure
      .input(z.object({ limit: z.number().optional() }).optional())
      .query(async ({ input }) => {
        const { fetchProducts } = await import("./shopify");
        const { cacheProductImages } = await import("./imageCache");
        const products = await fetchProducts(input?.limit);
        // Cache images in parallel
        return Promise.all(products.map(cacheProductImages));
      }),
    getById: publicProcedure
      .input(z.object({ id: z.string() }))
      .query(async ({ input }) => {
        const { fetchProductById } = await import("./shopify");
        const { cacheProductImages } = await import("./imageCache");
        const product = await fetchProductById(input.id);
        return cacheProductImages(product);
      }),
    search: publicProcedure
      .input(z.object({ query: z.string(), limit: z.number().optional() }))
      .query(async ({ input }) => {
        const { searchProducts } = await import("./shopify");
        const { cacheProductImages } = await import("./imageCache");
        const products = await searchProducts(input.query, input.limit);
        return Promise.all(products.map(cacheProductImages));
      }),
    byCollection: publicProcedure
      .input(z.object({ collectionId: z.string(), limit: z.number().optional() }))
      .query(async ({ input }) => {
        const { fetchProductsByCollection } = await import("./shopify");
        const { cacheProductImages } = await import("./imageCache");
        const products = await fetchProductsByCollection(input.collectionId, input.limit);
        return Promise.all(products.map(cacheProductImages));
      }),
  }),

  // Collections router
  collections: router({
    list: publicProcedure
      .input(z.object({ limit: z.number().optional() }).optional())
      .query(async ({ input }) => {
        const { fetchCollections } = await import("./shopify");
        return fetchCollections(input?.limit);
      }),
  }),

  // Browsing history router
  browsing: router({
    track: publicProcedure
      .input(
        z.object({
          sessionId: z.string(),
          productId: z.string(),
          productTitle: z.string().optional(),
          productType: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const { addBrowsingHistory } = await import("./db");
        await addBrowsingHistory({
          userId: ctx.user?.id,
          sessionId: input.sessionId,
          productId: input.productId,
          productTitle: input.productTitle,
          productType: input.productType,
        });
        return { success: true };
      }),
    getHistory: publicProcedure
      .input(z.object({ sessionId: z.string() }))
      .query(async ({ input, ctx }) => {
        const { getBrowsingHistoryBySession, getBrowsingHistoryByUser } = await import("./db");
        if (ctx.user) {
          return getBrowsingHistoryByUser(ctx.user.id);
        }
        return getBrowsingHistoryBySession(input.sessionId);
      }),
  }),

  // Cart router
  cart: router({
    get: publicProcedure
      .input(z.object({ sessionId: z.string() }))
      .query(async ({ input, ctx }) => {
        const { getCartItems } = await import("./db");
        return getCartItems(input.sessionId, ctx.user?.id);
      }),
    add: publicProcedure
      .input(
        z.object({
          sessionId: z.string(),
          productId: z.string(),
          variantId: z.string(),
          quantity: z.number(),
          productData: z.string(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const { addCartItem } = await import("./db");
        await addCartItem({
          userId: ctx.user?.id,
          sessionId: input.sessionId,
          productId: input.productId,
          variantId: input.variantId,
          quantity: input.quantity,
          productData: input.productData,
        });
        return { success: true };
      }),
    updateQuantity: publicProcedure
      .input(z.object({ id: z.number(), quantity: z.number() }))
      .mutation(async ({ input }) => {
        const { updateCartItemQuantity } = await import("./db");
        await updateCartItemQuantity(input.id, input.quantity);
        return { success: true };
      }),
    remove: publicProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const { removeCartItem } = await import("./db");
        await removeCartItem(input.id);
        return { success: true };
      }),
    clear: publicProcedure
      .input(z.object({ sessionId: z.string() }))
      .mutation(async ({ input, ctx }) => {
        const { clearCart } = await import("./db");
        await clearCart(input.sessionId, ctx.user?.id);
        return { success: true };
      }),
  }),

  // Recommendations router
  recommendations: router({
    get: publicProcedure
      .input(
        z.object({
          sessionId: z.string(),
          currentProductId: z.string().optional(),
          limit: z.number().optional(),
        })
      )
      .query(async ({ input, ctx }) => {
        const { generateRecommendations } = await import("./recommendations");
        const { getCartItems } = await import("./db");
        
        // Get cart items for better recommendations
        const cartItems = await getCartItems(input.sessionId, ctx.user?.id);
        const cartContext = cartItems.map((item) => {
          const data = item.productData ? JSON.parse(item.productData) : {};
          return {
            productId: item.productId,
            productTitle: data.title || "Unknown",
          };
        });

        const recommendedIds = await generateRecommendations(
          {
            sessionId: input.sessionId,
            userId: ctx.user?.id,
            currentProductId: input.currentProductId,
            cartItems: cartContext,
          },
          input.limit || 6
        );

        // Fetch full product details for recommended IDs
        const { fetchProductById } = await import("./shopify");
        const { cacheProductImages } = await import("./imageCache");
        
        const products = await Promise.all(
          recommendedIds.map(async (id) => {
            try {
              const product = await fetchProductById(id);
              return cacheProductImages(product);
            } catch (error) {
              console.error(`Failed to fetch product ${id}:`, error);
              return null;
            }
          })
        );

        return products.filter((p) => p !== null);
      }),
  }),
});

export type AppRouter = typeof appRouter;
