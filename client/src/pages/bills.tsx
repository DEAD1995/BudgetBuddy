import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getCurrentMonth, formatCurrency, formatDate } from "@/lib/utils";
import { type Bill } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { BillForm } from "@/components/bill-form";
import { ExcelImport } from "@/components/excel-import";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Edit, Trash2 } from "lucide-react";

export default function Bills() {
  const { year, month } = getCurrentMonth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: bills, isLoading } = useQuery<Bill[]>({
    queryKey: [`/api/bills/${year}/${month}`],
  });

  const deleteBillMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/bills/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bills"] });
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

      <Card>
        <CardHeader>
          <CardTitle>Factures Payées ce Mois</CardTitle>
        </CardHeader>
        <CardContent>
          {!bills || bills.length === 0 ? (
            <p className="text-gray-500 text-center py-8">Aucune facture ce mois-ci</p>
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
