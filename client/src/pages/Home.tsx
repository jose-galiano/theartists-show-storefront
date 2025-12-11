import { ProductCard } from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getSessionId } from "@/lib/session";
import { trpc } from "@/lib/trpc";
import { useCartStore } from "@/stores/cartStore";
import { Loader2, Search, Settings } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Link } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";

export default function Home() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const { addItem, toggleCart } = useCartStore();

  const { data: settings } = trpc.settings.get.useQuery();
  const { data: products, isLoading: productsLoading } = trpc.products.list.useQuery(
    { limit: 50 },
    { enabled: !isSearching }
  );

  const { data: searchResults, isLoading: searchLoading } = trpc.products.search.useQuery(
    { query: searchQuery, limit: 50 },
    { enabled: isSearching && searchQuery.length > 0 }
  );

  const { data: recommendations, isLoading: recommendationsLoading } = trpc.recommendations.get.useQuery(
    { sessionId: getSessionId(), limit: 6 }
  );

  const displayProducts = isSearching ? searchResults : products;
  const isLoading = isSearching ? searchLoading : productsLoading;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setIsSearching(true);
    } else {
      setIsSearching(false);
    }
  };

  const handleAddToCart = (product: any) => {
    const defaultVariant = product.variants[0];
    if (!defaultVariant) {
      toast.error("Product has no available variants");
      return;
    }

    addItem({
      id: product.id,
      variantId: defaultVariant.id,
      title: product.title,
      price: defaultVariant.price,
      image: product.images[0]?.src,
      variantTitle: defaultVariant.title,
      quantity: 1,
    });

    toast.success("Added to cart!");
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b sticky top-0 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/">
            <h1 className="text-2xl font-bold cursor-pointer hover:text-primary transition-colors">
              {settings?.storeTitle || "The Artists Show"}
            </h1>
          </Link>

          <div className="flex items-center gap-3">
            {user?.role === "admin" && (
              <Link href="/admin/settings">
                <Button variant="ghost" size="icon">
                  <Settings className="h-5 w-5" />
                </Button>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Search Bar */}
        <div className="max-w-2xl mx-auto mb-12">
          <form onSubmit={handleSearch} className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (e.target.value === "") {
                  setIsSearching(false);
                }
              }}
              className="pl-10 pr-4 py-6 text-lg"
            />
          </form>
          {isSearching && (
            <div className="mt-3 flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {searchResults?.length || 0} results for "{searchQuery}"
              </p>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  setIsSearching(false);
                }}
              >
                Clear Search
              </Button>
            </div>
          )}
        </div>

        {/* Recommendations Section */}
        {!isSearching && recommendations && recommendations.length > 0 && (
          <section className="mb-16">
            <h2 className="text-2xl font-bold mb-6">Recommended for You</h2>
            {recommendationsLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {recommendations.slice(0, 4).map((product: any) => (
                  <ProductCard
                    key={product.id}
                    id={product.id}
                    title={product.title}
                    price={product.variants[0]?.price || "0"}
                    image={product.images[0]?.src}
                    vendor={product.vendor}
                    onAddToCart={() => handleAddToCart(product)}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {/* Products Grid */}
        <section>
          <h2 className="text-2xl font-bold mb-6">
            {isSearching ? "Search Results" : "All Products"}
          </h2>

          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : displayProducts && displayProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {displayProducts.map((product: any) => (
                <ProductCard
                  key={product.id}
                  id={product.id}
                  title={product.title}
                  price={product.variants[0]?.price || "0"}
                  image={product.images[0]?.src}
                  vendor={product.vendor}
                  onAddToCart={() => handleAddToCart(product)}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-lg text-muted-foreground mb-4">
                {isSearching ? "No products found matching your search" : "No products available"}
              </p>
              {user?.role === "admin" && (
                <Link href="/admin/settings">
                  <Button>
                    <Settings className="h-4 w-4 mr-2" />
                    Configure Shopify Integration
                  </Button>
                </Link>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
