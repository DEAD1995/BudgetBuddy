import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getCurrentMonth, formatCurrency, formatDate } from "@/lib/utils";
import { type Income } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { IncomeForm } from "@/components/income-form";
import { IncomeTypeManager } from "@/components/income-type-manager";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Edit, Trash2, Plus, X } from "lucide-react";

const incomeTypeLabels: Record<string, string> = {
  salaire: "Salaire",
  freelance: "Freelance",
  investissement: "Investissement",
  remboursement: "Remboursement",
  autre: "Autre",
};

export default function Income() {
  const { year, month } = getCurrentMonth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showIncomeForm, setShowIncomeForm] = useState(false);

  const { data: income, isLoading } = useQuery<Income[]>({
    queryKey: [`/api/income/${year}/${month}`],
  });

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
        <Button 
          onClick={() => setShowIncomeForm(!showIncomeForm)}
          className="bg-success hover:bg-green-700 text-white"
        >
          {showIncomeForm ? (
            <>
              <X className="h-4 w-4 mr-2" />
              Fermer
            </>
          ) : (
            <>
              <Plus className="h-4 w-4 mr-2" />
              Ajouter un Revenu
            </>
          )}
        </Button>
      </div>

      {showIncomeForm && (
        <div className="mb-8">
          <IncomeForm onSuccess={() => setShowIncomeForm(false)} />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <IncomeTypeManager />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Revenus du Mois</CardTitle>
        </CardHeader>
        <CardContent>
          {!income || income.length === 0 ? (
            <p className="text-gray-500 text-center py-8">Aucun revenu ce mois-ci</p>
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
                      <td className="py-3 px-4 text-gray-900">{incomeItem.description}</td>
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
