import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import { Loader2, Save, TestTube } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";

export default function AdminSettings() {
  const { user, loading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [storeTitle, setStoreTitle] = useState("");
  const [shopifyStoreDomain, setShopifyStoreDomain] = useState("");
  const [shopifyAccessToken, setShopifyAccessToken] = useState("");
  const [shopifyApiVersion, setShopifyApiVersion] = useState("2024-10");

  const { data: settings, isLoading } = trpc.settings.get.useQuery();
  const updateSettings = trpc.settings.update.useMutation({
    onSuccess: () => {
      toast.success("Settings saved successfully");
    },
    onError: (error) => {
      toast.error(`Failed to save settings: ${error.message}`);
    },
  });

  const testConnection = trpc.settings.testConnection.useMutation({
    onSuccess: (data) => {
      if (data.success) {
        toast.success("Shopify connection successful!");
      } else {
        toast.error("Shopify connection failed. Please check your credentials.");
      }
    },
    onError: (error) => {
      toast.error(`Connection test failed: ${error.message}`);
    },
  });

  useEffect(() => {
    if (settings) {
      setStoreTitle(settings.storeTitle || "");
      setShopifyStoreDomain(settings.shopifyStoreDomain || "");
      setShopifyAccessToken(settings.shopifyAccessToken || "");
      setShopifyApiVersion(settings.shopifyApiVersion || "2024-10");
    }
  }, [settings]);

  // Redirect non-admin users
  useEffect(() => {
    if (!authLoading && (!user || user.role !== "admin")) {
      setLocation("/");
      toast.error("Access denied. Admin privileges required.");
    }
  }, [user, authLoading, setLocation]);

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return null;
  }

  const handleSave = () => {
    updateSettings.mutate({
      storeTitle,
      shopifyStoreDomain,
      shopifyAccessToken,
      shopifyApiVersion,
    });
  };

  const handleTestConnection = () => {
    testConnection.mutate();
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto py-8 px-4 max-w-4xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Admin Settings</h1>
          <p className="text-muted-foreground">
            Configure your store settings and Shopify integration
          </p>
        </div>

        <div className="space-y-6">
          {/* General Settings */}
          <Card>
            <CardHeader>
              <CardTitle>General Settings</CardTitle>
              <CardDescription>
                Configure your store's basic information
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="storeTitle">Store Title</Label>
                <Input
                  id="storeTitle"
                  value={storeTitle}
                  onChange={(e) => setStoreTitle(e.target.value)}
                  placeholder="The Artists Show"
                />
              </div>
            </CardContent>
          </Card>

          {/* Shopify Integration */}
          <Card>
            <CardHeader>
              <CardTitle>Shopify Integration</CardTitle>
              <CardDescription>
                Connect your Shopify store to fetch products and collections
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="shopifyStoreDomain">Store Domain</Label>
                <Input
                  id="shopifyStoreDomain"
                  value={shopifyStoreDomain}
                  onChange={(e) => setShopifyStoreDomain(e.target.value)}
                  placeholder="your-store.myshopify.com"
                />
                <p className="text-sm text-muted-foreground">
                  Your Shopify store domain (e.g., your-store.myshopify.com)
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="shopifyAccessToken">Admin API Access Token</Label>
                <Input
                  id="shopifyAccessToken"
                  type="password"
                  value={shopifyAccessToken}
                  onChange={(e) => setShopifyAccessToken(e.target.value)}
                  placeholder="shpat_..."
                />
                <p className="text-sm text-muted-foreground">
                  Generate this from your Shopify Admin → Apps → Develop apps
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="shopifyApiVersion">API Version</Label>
                <Input
                  id="shopifyApiVersion"
                  value={shopifyApiVersion}
                  onChange={(e) => setShopifyApiVersion(e.target.value)}
                  placeholder="2024-10"
                />
                <p className="text-sm text-muted-foreground">
                  Shopify API version (e.g., 2024-10)
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <Button
                  onClick={handleTestConnection}
                  variant="outline"
                  disabled={testConnection.isPending || !shopifyStoreDomain || !shopifyAccessToken}
                >
                  {testConnection.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <TestTube className="h-4 w-4 mr-2" />
                  )}
                  Test Connection
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Save Button */}
          <div className="flex justify-end">
            <Button
              onClick={handleSave}
              disabled={updateSettings.isPending}
              size="lg"
            >
              {updateSettings.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              Save Settings
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
