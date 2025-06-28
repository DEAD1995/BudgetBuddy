import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  BarChart3, 
  Receipt, 
  FileText, 
  TrendingUp, 
  PieChart, 
  History,
  Target,
  Wallet
} from "lucide-react";

const navigation = [
  { name: "Tableau de Bord", href: "/", icon: PieChart },
  { name: "Dépenses", href: "/expenses", icon: Receipt },
  { name: "Prévisions", href: "/forecasts", icon: Target },
  { name: "Factures", href: "/bills", icon: FileText },
  { name: "Revenus", href: "/income", icon: TrendingUp },
  { name: "Rapports", href: "/reports", icon: BarChart3 },
  { name: "Historique", href: "/history", icon: History },
];

export function Sidebar() {
  const [location] = useLocation();

  return (
    <aside className="w-64 bg-white shadow-lg fixed h-full z-10">
      <div className="p-6 border-b border-gray-200">
        <h1 className="text-xl font-bold text-gray-900 flex items-center">
          <Wallet className="mr-2 h-6 w-6 text-primary" />
          Budget Personnel
        </h1>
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
                      isActive && "bg-blue-50 text-primary font-semibold"
                    )}
                  >
                    <item.icon className="w-5 h-5 mr-3" />
                    {item.name}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
