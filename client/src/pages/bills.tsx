import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getCurrentMonth, formatCurrency, formatDate } from "@/lib/utils";
import { type Bill } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { BillForm } from "@/components/bill-form";
import { ExcelImport } from "@/components/excel-import";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Edit, Trash2, Target, Settings } from "lucide-react";
import { Link } from "wouter";

export default function Bills() {
  const { year: currentYear, month: currentMonth } = getCurrentMonth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);

  const { data: bills, isLoading } = useQuery<Bill[]>({
    queryKey: [`/api/bills/${selectedYear}/${selectedMonth}`],
  });

  const deleteBillMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/bills/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/bills/${selectedYear}/${selectedMonth}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      toast({
        title: "Facture supprimée",
        description: "La facture a été supprimée avec succès.",
      });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible de supprimer la facture.",
        variant: "destructive",
      });
    },
  });

  const handleDelete = (id: number) => {
    if (confirm("Êtes-vous sûr de vouloir supprimer cette facture ?")) {
      deleteBillMutation.mutate(id);
    }
  };

  const totalBills = bills?.reduce((sum, bill) => sum + parseFloat(bill.amount), 0) || 0;
  const recurringBills = bills?.filter(bill => bill.type === 'recurrente') || [];
  const oneTimeBills = bills?.filter(bill => bill.type === 'ponctuelle') || [];
  const totalRecurring = recurringBills.reduce((sum, bill) => sum + parseFloat(bill.amount), 0);
  const totalOneTime = oneTimeBills.reduce((sum, bill) => sum + parseFloat(bill.amount), 0);

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-64"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded-xl"></div>
            ))}
          </div>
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
          <h2 className="text-3xl font-bold text-gray-900">Gestion des Factures</h2>
          <p className="text-gray-600 mt-2">Suivez vos factures récurrentes et ponctuelles</p>
        </div>
        <ExcelImport />
      </div>

      {/* Bills Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Factures du Mois</h3>
            <p className="text-3xl font-bold text-destructive">{formatCurrency(totalBills)}</p>
            <p className="text-sm text-gray-500 mt-1">{bills?.length || 0} factures payées</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Factures Récurrentes</h3>
            <p className="text-3xl font-bold text-warning">{formatCurrency(totalRecurring)}</p>
            <p className="text-sm text-gray-500 mt-1">{recurringBills.length} factures mensuelles</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Factures Ponctuelles</h3>
            <p className="text-3xl font-bold text-primary">{formatCurrency(totalOneTime)}</p>
            <p className="text-sm text-gray-500 mt-1">{oneTimeBills.length} factures exceptionnelles</p>
          </CardContent>
        </Card>
      </div>

      <BillForm />

      {/* Boutons d'action */}
      <div className="mb-6 flex justify-center gap-4">
        <Link href="/bill-forecasts">
          <Button 
            className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-6 py-3 text-lg font-medium shadow-lg hover:shadow-xl transition-all duration-300"
          >
            <Target className="mr-2 h-5 w-5" />
            Prévisions de Factures
          </Button>
        </Link>
        <Link href="/bill-types">
          <Button 
            variant="outline"
            className="border-purple-600 text-purple-600 hover:bg-purple-50 px-6 py-3 text-lg font-medium shadow-lg hover:shadow-xl transition-all duration-300"
          >
            <Settings className="mr-2 h-5 w-5" />
            Gérer les Types
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Factures de {selectedMonth}/{selectedYear}</CardTitle>
            <div className="flex items-center space-x-4">
              <Select value={String(selectedYear)} onValueChange={(value) => setSelectedYear(Number(value))}>
                <SelectTrigger className="w-24">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="2024">2024</SelectItem>
                  <SelectItem value="2025">2025</SelectItem>
                  <SelectItem value="2026">2026</SelectItem>
                </SelectContent>
              </Select>
              
              <Select value={String(selectedMonth)} onValueChange={(value) => setSelectedMonth(Number(value))}>
                <SelectTrigger className="w-32">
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
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {!bills || bills.length === 0 ? (
            <p className="text-gray-500 text-center py-8">Aucune facture pour {selectedMonth}/{selectedYear}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Date Paiement</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Description</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Type</th>
                    <th className="text-right py-3 px-4 font-medium text-gray-600">Montant</th>
                    <th className="text-center py-3 px-4 font-medium text-gray-600">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {bills.map((bill) => (
                    <tr key={bill.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 text-gray-700">
                        {formatDate(bill.date)}
                      </td>
                      <td className="py-3 px-4 text-gray-900">{bill.description}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded-full text-xs font-medium">
                          {bill.type === 'recurrente' ? 'Récurrente' : 'Ponctuelle'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-medium text-destructive">
                        {formatCurrency(parseFloat(bill.amount))}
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
                            onClick={() => handleDelete(bill.id)}
                            disabled={deleteBillMutation.isPending}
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
