import { useState } from "react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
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
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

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
  const { user, logout } = useAuth();
  const { toast } = useToast();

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
      "bg-white shadow-lg fixed h-full z-10 transition-all duration-300",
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
      <nav className="mt-6">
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
        
        {/* Logout Button */}
        <div className="px-4 py-2 mt-6">
          <Button
            variant="ghost"
            className={cn(
              "w-full justify-start text-gray-600 hover:text-gray-900 hover:bg-gray-100",
              isCollapsed ? "px-2" : "px-4"
            )}
            onClick={async () => {
              try {
                await logout();
                toast({
                  title: "Déconnexion réussie",
                  description: "Vous avez été déconnecté avec succès.",
                });
                // Recharger la page pour rediriger vers la page de connexion
                window.location.reload();
              } catch (error) {
                toast({
                  title: "Erreur",
                  description: "Erreur lors de la déconnexion.",
                  variant: "destructive",
                });
              }
            }}
            title={isCollapsed ? "Se déconnecter" : undefined}
          >
            <LogOut className={cn("w-5 h-5", !isCollapsed && "mr-3")} />
            {!isCollapsed && "Se déconnecter"}
          </Button>
        </div>
        
        {/* User Profile Section */}
        <div className="border-t border-gray-200 pt-4 mt-4">
          <div className="flex items-center px-4 py-2">
            <div className="flex-shrink-0">
              <User className="w-8 h-8 text-gray-400 bg-gray-100 rounded-full p-1" />
            </div>
            {!isCollapsed && (
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-700">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="text-xs text-gray-500">{user?.email}</p>
              </div>
            )}
          </div>
        </div>
      </nav>
    </aside>
  );
}
