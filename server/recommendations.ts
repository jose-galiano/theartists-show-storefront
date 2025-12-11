import { invokeLLM } from "./_core/llm";
import { getBrowsingHistoryBySession, getBrowsingHistoryByUser } from "./db";
import { fetchProducts } from "./shopify";

export interface RecommendationContext {
  sessionId?: string;
  userId?: number;
  currentProductId?: string;
  cartItems?: Array<{ productId: string; productTitle: string }>;
}

/**
 * Generate personalized product recommendations using LLM
 */
export async function generateRecommendations(
  context: RecommendationContext,
  limit = 6
): Promise<string[]> {
  try {
    // Fetch browsing history
    const history = context.userId
      ? await getBrowsingHistoryByUser(context.userId, 20)
      : context.sessionId
      ? await getBrowsingHistoryBySession(context.sessionId, 20)
      : [];

    // Fetch all available products
    const allProducts = await fetchProducts(100);

    if (allProducts.length === 0) {
      return [];
    }

    // Build context for LLM
    const viewedProducts = history
      .map((h) => `- ${h.productTitle} (${h.productType || "General"})`)
      .join("\n");

    const cartContext = context.cartItems
      ?.map((item) => `- ${item.productTitle}`)
      .join("\n");

    const availableProducts = allProducts
      .map((p) => `${p.id}: ${p.title} - ${p.productType || "General"} - ${p.vendor || "Unknown"}`)
      .join("\n");

    const prompt = `You are a product recommendation expert for an e-commerce store. Based on the user's browsing history and shopping behavior, recommend ${limit} products that they are most likely to be interested in.

${viewedProducts ? `Recently Viewed Products:\n${viewedProducts}\n` : ""}
${cartContext ? `\nProducts in Cart:\n${cartContext}\n` : ""}
${context.currentProductId ? `\nCurrently Viewing Product ID: ${context.currentProductId}\n` : ""}

Available Products (format: ID: Title - Type - Vendor):
${availableProducts}

Instructions:
1. Analyze the user's interests based on their browsing history and cart items
2. Recommend products that complement their interests or cart contents
3. Consider product types, vendors, and themes
4. Prioritize diversity while maintaining relevance
5. If no browsing history exists, recommend popular or featured products

Return ONLY a JSON array of ${limit} product IDs (as strings), ordered by relevance.
Example format: ["12345", "67890", "11111", "22222", "33333", "44444"]`;

    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content: "You are a helpful product recommendation assistant. Always respond with valid JSON arrays of product IDs.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "product_recommendations",
          strict: true,
          schema: {
            type: "object",
            properties: {
              productIds: {
                type: "array",
                items: { type: "string" },
                description: "Array of recommended product IDs",
              },
            },
            required: ["productIds"],
            additionalProperties: false,
          },
        },
      },
    });

    const content = response.choices[0]?.message?.content;
    if (!content || typeof content !== "string") {
      return fallbackRecommendations(allProducts, limit);
    }

    const parsed = JSON.parse(content);
    const recommendedIds = parsed.productIds || [];

    // Validate that recommended IDs exist in available products
    const validIds = recommendedIds.filter((id: string) =>
      allProducts.some((p) => p.id === id)
    );

    // If we don't have enough valid recommendations, add fallback products
    if (validIds.length < limit) {
      const fallbackIds = fallbackRecommendations(allProducts, limit - validIds.length);
      return [...validIds, ...fallbackIds].slice(0, limit);
    }

    return validIds.slice(0, limit);
  } catch (error) {
    console.error("[Recommendations] Error generating recommendations:", error);
    // Fallback to simple recommendation logic
    const allProducts = await fetchProducts(100);
    return fallbackRecommendations(allProducts, limit);
  }
}

/**
 * Fallback recommendation logic when LLM fails
 */
function fallbackRecommendations(
  products: Array<{ id: string }>,
  limit: number
): string[] {
  // Return first N products as fallback
  return products.slice(0, limit).map((p) => p.id);
}
