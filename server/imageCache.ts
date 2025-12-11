import { storagePut, storageGet } from "./storage";
import crypto from "crypto";

/**
 * Cache an image from a URL to S3 storage
 * Returns the cached S3 URL
 */
export async function cacheImageFromUrl(imageUrl: string): Promise<string> {
  try {
    // Generate a unique key based on the image URL
    const hash = crypto.createHash("md5").update(imageUrl).digest("hex");
    const extension = imageUrl.split(".").pop()?.split("?")[0] || "jpg";
    const cacheKey = `product-images/${hash}.${extension}`;

    // Check if already cached
    try {
      const cached = await storageGet(cacheKey);
      if (cached?.url) {
        return cached.url;
      }
    } catch (error) {
      // Not cached yet, continue to download
    }

    // Download the image
    const response = await fetch(imageUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.statusText}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const contentType = response.headers.get("content-type") || "image/jpeg";

    // Upload to S3
    const result = await storagePut(cacheKey, buffer, contentType);
    
    return result.url;
  } catch (error) {
    console.error("[ImageCache] Failed to cache image:", error);
    // Return original URL as fallback
    return imageUrl;
  }
}

/**
 * Cache multiple images in parallel
 */
export async function cacheImages(imageUrls: string[]): Promise<string[]> {
  const promises = imageUrls.map(url => cacheImageFromUrl(url));
  return Promise.all(promises);
}

/**
 * Cache product images and return product with cached URLs
 */
export async function cacheProductImages<T extends { images: Array<{ src: string }> }>(
  product: T
): Promise<T> {
  const cachedImages = await Promise.all(
    product.images.map(async (img) => ({
      ...img,
      src: await cacheImageFromUrl(img.src),
    }))
  );

  return {
    ...product,
    images: cachedImages,
  };
}
