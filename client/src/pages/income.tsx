import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getCurrentMonth, formatCurrency, formatDate, getMonthName } from "@/lib/utils";
import { type Income } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { IncomeForm } from "@/components/income-form";
import { ExcelExport } from "@/components/excel-export";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Edit, Trash2, Calendar, Settings } from "lucide-react";
import { Link } from "wouter";

const incomeTypeLabels: Record<string, string> = {
  salaire: "Salaire",
  freelance: "Freelance",
  investissement: "Investissement",
  remboursement: "Remboursement",
  autre: "Autre",
};

export default function Income() {
  const { year: currentYear, month: currentMonth } = getCurrentMonth();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [showAllIncome, setShowAllIncome] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Query for specific month income
  const { data: monthlyIncome, isLoading: isLoadingMonthly } = useQuery<Income[]>({
    queryKey: [`/api/income/${selectedYear}/${selectedMonth}`],
    enabled: !showAllIncome,
  });

  // Query for all income
  const { data: allIncome, isLoading: isLoadingAll } = useQuery<Income[]>({
    queryKey: ["/api/income"],
    enabled: showAllIncome,
  });

  const income = showAllIncome ? allIncome : monthlyIncome;
  const isLoading = showAllIncome ? isLoadingAll : isLoadingMonthly;

  const deleteIncomeMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/income/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/income"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      toast({
        title: "Revenu supprimé",
        description: "Le revenu a été supprimé avec succès.",
      });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible de supprimer le revenu.",
        variant: "destructive",
      });
    },
  });

  const handleDelete = (id: number) => {
    if (confirm("Êtes-vous sûr de vouloir supprimer ce revenu ?")) {
      deleteIncomeMutation.mutate(id);
    }
  };

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-64"></div>
          <div className="h-64 bg-gray-200 rounded-xl"></div>
          <div className="h-96 bg-gray-200 rounded-xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Gestion des Revenus</h2>
          <p className="text-gray-600 mt-2">Enregistrez vos revenus reçus</p>
        </div>
        <Link href="/income-types">
          <Button variant="outline" className="gap-2">
            <Settings className="h-4 w-4" />
            Gérer les types
          </Button>
        </Link>
      </div>

      <IncomeForm />

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              {showAllIncome ? "Tous les Revenus" : `Revenus de ${getMonthName(selectedMonth)} ${selectedYear}`}
            </CardTitle>
            
            <div className="flex flex-col sm:flex-row gap-2">
              <Button
                variant={showAllIncome ? "default" : "outline"}
                size="sm"
                onClick={() => setShowAllIncome(true)}
              >
                Tous les revenus
              </Button>
              <Button
                variant={!showAllIncome ? "default" : "outline"}
                size="sm"
                onClick={() => setShowAllIncome(false)}
              >
                Par mois
              </Button>
              <ExcelExport type="income" variant="outline" size="sm" className="text-xs sm:text-sm" />
            </div>
          </div>
          
          {!showAllIncome && (
            <div className="flex flex-col sm:flex-row gap-2 mt-4">
              <Select value={selectedYear.toString()} onValueChange={(value) => setSelectedYear(parseInt(value))}>
                <SelectTrigger className="w-full sm:w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[2024, 2025, 2026].map((year) => (
                    <SelectItem key={year} value={year.toString()}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Select value={selectedMonth.toString()} onValueChange={(value) => setSelectedMonth(parseInt(value))}>
                <SelectTrigger className="w-full sm:w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((month) => (
                    <SelectItem key={month} value={month.toString()}>
                      {getMonthName(month)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </CardHeader>
        <CardContent>
          {!income || income.length === 0 ? (
            <p className="text-gray-500 text-center py-8">
              {showAllIncome ? "Aucun revenu enregistré" : `Aucun revenu en ${getMonthName(selectedMonth)} ${selectedYear}`}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Date</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Description</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Type</th>
                    <th className="text-right py-3 px-4 font-medium text-gray-600">Montant</th>
                    <th className="text-center py-3 px-4 font-medium text-gray-600">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {income.map((incomeItem) => (
                    <tr key={incomeItem.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 text-gray-700">
                        {formatDate(incomeItem.date)}
                      </td>
                      <td className="py-3 px-4 text-gray-900">{incomeItem.description || "-"}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">
                          {incomeTypeLabels[incomeItem.type] || incomeItem.type}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-medium text-success">
                        {formatCurrency(parseFloat(incomeItem.amount))}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center space-x-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-gray-500 hover:text-primary"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-gray-500 hover:text-destructive"
                            onClick={() => handleDelete(incomeItem.id)}
                            disabled={deleteIncomeMutation.isPending}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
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
