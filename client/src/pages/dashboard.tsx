import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getCurrentMonth, getMonthName, formatCurrency } from "@/lib/utils";
import { type MonthlyStats, type Transaction, type CategoryBreakdown } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ExpenseChart } from "@/components/charts/expense-chart";
import { TrendChart } from "@/components/charts/trend-chart";
import { MonthlyComparisonChart } from "@/components/charts/monthly-comparison-chart";
import { ArrowUp, ArrowDown, TrendingUp, BarChart3 } from "lucide-react";

export default function Dashboard() {
  const { year: currentYear, month: currentMonth } = getCurrentMonth();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);

  const { data: stats, isLoading: statsLoading } = useQuery<MonthlyStats>({
    queryKey: [`/api/stats/${selectedYear}/${selectedMonth}`],
  });

  const { data: transactions } = useQuery<Transaction[]>({
    queryKey: [`/api/transactions/${selectedYear}/${selectedMonth}`],
  });

  const { data: categoryData } = useQuery<CategoryBreakdown[]>({
    queryKey: [`/api/categories/${selectedYear}/${selectedMonth}`],
  });

  // Fetch data for the last 6 months for comparison chart
  const monthsToFetch = [];
  for (let i = 5; i >= 0; i--) {
    let month = selectedMonth - i;
    let year = selectedYear;
    if (month <= 0) {
      month += 12;
      year -= 1;
    }
    monthsToFetch.push({ year, month });
  }

  // Fixed order queries to avoid hook ordering issues
  const month1 = monthsToFetch[0];
  const month2 = monthsToFetch[1];
  const month3 = monthsToFetch[2];
  const month4 = monthsToFetch[3];
  const month5 = monthsToFetch[4];
  const month6 = monthsToFetch[5];

  const { data: stats1 } = useQuery<MonthlyStats>({
    queryKey: [`/api/stats/${month1.year}/${month1.month}`],
  });
  const { data: stats2 } = useQuery<MonthlyStats>({
    queryKey: [`/api/stats/${month2.year}/${month2.month}`],
  });
  const { data: stats3 } = useQuery<MonthlyStats>({
    queryKey: [`/api/stats/${month3.year}/${month3.month}`],
  });
  const { data: stats4 } = useQuery<MonthlyStats>({
    queryKey: [`/api/stats/${month4.year}/${month4.month}`],
  });
  const { data: stats5 } = useQuery<MonthlyStats>({
    queryKey: [`/api/stats/${month5.year}/${month5.month}`],
  });
  const { data: stats6 } = useQuery<MonthlyStats>({
    queryKey: [`/api/stats/${month6.year}/${month6.month}`],
  });

  // Prepare data for monthly comparison chart
  const monthlyComparisonData = [
    {
      month: `${getMonthName(month1.month).substring(0, 3)} ${month1.year}`,
      income: stats1?.totalIncome || 0,
      expenses: (stats1?.totalExpenses || 0) + (stats1?.totalBills || 0),
    },
    {
      month: `${getMonthName(month2.month).substring(0, 3)} ${month2.year}`,
      income: stats2?.totalIncome || 0,
      expenses: (stats2?.totalExpenses || 0) + (stats2?.totalBills || 0),
    },
    {
      month: `${getMonthName(month3.month).substring(0, 3)} ${month3.year}`,
      income: stats3?.totalIncome || 0,
      expenses: (stats3?.totalExpenses || 0) + (stats3?.totalBills || 0),
    },
    {
      month: `${getMonthName(month4.month).substring(0, 3)} ${month4.year}`,
      income: stats4?.totalIncome || 0,
      expenses: (stats4?.totalExpenses || 0) + (stats4?.totalBills || 0),
    },
    {
      month: `${getMonthName(month5.month).substring(0, 3)} ${month5.year}`,
      income: stats5?.totalIncome || 0,
      expenses: (stats5?.totalExpenses || 0) + (stats5?.totalBills || 0),
    },
    {
      month: `${getMonthName(month6.month).substring(0, 3)} ${month6.year}`,
      income: stats6?.totalIncome || 0,
      expenses: (stats6?.totalExpenses || 0) + (stats6?.totalBills || 0),
    },
  ];

  const recentTransactions = transactions?.slice(0, 5) || [];

  if (statsLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-64 mb-4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded-xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">Tableau de Bord</h2>
            <p className="text-gray-600 mt-2">
              Vue d'ensemble de vos finances pour{" "}
              <span className="font-semibold">{getMonthName(selectedMonth)} {selectedYear}</span>
            </p>
          </div>
          <div className="flex gap-4">
            <Select value={selectedMonth.toString()} onValueChange={(value) => setSelectedMonth(parseInt(value))}>
              <SelectTrigger className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">Janvier</SelectItem>
                <SelectItem value="2">Février</SelectItem>
                <SelectItem value="3">Mars</SelectItem>
                <SelectItem value="4">Avril</SelectItem>
                <SelectItem value="5">Mai</SelectItem>
                <SelectItem value="6">Juin</SelectItem>
                <SelectItem value="7">Juillet</SelectItem>
                <SelectItem value="8">Août</SelectItem>
                <SelectItem value="9">Septembre</SelectItem>
                <SelectItem value="10">Octobre</SelectItem>
                <SelectItem value="11">Novembre</SelectItem>
                <SelectItem value="12">Décembre</SelectItem>
              </SelectContent>
            </Select>
            <Select value={selectedYear.toString()} onValueChange={(value) => setSelectedYear(parseInt(value))}>
              <SelectTrigger className="w-[100px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="2024">2024</SelectItem>
                <SelectItem value="2025">2025</SelectItem>
                <SelectItem value="2026">2026</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Monthly Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card className="border-l-4 border-l-success">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Revenus du Mois</p>
                <p className="text-2xl font-bold text-success">
                  {formatCurrency(stats?.totalIncome || 0)}
                </p>
              </div>
              <ArrowUp className="h-8 w-8 text-success" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-destructive">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Dépenses du Mois</p>
                <p className="text-2xl font-bold text-destructive">
                  {formatCurrency((stats?.totalExpenses || 0) + (stats?.totalBills || 0))}
                </p>
              </div>
              <ArrowDown className="h-8 w-8 text-destructive" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-primary">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Solde Mensuel</p>
                <p className={`text-2xl font-bold ${(stats?.balance || 0) >= 0 ? 'text-success' : 'text-destructive'}`}>
                  {formatCurrency(stats?.balance || 0)}
                </p>
              </div>
              <TrendingUp className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-warning">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Transactions</p>
                <p className="text-2xl font-bold text-warning">
                  {stats?.transactionCount || 0}
                </p>
              </div>
              <BarChart3 className="h-8 w-8 text-warning" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        <Card>
          <CardHeader>
            <CardTitle>Comparaison Revenus vs Dépenses</CardTitle>
          </CardHeader>
          <CardContent>
            <MonthlyComparisonChart data={monthlyComparisonData} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Répartition des Dépenses</CardTitle>
          </CardHeader>
          <CardContent>
            <ExpenseChart data={categoryData || []} />
          </CardContent>
        </Card>
      </div>

      {/* Recent Transactions */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Transactions Récentes</CardTitle>
            <button className="text-primary hover:text-blue-800 font-medium">
              Voir tout
            </button>
          </div>
        </CardHeader>
        <CardContent>
          {recentTransactions.length === 0 ? (
            <p className="text-gray-500 text-center py-8">Aucune transaction ce mois-ci</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Date</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Description</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Catégorie</th>
                    <th className="text-right py-3 px-4 font-medium text-gray-600">Montant</th>
                  </tr>
                </thead>
                <tbody>
                  {recentTransactions.map((transaction) => (
                    <tr key={`${transaction.type}-${transaction.id}`} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 text-gray-700">
                        {new Intl.DateTimeFormat('fr-FR').format(new Date(transaction.date))}
                      </td>
                      <td className="py-3 px-4 text-gray-900">{transaction.description}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          transaction.type === 'income' 
                            ? 'bg-green-100 text-green-800'
                            : transaction.type === 'bill'
                            ? 'bg-orange-100 text-orange-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}>
                          {transaction.category}
                        </span>
                      </td>
                      <td className={`py-3 px-4 text-right font-medium ${
                        transaction.type === 'income' ? 'text-success' : 'text-destructive'
                      }`}>
                        {transaction.type === 'income' ? '+' : '-'}{formatCurrency(parseFloat(transaction.amount))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
