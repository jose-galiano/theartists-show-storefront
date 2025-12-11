import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function createTestContext(): TrpcContext {
  return {
    user: undefined,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("cart router", () => {
  const testSessionId = "test-session-123";

  it("allows adding items to cart", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.cart.add({
      sessionId: testSessionId,
      productId: "test-product-1",
      variantId: "test-variant-1",
      quantity: 2,
      productData: JSON.stringify({
        title: "Test Product",
        price: "29.99",
      }),
    });

    expect(result.success).toBe(true);
  });

  it("retrieves cart items by session", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    // Add an item first
    await caller.cart.add({
      sessionId: testSessionId,
      productId: "test-product-2",
      variantId: "test-variant-2",
      quantity: 1,
      productData: JSON.stringify({
        title: "Another Product",
        price: "49.99",
      }),
    });

    // Retrieve cart
    const cartItems = await caller.cart.get({
      sessionId: testSessionId,
    });

    expect(Array.isArray(cartItems)).toBe(true);
    expect(cartItems.length).toBeGreaterThan(0);
  });

  it("allows updating cart item quantity", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    // Add an item
    await caller.cart.add({
      sessionId: testSessionId,
      productId: "test-product-3",
      variantId: "test-variant-3",
      quantity: 1,
      productData: JSON.stringify({
        title: "Update Test Product",
        price: "19.99",
      }),
    });

    // Get the cart to find the item ID
    const cartItems = await caller.cart.get({
      sessionId: testSessionId,
    });

    const item = cartItems.find((i) => i.variantId === "test-variant-3");
    expect(item).toBeDefined();

    if (item) {
      // Update quantity
      const result = await caller.cart.updateQuantity({
        id: item.id,
        quantity: 5,
      });

      expect(result.success).toBe(true);
    }
  });

  it("allows removing items from cart", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    // Add an item
    await caller.cart.add({
      sessionId: testSessionId,
      productId: "test-product-4",
      variantId: "test-variant-4",
      quantity: 1,
      productData: JSON.stringify({
        title: "Remove Test Product",
        price: "9.99",
      }),
    });

    // Get the cart to find the item ID
    const cartItems = await caller.cart.get({
      sessionId: testSessionId,
    });

    const item = cartItems.find((i) => i.variantId === "test-variant-4");
    expect(item).toBeDefined();

    if (item) {
      // Remove the item
      const result = await caller.cart.remove({
        id: item.id,
      });

      expect(result.success).toBe(true);
    }
  });

  it("allows clearing entire cart", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const clearSessionId = "clear-test-session";

    // Add multiple items
    await caller.cart.add({
      sessionId: clearSessionId,
      productId: "clear-product-1",
      variantId: "clear-variant-1",
      quantity: 1,
      productData: JSON.stringify({ title: "Clear Test 1", price: "10.00" }),
    });

    await caller.cart.add({
      sessionId: clearSessionId,
      productId: "clear-product-2",
      variantId: "clear-variant-2",
      quantity: 1,
      productData: JSON.stringify({ title: "Clear Test 2", price: "20.00" }),
    });

    // Clear the cart
    const result = await caller.cart.clear({
      sessionId: clearSessionId,
    });

    expect(result.success).toBe(true);

    // Verify cart is empty
    const cartItems = await caller.cart.get({
      sessionId: clearSessionId,
    });

    expect(cartItems.length).toBe(0);
  });
});
