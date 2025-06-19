import { useState } from "react";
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
import { Download, ArrowUp, ArrowDown } from "lucide-react";

export default function Reports() {
  const { year: currentYear, month: currentMonth } = getCurrentMonth();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);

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

  return (
    <div className="p-8">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900">Rapports Mensuels</h2>
        <p className="text-gray-600 mt-2">Bilans automatiques et comparaisons</p>
      </div>

      {/* Month Selector */}
      <Card className="mb-8">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">Sélectionner la Période</h3>
            <div className="flex items-center space-x-4">
              <Select
                value={`${selectedYear}-${selectedMonth.toString().padStart(2, '0')}`}
                onValueChange={(value) => {
                  const [year, month] = value.split('-');
                  setSelectedYear(parseInt(year));
                  setSelectedMonth(parseInt(month));
                }}
              >
                <SelectTrigger className="w-48">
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
              <Button className="bg-primary hover:bg-blue-700">
                <Download className="mr-2 h-4 w-4" />
                Exporter PDF
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Monthly Report */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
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
            <CardTitle>Comparaison Mensuelle</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center py-2">
                <span className="text-gray-600">Revenus vs mois précédent</span>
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
                <span className="text-gray-600">Dépenses vs mois précédent</span>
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
                <span className="text-gray-600">Solde vs mois précédent</span>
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
      <Card>
        <CardHeader>
          <CardTitle>Répartition par Catégorie</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <CategoryChart data={categoryData || []} />
            </div>
            <div className="space-y-3">
              {categoryData?.map((category) => (
                <div key={category.category} className="flex items-center justify-between py-2 border-b border-gray-100">
                  <div className="flex items-center">
                    <div 
                      className="w-4 h-4 rounded mr-3" 
                      style={{ backgroundColor: category.color }}
                    ></div>
                    <span className="text-gray-700">{category.category}</span>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-gray-900">
                      {formatCurrency(category.amount)}
                    </div>
                    <div className="text-sm text-gray-500">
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
