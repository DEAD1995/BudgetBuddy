import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Sidebar } from "@/components/sidebar";
import { MobileNav } from "@/components/mobile-nav";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import AuthWrapper from "@/components/auth-wrapper";
import { Loader2 } from "lucide-react";

// Pages
import Dashboard from "@/pages/dashboard";
import Expenses from "@/pages/expenses";
import ExpenseCategories from "@/pages/expense-categories";
import Forecasts from "@/pages/forecasts";
import ExpenseForecasts from "@/pages/expense-forecasts";
import Bills from "@/pages/bills";
import BillForecasts from "@/pages/bill-forecasts";
import BillTypes from "@/pages/bill-types";
import Income from "@/pages/income";
import IncomeTypes from "@/pages/income-types";
import Reports from "@/pages/reports";
import History from "@/pages/history";
import Wallets from "@/pages/wallets";
import AnnualReport from "@/pages/annual-report";
import ExpenseBudget from "@/pages/expense-budget";
import NotFound from "@/pages/not-found";

function AuthenticatedApp() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Desktop Sidebar */}
      <Sidebar />
      
      {/* Mobile Navigation */}
      <MobileNav />
      
      {/* Main Content */}
      <main className="lg:ml-64 pt-16 lg:pt-0 pb-20 lg:pb-0 w-full overflow-hidden">
        <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-6 lg:px-6 lg:py-8 max-w-full">
          <Switch>
            <Route path="/" component={Dashboard} />
            <Route path="/expenses" component={Expenses} />
            <Route path="/expense-categories" component={ExpenseCategories} />
            <Route path="/forecasts" component={Forecasts} />
            <Route path="/expense-forecasts" component={ExpenseForecasts} />
            <Route path="/bills" component={Bills} />
            <Route path="/bill-forecasts" component={BillForecasts} />
            <Route path="/bill-types" component={BillTypes} />
            <Route path="/income" component={Income} />
            <Route path="/income-types" component={IncomeTypes} />
            <Route path="/reports" component={Reports} />
            <Route path="/history" component={History} />
            <Route path="/wallets" component={Wallets} />
            <Route path="/annual-report" component={AnnualReport} />
            <Route path="/expense-budget" component={ExpenseBudget} />
            <Route component={NotFound} />
          </Switch>
        </div>
      </main>
    </div>
  );
}

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthWrapper onAuthSuccess={() => window.location.reload()} />;
  }

  return <AuthenticatedApp />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <Toaster />
          <Router />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
