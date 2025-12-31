import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { getCurrentMonth, getMonthName, formatCurrency } from "@/lib/utils";
import { type MonthlyStats, type CategoryBreakdown } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CategoryChart } from "@/components/charts/category-chart";
import { Download, ArrowUp, ArrowDown, Calendar } from "lucide-react";
import { Link } from "wouter";

interface BillForecast {
  type: string;
  plannedAmount: number;
}

interface ExpenseForecast {
  category: string;
  plannedAmount: number;
}

export default function Reports() {
  const { year: currentYear, month: currentMonth } = getCurrentMonth();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [billForecasts, setBillForecasts] = useState<BillForecast[]>([]);
  const [expenseForecasts, setExpenseForecasts] = useState<ExpenseForecast[]>([]);

  // Charger les prévisions depuis localStorage
  useEffect(() => {
    const savedBillForecasts = localStorage.getItem('billForecasts');
    const savedExpenseForecasts = localStorage.getItem('expenseForecasts');
    if (savedBillForecasts) setBillForecasts(JSON.parse(savedBillForecasts));
    if (savedExpenseForecasts) setExpenseForecasts(JSON.parse(savedExpenseForecasts));
  }, []);

  const { data: stats, isLoading } = useQuery<MonthlyStats>({
    queryKey: [`/api/stats/${selectedYear}/${selectedMonth}`],
  });

  const { data: prevStats } = useQuery<MonthlyStats>({
    queryKey: [`/api/stats/${selectedMonth === 1 ? selectedYear - 1 : selectedYear}/${selectedMonth === 1 ? 12 : selectedMonth - 1}`],
  });

  const { data: categoryData } = useQuery<CategoryBreakdown[]>({
    queryKey: [`/api/categories/${selectedYear}/${selectedMonth}`],
  });

  // Generate year/month options
  const yearOptions = Array.from({ length: 3 }, (_, i) => currentYear - i);
  const monthOptions = Array.from({ length: 12 }, (_, i) => ({
    value: i + 1,
    label: `${getMonthName(i + 1)} ${selectedYear}`,
  }));

  const getPercentageChange = (current: number, previous: number) => {
    if (previous === 0) return current > 0 ? 100 : 0;
    return ((current - previous) / previous) * 100;
  };

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-64"></div>
          <div className="h-32 bg-gray-200 rounded-xl"></div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="h-96 bg-gray-200 rounded-xl"></div>
            <div className="h-96 bg-gray-200 rounded-xl"></div>
          </div>
        </div>
      </div>
    );
  }

  const incomeChange = prevStats ? getPercentageChange(stats?.totalIncome || 0, prevStats.totalIncome) : 0;
  const expenseChange = prevStats ? getPercentageChange((stats?.totalExpenses || 0) + (stats?.totalBills || 0), prevStats.totalExpenses + prevStats.totalBills) : 0;
  const balanceChange = prevStats ? getPercentageChange(stats?.balance || 0, prevStats.balance) : 0;

  // Calcul des prévisions vs réalité
  const totalExpenseForecasts = expenseForecasts.reduce((sum, f) => sum + f.plannedAmount, 0);
  const totalBillForecasts = billForecasts.reduce((sum, f) => sum + f.plannedAmount, 0);
  const totalPlanned = totalExpenseForecasts + totalBillForecasts;
  const totalActual = (stats?.totalExpenses || 0) + (stats?.totalBills || 0);
  const difference = totalActual - totalPlanned;
  const percentageDifference = totalPlanned > 0 ? (difference / totalPlanned) * 100 : 0;

  return (
    <div className="space-y-4 sm:space-y-6 w-full overflow-hidden">
      <div className="px-3 sm:px-4 lg:px-8 flex flex-col sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900">Rapports Mensuels</h2>
          <p className="text-gray-600 mt-2 text-sm sm:text-base">Bilans automatiques et comparaisons</p>
        </div>
        <Link href="/annual-report">
          <Button variant="outline" size="sm" className="gap-2 text-xs sm:text-sm mt-4 sm:mt-0">
            <Calendar className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Bilan</span> Annuel
          </Button>
        </Link>
      </div>

      {/* Month Selector */}
      <Card className="mx-3 sm:mx-4 lg:mx-8">
        <CardContent className="p-4 sm:p-6">
          <div className="flex flex-col space-y-4 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
            <h3 className="text-base sm:text-lg font-semibold text-gray-900">Sélectionner la Période</h3>
            <div className="flex flex-col space-y-2 sm:flex-row sm:items-center sm:space-y-0 sm:space-x-3">
              <Select
                value={`${selectedYear}-${selectedMonth.toString().padStart(2, '0')}`}
                onValueChange={(value) => {
                  const [year, month] = value.split('-');
                  setSelectedYear(parseInt(year));
                  setSelectedMonth(parseInt(month));
                }}
              >
                <SelectTrigger className="w-full sm:w-48 min-w-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {yearOptions.map(year => 
                    Array.from({ length: 12 }, (_, i) => {
                      const month = i + 1;
                      return (
                        <SelectItem 
                          key={`${year}-${month}`} 
                          value={`${year}-${month.toString().padStart(2, '0')}`}
                        >
                          {getMonthName(month)} {year}
                        </SelectItem>
                      );
                    })
                  ).flat()}
                </SelectContent>
              </Select>
              <Button className="bg-primary hover:bg-blue-700 w-full sm:w-auto text-xs sm:text-sm">
                <Download className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" />
                <span className="hidden sm:inline">Exporter </span>PDF
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Monthly Report */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8 mx-3 sm:mx-4 lg:mx-8">
        <Card>
          <CardHeader>
            <CardTitle>Bilan Mensuel</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span className="text-gray-600">Total Revenus</span>
                <span className="font-semibold text-success">
                  {formatCurrency(stats?.totalIncome || 0)}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span className="text-gray-600">Total Dépenses</span>
                <span className="font-semibold text-destructive">
                  {formatCurrency((stats?.totalExpenses || 0))}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span className="text-gray-600">Total Factures</span>
                <span className="font-semibold text-warning">
                  {formatCurrency(stats?.totalBills || 0)}
                </span>
              </div>
              <div className="flex justify-between items-center py-3 bg-gray-50 rounded-lg px-4">
                <span className="font-semibold text-gray-900">Solde Net</span>
                <span className={`font-bold text-lg ${(stats?.balance || 0) >= 0 ? 'text-primary' : 'text-destructive'}`}>
                  {formatCurrency(stats?.balance || 0)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Prévisions vs Réalité</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span className="text-gray-600">Total Prévu</span>
                <span className="font-semibold text-blue-600">
                  {formatCurrency(totalPlanned)}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span className="text-gray-600">Total Réel</span>
                <span className="font-semibold text-orange-600">
                  {formatCurrency(totalActual)}
                </span>
              </div>
              <div className="flex justify-between items-center py-3 bg-gray-50 rounded-lg px-4">
                <span className="font-semibold text-gray-900">Écart</span>
                <div className="flex items-center gap-2">
                  <span className={`font-bold text-lg ${difference > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    {formatCurrency(Math.abs(difference))}
                  </span>
                  <span className={`text-sm font-medium ${difference > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    {difference > 0 ? '+' : ''}{percentageDifference.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Comparaison Mensuelle</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center py-2">
                <span className="text-gray-600">Revenus</span>
                <div className="flex items-center">
                  <span className={`font-medium ${incomeChange >= 0 ? 'text-success' : 'text-destructive'}`}>
                    {incomeChange >= 0 ? '+' : ''}{incomeChange.toFixed(1)}%
                  </span>
                  {incomeChange >= 0 ? (
                    <ArrowUp className="ml-2 h-4 w-4 text-success" />
                  ) : (
                    <ArrowDown className="ml-2 h-4 w-4 text-destructive" />
                  )}
                </div>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-gray-600">Dépenses</span>
                <div className="flex items-center">
                  <span className={`font-medium ${expenseChange <= 0 ? 'text-success' : 'text-destructive'}`}>
                    {expenseChange >= 0 ? '+' : ''}{expenseChange.toFixed(1)}%
                  </span>
                  {expenseChange <= 0 ? (
                    <ArrowDown className="ml-2 h-4 w-4 text-success" />
                  ) : (
                    <ArrowUp className="ml-2 h-4 w-4 text-destructive" />
                  )}
                </div>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-gray-600">Solde</span>
                <div className="flex items-center">
                  <span className={`font-medium ${balanceChange >= 0 ? 'text-success' : 'text-destructive'}`}>
                    {balanceChange >= 0 ? '+' : ''}{balanceChange.toFixed(1)}%
                  </span>
                  {balanceChange >= 0 ? (
                    <ArrowUp className="ml-2 h-4 w-4 text-success" />
                  ) : (
                    <ArrowDown className="ml-2 h-4 w-4 text-destructive" />
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Category Breakdown */}
      <Card className="mx-3 sm:mx-4 lg:mx-8">
        <CardHeader>
          <CardTitle className="text-lg sm:text-xl">Répartition par Catégorie</CardTitle>
        </CardHeader>
        <CardContent className="p-4 sm:p-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
            <div className="order-2 lg:order-1">
              <CategoryChart data={categoryData || []} />
            </div>
            <div className="space-y-3 order-1 lg:order-2">
              {categoryData?.map((category) => (
                <div key={category.category} className="flex items-center justify-between py-2 border-b border-gray-100">
                  <div className="flex items-center min-w-0 flex-1">
                    <div 
                      className="w-3 h-3 sm:w-4 sm:h-4 rounded mr-2 sm:mr-3 flex-shrink-0" 
                      style={{ backgroundColor: category.color }}
                    ></div>
                    <span className="text-gray-700 text-sm sm:text-base truncate">{category.category}</span>
                  </div>
                  <div className="text-right flex-shrink-0 ml-2">
                    <div className="font-semibold text-gray-900 text-sm sm:text-base">
                      {formatCurrency(category.amount)}
                    </div>
                    <div className="text-xs sm:text-sm text-gray-500">
                      {category.percentage.toFixed(1)}%
                    </div>
                  </div>
                </div>
              ))}
              {(!categoryData || categoryData.length === 0) && (
                <p className="text-gray-500 text-center py-8">Aucune donnée pour cette période</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
