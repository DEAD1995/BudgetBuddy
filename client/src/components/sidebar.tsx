import { useState } from "react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  BarChart3, 
  Receipt, 
  FileText, 
  TrendingUp, 
  PieChart, 
  History,
  Wallet,
  Menu,
  ChevronLeft,
  LogOut,
  User
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";

const navigation = [
  { name: "Tableau de Bord", href: "/", icon: PieChart },
  { name: "Dépenses", href: "/expenses", icon: Receipt },
  { name: "Factures", href: "/bills", icon: FileText },
  { name: "Revenus", href: "/income", icon: TrendingUp },
  { name: "Rapports", href: "/reports", icon: BarChart3 },
  { name: "Historique", href: "/history", icon: History },
];

export function Sidebar() {
  const [location] = useLocation();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { user } = useAuth();

  const logoutMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/logout");
      return res;
    },
    onSuccess: () => {
      queryClient.clear();
      window.location.reload();
    },
  });

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  const toggleSidebar = () => {
    setIsCollapsed(!isCollapsed);
    
    // Adjust main content margin
    const mainContent = document.getElementById('main-content');
    if (mainContent) {
      if (!isCollapsed) {
        mainContent.style.marginLeft = '64px';
      } else {
        mainContent.style.marginLeft = '256px';
      }
    }
  };

  return (
    <aside className={cn(
      "bg-white shadow-lg fixed h-full z-10 transition-all duration-300 flex flex-col",
      isCollapsed ? "w-16" : "w-64"
    )}>
      <div className="p-6 border-b border-gray-200 flex items-center justify-between">
        {!isCollapsed && (
          <h1 className="text-xl font-bold text-gray-900 flex items-center">
            <Wallet className="mr-2 h-6 w-6 text-primary" />
            Budget Personnel
          </h1>
        )}
        <button
          onClick={toggleSidebar}
          className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
          title={isCollapsed ? "Étendre le menu" : "Réduire le menu"}
        >
          {isCollapsed ? (
            <Menu className="h-5 w-5 text-gray-600" />
          ) : (
            <ChevronLeft className="h-5 w-5 text-gray-600" />
          )}
        </button>
      </div>
      <nav className="mt-6 flex-1">
        <ul className="space-y-2 px-4">
          {navigation.map((item) => {
            const isActive = location === item.href;
            return (
              <li key={item.name}>
                <Link href={item.href}>
                  <div
                    className={cn(
                      "flex items-center px-4 py-3 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer",
                      isActive && "bg-blue-50 text-primary font-semibold",
                      isCollapsed && "justify-center"
                    )}
                    title={isCollapsed ? item.name : undefined}
                  >
                    <item.icon className={cn("w-5 h-5", !isCollapsed && "mr-3")} />
                    {!isCollapsed && item.name}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      
      {/* User info and logout */}
      <div className="mt-auto p-4 border-t border-gray-200">
        {!isCollapsed && user && (
          <div className="mb-3">
            <div className="flex items-center text-sm text-gray-600">
              <User className="h-4 w-4 mr-2" />
              <div className="truncate">
                <div className="font-medium">{user.firstName} {user.lastName}</div>
                <div className="text-xs text-gray-500 truncate">{user.email}</div>
              </div>
            </div>
          </div>
        )}
        
        <Button
          onClick={handleLogout}
          variant="ghost"
          size="sm"
          className={cn(
            "w-full flex items-center text-gray-700 hover:bg-red-50 hover:text-red-600",
            isCollapsed ? "justify-center p-2" : "justify-start"
          )}
          disabled={logoutMutation.isPending}
          title={isCollapsed ? "Se déconnecter" : undefined}
        >
          <LogOut className={cn("h-4 w-4", !isCollapsed && "mr-2")} />
          {!isCollapsed && (logoutMutation.isPending ? "Déconnexion..." : "Se déconnecter")}
        </Button>
      </div>
    </aside>
  );
}
