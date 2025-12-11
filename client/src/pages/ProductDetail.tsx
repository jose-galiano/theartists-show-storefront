import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { getSessionId } from "@/lib/session";
import { trpc } from "@/lib/trpc";
import { useCartStore } from "@/stores/cartStore";
import { ArrowLeft, Loader2, Minus, Plus, ShoppingCart } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Link, useParams } from "wouter";

export default function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const { addItem, toggleCart } = useCartStore();

  const { data: product, isLoading, error } = trpc.products.getById.useQuery(
    { id: id || "" },
    { enabled: !!id }
  );

  const trackBrowsing = trpc.browsing.track.useMutation();

  useEffect(() => {
    if (product) {
      // Set default variant
      if (product.variants.length > 0 && !selectedVariantId) {
        setSelectedVariantId(product.variants[0]!.id);
      }

      // Track browsing history
      trackBrowsing.mutate({
        sessionId: getSessionId(),
        productId: product.id,
        productTitle: product.title,
        productType: product.productType,
      });
    }
  }, [product]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <p className="text-lg text-muted-foreground mb-4">Product not found</p>
        <Link href="/">
          <Button>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Home
          </Button>
        </Link>
      </div>
    );
  }

  const selectedVariant = product.variants.find((v) => v.id === selectedVariantId);

  const handleAddToCart = () => {
    if (!selectedVariant) {
      toast.error("Please select a variant");
      return;
    }

    addItem({
      id: product.id,
      variantId: selectedVariant.id,
      title: product.title,
      price: selectedVariant.price,
      image: product.images[0]?.src,
      variantTitle: selectedVariant.title,
      quantity,
    });

    toast.success("Added to cart!");
    toggleCart();
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto py-8 px-4">
        <Link href="/">
          <Button variant="ghost" className="mb-6">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Products
          </Button>
        </Link>

        <div className="grid md:grid-cols-2 gap-8 lg:gap-12">
          {/* Product Images */}
          <div className="space-y-4">
            <div className="aspect-square rounded-lg overflow-hidden bg-muted">
              {product.images.length > 0 ? (
                <img
                  src={product.images[0]!.src}
                  alt={product.images[0]!.alt || product.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                  No image available
                </div>
              )}
            </div>

            {product.images.length > 1 && (
              <div className="grid grid-cols-4 gap-4">
                {product.images.slice(1, 5).map((image) => (
                  <div
                    key={image.id}
                    className="aspect-square rounded-md overflow-hidden bg-muted cursor-pointer hover:opacity-75 transition"
                  >
                    <img
                      src={image.src}
                      alt={image.alt || product.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            {product.vendor && (
              <p className="text-sm text-muted-foreground uppercase tracking-wide">
                {product.vendor}
              </p>
            )}

            <div>
              <h1 className="text-3xl font-bold mb-2">{product.title}</h1>
              {product.productType && (
                <p className="text-sm text-muted-foreground">{product.productType}</p>
              )}
            </div>

            <div className="text-3xl font-bold">
              ${selectedVariant?.price || product.variants[0]?.price}
            </div>

            {/* Variant Selection */}
            {product.variants.length > 1 && (
              <div className="space-y-3">
                <Label>Select Variant</Label>
                <RadioGroup value={selectedVariantId} onValueChange={setSelectedVariantId}>
                  {product.variants.map((variant) => (
                    <div key={variant.id} className="flex items-center space-x-2">
                      <RadioGroupItem value={variant.id} id={variant.id} />
                      <Label htmlFor={variant.id} className="cursor-pointer">
                        {variant.title} - ${variant.price}
                        {!variant.availableForSale && " (Out of Stock)"}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </div>
            )}

            {/* Quantity Selector */}
            <div className="space-y-3">
              <Label>Quantity</Label>
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="w-12 text-center font-medium">{quantity}</span>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setQuantity(quantity + 1)}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Add to Cart Button */}
            <Button
              size="lg"
              className="w-full"
              onClick={handleAddToCart}
              disabled={!selectedVariant?.availableForSale}
            >
              <ShoppingCart className="h-5 w-5 mr-2" />
              {selectedVariant?.availableForSale ? "Add to Cart" : "Out of Stock"}
            </Button>

            {/* Product Description */}
            {product.description && (
              <Card className="p-6">
                <h2 className="text-lg font-semibold mb-3">Product Description</h2>
                <div
                  className="prose prose-sm max-w-none"
                  dangerouslySetInnerHTML={{ __html: product.description }}
                />
              </Card>
            )}

            {/* Product Tags */}
            {product.tags.length > 0 && (
              <div>
                <h3 className="text-sm font-medium mb-2">Tags</h3>
                <div className="flex flex-wrap gap-2">
                  {product.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-3 py-1 bg-muted text-sm rounded-full"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
