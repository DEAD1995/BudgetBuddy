import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Menu, X, LogOut, Home, CreditCard, Receipt, TrendingUp, BarChart3, History, User, Wallet, Calendar, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useAuth } from "@/contexts/AuthContext";

const menuItems = [
  { icon: Home, label: "Tableau de Bord", href: "/" },
  { icon: CreditCard, label: "Dépenses", href: "/expenses" },
  { icon: Receipt, label: "Factures", href: "/bills" },
  { icon: TrendingUp, label: "Revenus", href: "/income" },
  { icon: Wallet, label: "Portefeuilles", href: "/wallets" },
  { icon: Target, label: "Prévisions", href: "/expense-budget" },
  { icon: BarChart3, label: "Rapports", href: "/reports" },
  { icon: Calendar, label: "Bilan Annuel", href: "/annual-report" },
  { icon: History, label: "Historique", href: "/history" },
];

export function MobileNav() {
  const [isOpen, setIsOpen] = useState(false);
  const [location] = useLocation();
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    try {
      await logout();
      setIsOpen(false);
    } catch (error) {
      console.error("Erreur lors de la déconnexion:", error);
    }
  };

  return (
    <>
      {/* Mobile Header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-white border-b border-gray-200 h-16">
        <div className="flex items-center justify-between px-4 h-full">
          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden">
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-80">
              <SheetHeader className="text-left">
                <SheetTitle className="text-xl font-bold text-primary">Budget Personnel</SheetTitle>
              </SheetHeader>
              
              {/* User Info */}
              {user && (
                <div className="flex items-center space-x-3 py-4 border-b border-gray-200">
                  <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
                    <User className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">
                      {user.firstName} {user.lastName}
                    </p>
                    <p className="text-sm text-gray-500">{user.email}</p>
                  </div>
                </div>
              )}

              {/* Navigation Menu */}
              <nav className="py-4 space-y-2">
                {menuItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = location === item.href;
                  
                  return (
                    <Link 
                      key={item.href} 
                      href={item.href}
                      onClick={() => setIsOpen(false)}
                    >
                      <div className={`flex items-center space-x-3 px-3 py-2.5 rounded-lg transition-colors ${
                        isActive 
                          ? 'bg-primary text-white' 
                          : 'text-gray-700 hover:bg-gray-100'
                      }`}>
                        <Icon className="h-5 w-5" />
                        <span className="font-medium">{item.label}</span>
                      </div>
                    </Link>
                  );
                })}
              </nav>

              {/* Logout Button */}
              <div className="absolute bottom-6 left-6 right-6">
                <Button 
                  variant="outline" 
                  className="w-full flex items-center space-x-2"
                  onClick={handleLogout}
                >
                  <LogOut className="h-4 w-4" />
                  <span>Se déconnecter</span>
                </Button>
              </div>
            </SheetContent>
          </Sheet>

          <h1 className="text-lg font-semibold text-gray-900">Budget Personnel</h1>
          <div className="w-10"></div> {/* Spacer for centering */}
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200">
        <div className="grid grid-cols-4 h-16">
          {menuItems.slice(0, 4).map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href;
            
            return (
              <Link key={item.href} href={item.href}>
                <div className={`flex flex-col items-center justify-center h-full space-y-1 ${
                  isActive ? 'text-primary' : 'text-gray-500'
                }`}>
                  <Icon className="h-5 w-5" />
                  <span className="text-xs font-medium">{item.label.split(' ')[0]}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}