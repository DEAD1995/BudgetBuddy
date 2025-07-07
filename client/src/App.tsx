import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Sidebar } from "@/components/sidebar";
import { useAuth } from "@/hooks/useAuth";

// Pages
import Landing from "@/pages/landing";
import Home from "@/pages/home";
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
import NotFound from "@/pages/not-found";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-64 mb-4"></div>
          <div className="h-4 bg-gray-200 rounded w-48"></div>
        </div>
      </div>
    );
  }

  return (
    <Switch>
      <Route path="/auth" component={Landing} />
      {isLoading || !isAuthenticated ? (
        <Route path="/" component={Landing} />
      ) : (
        <>
          <Route path="/">
            {() => (
              <div className="min-h-screen flex bg-gray-50">
                <Sidebar />
                <main className="flex-1" id="main-content" style={{ marginLeft: '256px', transition: 'margin-left 0.3s ease' }}>
                  <Dashboard />
                </main>
              </div>
            )}
          </Route>
          <Route path="/expenses">
            {() => (
              <div className="min-h-screen flex bg-gray-50">
                <Sidebar />
                <main className="flex-1" id="main-content" style={{ marginLeft: '256px', transition: 'margin-left 0.3s ease' }}>
                  <Expenses />
                </main>
              </div>
            )}
          </Route>
          <Route path="/expense-categories">
            {() => (
              <div className="min-h-screen flex bg-gray-50">
                <Sidebar />
                <main className="flex-1" id="main-content" style={{ marginLeft: '256px', transition: 'margin-left 0.3s ease' }}>
                  <ExpenseCategories />
                </main>
              </div>
            )}
          </Route>
          <Route path="/forecasts">
            {() => (
              <div className="min-h-screen flex bg-gray-50">
                <Sidebar />
                <main className="flex-1" id="main-content" style={{ marginLeft: '256px', transition: 'margin-left 0.3s ease' }}>
                  <Forecasts />
                </main>
              </div>
            )}
          </Route>
          <Route path="/expense-forecasts">
            {() => (
              <div className="min-h-screen flex bg-gray-50">
                <Sidebar />
                <main className="flex-1" id="main-content" style={{ marginLeft: '256px', transition: 'margin-left 0.3s ease' }}>
                  <ExpenseForecasts />
                </main>
              </div>
            )}
          </Route>
          <Route path="/bills">
            {() => (
              <div className="min-h-screen flex bg-gray-50">
                <Sidebar />
                <main className="flex-1" id="main-content" style={{ marginLeft: '256px', transition: 'margin-left 0.3s ease' }}>
                  <Bills />
                </main>
              </div>
            )}
          </Route>
          <Route path="/bill-forecasts">
            {() => (
              <div className="min-h-screen flex bg-gray-50">
                <Sidebar />
                <main className="flex-1" id="main-content" style={{ marginLeft: '256px', transition: 'margin-left 0.3s ease' }}>
                  <BillForecasts />
                </main>
              </div>
            )}
          </Route>
          <Route path="/bill-types">
            {() => (
              <div className="min-h-screen flex bg-gray-50">
                <Sidebar />
                <main className="flex-1" id="main-content" style={{ marginLeft: '256px', transition: 'margin-left 0.3s ease' }}>
                  <BillTypes />
                </main>
              </div>
            )}
          </Route>
          <Route path="/income">
            {() => (
              <div className="min-h-screen flex bg-gray-50">
                <Sidebar />
                <main className="flex-1" id="main-content" style={{ marginLeft: '256px', transition: 'margin-left 0.3s ease' }}>
                  <Income />
                </main>
              </div>
            )}
          </Route>
          <Route path="/income-types">
            {() => (
              <div className="min-h-screen flex bg-gray-50">
                <Sidebar />
                <main className="flex-1" id="main-content" style={{ marginLeft: '256px', transition: 'margin-left 0.3s ease' }}>
                  <IncomeTypes />
                </main>
              </div>
            )}
          </Route>
          <Route path="/reports">
            {() => (
              <div className="min-h-screen flex bg-gray-50">
                <Sidebar />
                <main className="flex-1" id="main-content" style={{ marginLeft: '256px', transition: 'margin-left 0.3s ease' }}>
                  <Reports />
                </main>
              </div>
            )}
          </Route>
          <Route path="/history">
            {() => (
              <div className="min-h-screen flex bg-gray-50">
                <Sidebar />
                <main className="flex-1" id="main-content" style={{ marginLeft: '256px', transition: 'margin-left 0.3s ease' }}>
                  <History />
                </main>
              </div>
            )}
          </Route>
        </>
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
