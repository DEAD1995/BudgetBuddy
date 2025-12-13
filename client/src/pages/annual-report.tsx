import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getCurrentMonth, formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  Download, 
  TrendingUp, 
  TrendingDown, 
  Wallet,
  Receipt,
  FileText,
  PiggyBank
} from "lucide-react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from "chart.js";
import { Bar, Doughnut } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

interface AnnualReportData {
  year: number;
  summary: {
    totalExpenses: string;
    totalBills: string;
    totalIncome: string;
    balance: string;
    savingsRate: number;
  };
  monthlyData: Array<{
    month: number;
    monthName: string;
    expenses: number;
    bills: number;
    income: number;
    balance: number;
  }>;
  categories: {
    expenses: Record<string, number>;
    bills: Record<string, number>;
    income: Record<string, number>;
  };
}

export default function AnnualReport() {
  const { year: currentYear } = getCurrentMonth();
  const [selectedYear, setSelectedYear] = useState(currentYear);

  const { data, isLoading } = useQuery<AnnualReportData>({
    queryKey: [`/api/bilan/${selectedYear}`],
  });

  const yearOptions = Array.from({ length: 5 }, (_, i) => currentYear - i);

  const handleExportExcel = () => {
    window.location.href = `/api/export/bilan/${selectedYear}`;
  };

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-64"></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-32 bg-gray-200 rounded-xl"></div>
            ))}
          </div>
          <div className="h-96 bg-gray-200 rounded-xl"></div>
        </div>
      </div>
    );
  }

  const summary = data?.summary;
  const monthlyData = data?.monthlyData || [];
  const categories = data?.categories || { expenses: {}, bills: {}, income: {} };

  const balance = parseFloat(summary?.balance || "0");
  const totalIncome = parseFloat(summary?.totalIncome || "0");
  const totalExpenses = parseFloat(summary?.totalExpenses || "0");
  const totalBills = parseFloat(summary?.totalBills || "0");

  const barChartData = {
    labels: monthlyData.map(m => m.monthName.charAt(0).toUpperCase() + m.monthName.slice(1, 3)),
    datasets: [
      {
        label: "Revenus",
        data: monthlyData.map(m => m.income),
        backgroundColor: "rgba(34, 197, 94, 0.8)",
        borderRadius: 4,
      },
      {
        label: "Dépenses",
        data: monthlyData.map(m => m.expenses),
        backgroundColor: "rgba(239, 68, 68, 0.8)",
        borderRadius: 4,
      },
      {
        label: "Factures",
        data: monthlyData.map(m => m.bills),
        backgroundColor: "rgba(245, 158, 11, 0.8)",
        borderRadius: 4,
      },
    ],
  };

  const barChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "top" as const,
      },
      title: {
        display: false,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          callback: (value: number | string) => {
            const numValue = typeof value === 'string' ? parseFloat(value) : value;
            return numValue >= 1000 ? `${(numValue / 1000).toFixed(0)}k` : numValue;
          },
        },
      },
    },
  };

  const expenseCategories = Object.entries(categories.expenses);
  const donutChartData = {
    labels: expenseCategories.map(([cat]) => cat.charAt(0).toUpperCase() + cat.slice(1)),
    datasets: [
      {
        data: expenseCategories.map(([, amount]) => amount),
        backgroundColor: [
          "rgba(239, 68, 68, 0.8)",
          "rgba(59, 130, 246, 0.8)",
          "rgba(34, 197, 94, 0.8)",
          "rgba(245, 158, 11, 0.8)",
          "rgba(168, 85, 247, 0.8)",
          "rgba(236, 72, 153, 0.8)",
          "rgba(20, 184, 166, 0.8)",
          "rgba(249, 115, 22, 0.8)",
        ],
        borderWidth: 0,
      },
    ],
  };

  const donutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "right" as const,
        labels: {
          boxWidth: 12,
          padding: 8,
          font: {
            size: 11,
          },
        },
      },
    },
    cutout: "60%",
  };

  return (
    <div className="space-y-4 sm:space-y-6 w-full overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 px-3 sm:px-4 lg:px-8">
        <div>
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900" data-testid="page-title">
            Bilan Annuel {selectedYear}
          </h2>
          <p className="text-gray-600 mt-2 text-sm sm:text-base">
            Résumé complet de vos finances pour l'année
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <Select
            value={selectedYear.toString()}
            onValueChange={(value) => setSelectedYear(parseInt(value))}
          >
            <SelectTrigger className="w-full sm:w-32" data-testid="select-year">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {yearOptions.map(year => (
                <SelectItem key={year} value={year.toString()}>
                  {year}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button 
            onClick={handleExportExcel}
            className="bg-green-600 hover:bg-green-700"
            data-testid="button-export-excel"
          >
            <Download className="mr-2 h-4 w-4" />
            Exporter Excel
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 px-3 sm:px-4 lg:px-8">
        <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wide text-green-600 font-medium">Total Revenus</p>
                <p className="text-xl sm:text-2xl font-bold text-green-700 mt-1" data-testid="text-total-income">
                  {formatCurrency(totalIncome)}
                </p>
              </div>
              <div className="p-3 bg-green-200 rounded-full">
                <TrendingUp className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-red-50 to-red-100 border-red-200">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wide text-red-600 font-medium">Total Dépenses</p>
                <p className="text-xl sm:text-2xl font-bold text-red-700 mt-1" data-testid="text-total-expenses">
                  {formatCurrency(totalExpenses)}
                </p>
              </div>
              <div className="p-3 bg-red-200 rounded-full">
                <Receipt className="h-6 w-6 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-amber-50 to-amber-100 border-amber-200">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wide text-amber-600 font-medium">Total Factures</p>
                <p className="text-xl sm:text-2xl font-bold text-amber-700 mt-1" data-testid="text-total-bills">
                  {formatCurrency(totalBills)}
                </p>
              </div>
              <div className="p-3 bg-amber-200 rounded-full">
                <FileText className="h-6 w-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={`bg-gradient-to-br ${balance >= 0 ? 'from-blue-50 to-blue-100 border-blue-200' : 'from-gray-50 to-gray-100 border-gray-200'}`}>
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-xs uppercase tracking-wide font-medium ${balance >= 0 ? 'text-blue-600' : 'text-gray-600'}`}>
                  Balance Nette
                </p>
                <p className={`text-xl sm:text-2xl font-bold mt-1 ${balance >= 0 ? 'text-blue-700' : 'text-gray-700'}`} data-testid="text-balance">
                  {formatCurrency(balance)}
                </p>
                {summary && (
                  <p className="text-xs text-gray-500 mt-1">
                    Taux d'épargne: {summary.savingsRate}%
                  </p>
                )}
              </div>
              <div className={`p-3 rounded-full ${balance >= 0 ? 'bg-blue-200' : 'bg-gray-200'}`}>
                {balance >= 0 ? (
                  <PiggyBank className="h-6 w-6 text-blue-600" />
                ) : (
                  <TrendingDown className="h-6 w-6 text-gray-600" />
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 px-3 sm:px-4 lg:px-8">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Évolution Mensuelle</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <Bar data={barChartData} options={barChartOptions} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Répartition des Dépenses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              {expenseCategories.length > 0 ? (
                <Doughnut data={donutChartData} options={donutOptions} />
              ) : (
                <div className="h-full flex items-center justify-center text-gray-500">
                  Aucune donnée disponible
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mx-3 sm:mx-4 lg:mx-8">
        <CardHeader>
          <CardTitle className="text-lg">Détail par Mois</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mois</TableHead>
                <TableHead className="text-right">Revenus</TableHead>
                <TableHead className="text-right">Dépenses</TableHead>
                <TableHead className="text-right">Factures</TableHead>
                <TableHead className="text-right">Balance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {monthlyData.map((month) => (
                <TableRow key={month.month} data-testid={`row-month-${month.month}`}>
                  <TableCell className="font-medium capitalize">{month.monthName}</TableCell>
                  <TableCell className="text-right text-green-600">
                    {formatCurrency(month.income)}
                  </TableCell>
                  <TableCell className="text-right text-red-600">
                    {formatCurrency(month.expenses)}
                  </TableCell>
                  <TableCell className="text-right text-amber-600">
                    {formatCurrency(month.bills)}
                  </TableCell>
                  <TableCell className={`text-right font-semibold ${month.balance >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
                    {formatCurrency(month.balance)}
                  </TableCell>
                </TableRow>
              ))}
              <TableRow className="bg-gray-50 font-bold">
                <TableCell>TOTAL ANNUEL</TableCell>
                <TableCell className="text-right text-green-700">
                  {formatCurrency(totalIncome)}
                </TableCell>
                <TableCell className="text-right text-red-700">
                  {formatCurrency(totalExpenses)}
                </TableCell>
                <TableCell className="text-right text-amber-700">
                  {formatCurrency(totalBills)}
                </TableCell>
                <TableCell className={`text-right ${balance >= 0 ? 'text-blue-700' : 'text-red-700'}`}>
                  {formatCurrency(balance)}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
