import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ShoppingCart } from "lucide-react";
import { Link } from "wouter";

interface ProductCardProps {
  id: string;
  title: string;
  price: string;
  image?: string;
  vendor?: string;
  onAddToCart?: () => void;
}

export function ProductCard({ id, title, price, image, vendor, onAddToCart }: ProductCardProps) {
  return (
    <Card className="group overflow-hidden hover:shadow-lg transition-shadow duration-300">
      <Link href={`/product/${id}`}>
        <div className="aspect-square overflow-hidden bg-muted">
          {image ? (
            <img
              src={image}
              alt={title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
              No image
            </div>
          )}
        </div>
      </Link>
      <CardContent className="p-4">
        <Link href={`/product/${id}`}>
          <div className="mb-2">
            {vendor && (
              <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
                {vendor}
              </p>
            )}
            <h3 className="font-semibold text-base line-clamp-2 group-hover:text-primary transition-colors">
              {title}
            </h3>
          </div>
        </Link>
        <div className="flex items-center justify-between mt-3">
          <p className="text-lg font-bold">${price}</p>
          <Button
            size="sm"
            onClick={(e) => {
              e.preventDefault();
              onAddToCart?.();
            }}
            className="gap-2"
          >
            <ShoppingCart className="h-4 w-4" />
            Add
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
