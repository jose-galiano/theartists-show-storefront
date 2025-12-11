import { getStoreSettings } from "./db";

export interface ShopifyProduct {
  id: string;
  title: string;
  description: string;
  vendor: string;
  productType: string;
  handle: string;
  images: Array<{
    id: string;
    src: string;
    alt: string | null;
  }>;
  variants: Array<{
    id: string;
    title: string;
    price: string;
    compareAtPrice: string | null;
    availableForSale: boolean;
    sku: string | null;
  }>;
  tags: string[];
  status: string;
}

export interface ShopifyCollection {
  id: string;
  title: string;
  description: string;
  handle: string;
  image: {
    src: string;
    alt: string | null;
  } | null;
}

/**
 * Make a request to Shopify Admin API
 */
async function shopifyRequest<T>(
  endpoint: string,
  storeDomain: string,
  accessToken: string,
  apiVersion: string = "2024-10"
): Promise<T> {
  const url = `https://${storeDomain}/admin/api/${apiVersion}/${endpoint}`;
  
  const response = await fetch(url, {
    method: "GET",
    headers: {
      "X-Shopify-Access-Token": accessToken,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Shopify API error: ${response.status} - ${errorText}`);
  }

  return response.json();
}

/**
 * Get Shopify credentials from database
 */
async function getShopifyCredentials() {
  const settings = await getStoreSettings();
  
  if (!settings?.shopifyStoreDomain || !settings?.shopifyAccessToken) {
    throw new Error("Shopify credentials not configured. Please configure in admin settings.");
  }

  return {
    storeDomain: settings.shopifyStoreDomain,
    accessToken: settings.shopifyAccessToken,
    apiVersion: settings.shopifyApiVersion || "2024-10",
  };
}

/**
 * Fetch all products from Shopify
 */
export async function fetchProducts(limit = 50): Promise<ShopifyProduct[]> {
  const { storeDomain, accessToken, apiVersion } = await getShopifyCredentials();
  
  const response = await shopifyRequest<{ products: any[] }>(
    `products.json?limit=${limit}&status=active`,
    storeDomain,
    accessToken,
    apiVersion
  );

  return response.products.map(transformProduct);
}

/**
 * Fetch a single product by ID
 */
export async function fetchProductById(productId: string): Promise<ShopifyProduct> {
  const { storeDomain, accessToken, apiVersion } = await getShopifyCredentials();
  
  const response = await shopifyRequest<{ product: any }>(
    `products/${productId}.json`,
    storeDomain,
    accessToken,
    apiVersion
  );

  return transformProduct(response.product);
}

/**
 * Fetch products by collection ID
 */
export async function fetchProductsByCollection(collectionId: string, limit = 50): Promise<ShopifyProduct[]> {
  const { storeDomain, accessToken, apiVersion } = await getShopifyCredentials();
  
  const response = await shopifyRequest<{ products: any[] }>(
    `collections/${collectionId}/products.json?limit=${limit}`,
    storeDomain,
    accessToken,
    apiVersion
  );

  return response.products.map(transformProduct);
}

/**
 * Fetch all collections from Shopify
 */
export async function fetchCollections(limit = 50): Promise<ShopifyCollection[]> {
  const { storeDomain, accessToken, apiVersion } = await getShopifyCredentials();
  
  const response = await shopifyRequest<{ custom_collections: any[] }>(
    `custom_collections.json?limit=${limit}`,
    storeDomain,
    accessToken,
    apiVersion
  );

  return response.custom_collections.map(transformCollection);
}

/**
 * Search products by query
 */
export async function searchProducts(query: string, limit = 50): Promise<ShopifyProduct[]> {
  const { storeDomain, accessToken, apiVersion } = await getShopifyCredentials();
  
  const response = await shopifyRequest<{ products: any[] }>(
    `products.json?limit=${limit}&title=${encodeURIComponent(query)}`,
    storeDomain,
    accessToken,
    apiVersion
  );

  return response.products.map(transformProduct);
}

/**
 * Transform Shopify product to our format
 */
function transformProduct(product: any): ShopifyProduct {
  return {
    id: product.id.toString(),
    title: product.title,
    description: product.body_html || "",
    vendor: product.vendor || "",
    productType: product.product_type || "",
    handle: product.handle,
    images: (product.images || []).map((img: any) => ({
      id: img.id.toString(),
      src: img.src,
      alt: img.alt || null,
    })),
    variants: (product.variants || []).map((variant: any) => ({
      id: variant.id.toString(),
      title: variant.title,
      price: variant.price,
      compareAtPrice: variant.compare_at_price || null,
      availableForSale: variant.available || false,
      sku: variant.sku || null,
    })),
    tags: product.tags ? product.tags.split(", ") : [],
    status: product.status || "active",
  };
}

/**
 * Transform Shopify collection to our format
 */
function transformCollection(collection: any): ShopifyCollection {
  return {
    id: collection.id.toString(),
    title: collection.title,
    description: collection.body_html || "",
    handle: collection.handle,
    image: collection.image ? {
      src: collection.image.src,
      alt: collection.image.alt || null,
    } : null,
  };
}

/**
 * Test Shopify connection
 */
export async function testShopifyConnection(): Promise<boolean> {
  try {
    await fetchProducts(1);
    return true;
  } catch (error) {
    console.error("[Shopify] Connection test failed:", error);
    return false;
  }
}
