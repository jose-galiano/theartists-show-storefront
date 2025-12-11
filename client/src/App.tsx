import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import ProductDetail from "./pages/ProductDetail";
import AdminSettings from "./pages/AdminSettings";
import { ShoppingCartSheet, CartButton } from "./components/ShoppingCart";

function Router() {
  return (
    <>
      {/* Global Cart Button - Fixed position */}
      <div className="fixed bottom-6 right-6 z-50">
        <CartButton />
      </div>

      {/* Shopping Cart Sheet */}
      <ShoppingCartSheet />

      {/* Routes */}
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/product/:id" component={ProductDetail} />
        <Route path="/admin/settings" component={AdminSettings} />
        <Route path="/404" component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
