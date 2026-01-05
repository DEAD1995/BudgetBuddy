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
import { BudgetComparison } from "@/components/budget-comparison";
import { Download, Calendar, ArrowUpRight, ArrowDownRight, Receipt, Wallet, FileSpreadsheet } from "lucide-react";
import { Link } from "wouter";

export default function Reports() {
  const { year: currentYear, month: currentMonth } = getCurrentMonth();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);

  const { data: stats, isLoading } = useQuery<MonthlyStats>({
    queryKey: [`/api/stats/${selectedYear}/${selectedMonth}`],
  });

  // Generate year/month options
  const yearOptions = Array.from({ length: 3 }, (_, i) => currentYear - i);
  const monthOptions = Array.from({ length: 12 }, (_, i) => ({
    value: i + 1,
    label: `${getMonthName(i + 1)} ${selectedYear}`,
  }));

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-64"></div>
          <div className="h-32 bg-gray-200 rounded-xl"></div>
          <div className="h-96 bg-gray-200 rounded-xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 w-full overflow-hidden pb-8">
      <div className="px-3 sm:px-4 lg:px-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mt-2 sm:mt-4">
        <div>
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900">Bilan Mensuel {getMonthName(selectedMonth)} {selectedYear}</h2>
          <p className="text-gray-600 mt-1 text-sm sm:text-base">Résumé complet de vos finances pour le mois</p>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <Link href="/annual-report">
            <Button variant="outline" size="sm" className="gap-2 text-xs sm:text-sm">
              <Calendar className="h-4 w-4" />
              <span className="hidden sm:inline">Bilan</span> Annuel
            </Button>
          </Link>
          <Select
            value={`${selectedYear}-${selectedMonth.toString().padStart(2, '0')}`}
            onValueChange={(value) => {
              const [year, month] = value.split('-');
              setSelectedYear(parseInt(year));
              setSelectedMonth(parseInt(month));
            }}
          >
            <SelectTrigger className="w-[140px] sm:w-[180px] bg-white border-gray-200">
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
          <Button className="bg-success hover:bg-success/90 text-white gap-2 text-xs sm:text-sm px-3 sm:px-4">
            <FileSpreadsheet className="h-4 w-4" />
            <span className="hidden sm:inline">Exporter </span>Excel
          </Button>
        </div>
      </div>

      {/* Financial Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mx-3 sm:mx-4 lg:mx-8">
        <Card className="bg-green-50/50 border-green-100">
          <CardContent className="p-4 sm:p-6 flex justify-between items-start">
            <div>
              <p className="text-[10px] sm:text-xs font-bold text-green-600 uppercase tracking-wider mb-1">Total Revenus</p>
              <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-green-700">
                {formatCurrency(stats?.totalIncome || 0)}
              </h3>
            </div>
            <div className="bg-green-100 p-2 rounded-full">
              <ArrowUpRight className="h-4 w-4 sm:h-5 sm:w-5 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-red-50/50 border-red-100">
          <CardContent className="p-4 sm:p-6 flex justify-between items-start">
            <div>
              <p className="text-[10px] sm:text-xs font-bold text-red-600 uppercase tracking-wider mb-1">Total Dépenses</p>
              <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-red-700">
                {formatCurrency(stats?.totalExpenses || 0)}
              </h3>
            </div>
            <div className="bg-red-100 p-2 rounded-full">
              <ArrowDownRight className="h-4 w-4 sm:h-5 sm:w-5 text-red-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-amber-50/50 border-amber-100">
          <CardContent className="p-4 sm:p-6 flex justify-between items-start">
            <div>
              <p className="text-[10px] sm:text-xs font-bold text-amber-600 uppercase tracking-wider mb-1">Total Factures</p>
              <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-amber-700">
                {formatCurrency(stats?.totalBills || 0)}
              </h3>
            </div>
            <div className="bg-amber-100 p-2 rounded-full">
              <Receipt className="h-4 w-4 sm:h-5 sm:w-5 text-amber-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-50 border-slate-200">
          <CardContent className="p-4 sm:p-6 flex justify-between items-start">
            <div>
              <p className="text-[10px] sm:text-xs font-bold text-slate-600 uppercase tracking-wider mb-1">Balance Nette</p>
              <h3 className={`text-lg sm:text-xl lg:text-2xl font-bold ${((stats?.balance || 0) >= 0) ? 'text-slate-900' : 'text-red-600'}`}>
                {formatCurrency(stats?.balance || 0)}
              </h3>
              {stats?.totalIncome ? (
                <p className="text-[10px] sm:text-xs text-slate-500 mt-1">
                  Taux d'épargne: {((stats.balance / stats.totalIncome) * 100).toFixed(1)}%
                </p>
              ) : null}
            </div>
            <div className="bg-slate-100 p-2 rounded-full">
              <Wallet className="h-4 w-4 sm:h-5 sm:w-5 text-slate-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Budget Comparison: Real vs Forecasted */}
      <div className="mx-3 sm:mx-4 lg:mx-8">
        <BudgetComparison year={selectedYear} month={selectedMonth} />
      </div>
    </div>
  );
}
