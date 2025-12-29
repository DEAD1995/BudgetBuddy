import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getCurrentMonth, formatCurrency, formatDate, getTodayDateString } from "@/lib/utils";
import { type Bill, type BillType, insertBillSchema, type InsertBill } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { BillForm } from "@/components/bill-form";
import { ExcelImport } from "@/components/excel-import";
import { ExcelExport } from "@/components/excel-export";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Edit, Trash2, Target, Settings } from "lucide-react";
import { Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

export default function Bills() {
  const { year: currentYear, month: currentMonth } = getCurrentMonth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [editingBill, setEditingBill] = useState<Bill | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  const { data: bills, isLoading } = useQuery<Bill[]>({
    queryKey: [`/api/bills/${selectedYear}/${selectedMonth}`],
  });

  // Récupérer les types de factures pour le formulaire d'édition
  const { data: billTypes } = useQuery<BillType[]>({
    queryKey: ["/api/bill-types"],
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

  const updateBillMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: InsertBill }) => {
      const response = await apiRequest("PUT", `/api/bills/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/bills/${selectedYear}/${selectedMonth}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      setEditingBill(null);
      setIsEditDialogOpen(false);
      toast({
        title: "Facture modifiée",
        description: "La facture a été modifiée avec succès.",
      });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible de modifier la facture.",
        variant: "destructive",
      });
    },
  });

  const handleDelete = (id: number) => {
    if (confirm("Êtes-vous sûr de vouloir supprimer cette facture ?")) {
      deleteBillMutation.mutate(id);
    }
  };

  const handleEdit = (bill: Bill) => {
    setEditingBill(bill);
    setIsEditDialogOpen(true);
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
    <div className="space-y-4 sm:space-y-6 w-full overflow-hidden">
      <div className="flex flex-col space-y-4 sm:flex-row sm:justify-between sm:items-start sm:space-y-0">
        <div>
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900">Gestion des Factures</h2>
          <p className="text-gray-600 mt-2 text-sm sm:text-base">Suivez vos factures récurrentes et ponctuelles</p>
        </div>
        <div className="flex flex-wrap gap-2 sm:gap-3">
          <Link href="/bill-types">
            <Button 
              variant="outline"
              size="sm"
              className="border-purple-600 text-purple-600 hover:bg-purple-50 text-xs sm:text-sm"
            >
              <Settings className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">Gérer les</span> Types
            </Button>
          </Link>
          <Link href="/bill-forecasts">
            <Button 
              size="sm"
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white text-xs sm:text-sm"
            >
              <Target className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" />
              Prévisions
            </Button>
          </Link>
          <ExcelImport />
          <ExcelExport type="bills" variant="outline" size="sm" className="text-xs sm:text-sm" />
        </div>
      </div>

      {/* Bills Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        <Card>
          <CardContent className="p-4 sm:p-6">
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">Factures du Mois</h3>
            <p className="text-2xl sm:text-3xl font-bold text-destructive">{formatCurrency(totalBills)}</p>
            <p className="text-sm text-gray-500 mt-1">{bills?.length || 0} factures payées</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 sm:p-6">
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">Factures Récurrentes</h3>
            <p className="text-2xl sm:text-3xl font-bold text-warning">{formatCurrency(totalRecurring)}</p>
            <p className="text-sm text-gray-500 mt-1">{recurringBills.length} factures mensuelles</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 sm:p-6">
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2">Factures Ponctuelles</h3>
            <p className="text-2xl sm:text-3xl font-bold text-primary">{formatCurrency(totalOneTime)}</p>
            <p className="text-sm text-gray-500 mt-1">{oneTimeBills.length} factures exceptionnelles</p>
          </CardContent>
        </Card>
      </div>

      <BillForm />

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col space-y-4">
            <CardTitle className="text-lg sm:text-xl">Factures de {selectedMonth}/{selectedYear}</CardTitle>
            <div className="grid grid-cols-2 gap-2 sm:gap-3">
              <Select value={String(selectedYear)} onValueChange={(value) => setSelectedYear(Number(value))}>
                <SelectTrigger className="w-full min-w-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="2024">2024</SelectItem>
                  <SelectItem value="2025">2025</SelectItem>
                  <SelectItem value="2026">2026</SelectItem>
                </SelectContent>
              </Select>
              
              <Select value={String(selectedMonth)} onValueChange={(value) => setSelectedMonth(Number(value))}>
                <SelectTrigger className="w-full min-w-0">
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
            <>
            {/* Mobile Cards View */}
            <div className="block sm:hidden space-y-3">
              {bills.map((bill) => (
                <div key={bill.id} className="border border-gray-200 rounded-lg p-4 bg-white">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 text-sm">{bill.description}</p>
                      <p className="text-xs text-gray-500">{formatDate(bill.date)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-destructive text-sm">
                        {formatCurrency(parseFloat(bill.amount))}
                      </p>
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded-full text-xs font-medium">
                      {bill.type === 'recurrente' ? 'Récurrente' : 'Ponctuelle'}
                    </span>
                    <div className="flex space-x-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-gray-500 hover:text-primary"
                        onClick={() => handleEdit(bill)}
                      >
                        <Edit className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-gray-500 hover:text-destructive"
                        onClick={() => handleDelete(bill.id)}
                        disabled={deleteBillMutation.isPending}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table View */}
            <div className="hidden sm:block overflow-x-auto">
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
                            onClick={() => handleEdit(bill)}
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
            </>
          )}
        </CardContent>
      </Card>

      {/* Dialog pour modifier une facture */}
      <EditBillDialog
        isOpen={isEditDialogOpen}
        onClose={() => {
          setIsEditDialogOpen(false);
          setEditingBill(null);
        }}
        bill={editingBill}
        billTypes={billTypes || []}
        onUpdate={updateBillMutation.mutate}
        isUpdating={updateBillMutation.isPending}
      />
    </div>
  );
}

// Composant pour le dialog d'édition
function EditBillDialog({
  isOpen,
  onClose,
  bill,
  billTypes,
  onUpdate,
  isUpdating,
}: {
  isOpen: boolean;
  onClose: () => void;
  bill: Bill | null;
  billTypes: BillType[];
  onUpdate: (data: { id: number; data: InsertBill }) => void;
  isUpdating: boolean;
}) {
  const form = useForm<InsertBill>({
    resolver: zodResolver(insertBillSchema),
    defaultValues: {
      date: bill?.date || getTodayDateString(),
      amount: bill?.amount || "",
      description: bill?.description || "",
      type: bill?.type || "",
    },
  });

  // Réinitialiser le formulaire quand la facture change
  useEffect(() => {
    if (bill) {
      form.reset({
        date: bill.date,
        amount: bill.amount,
        description: bill.description,
        type: bill.type,
      });
    }
  }, [bill, form]);

  const onSubmit = (data: InsertBill) => {
    if (bill) {
      onUpdate({ id: bill.id, data });
    }
  };

  if (!bill) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Modifier la Facture</DialogTitle>
          <DialogDescription>
            Mettez à jour les détails de votre facture
          </DialogDescription>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type de Facture</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionner..." />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {billTypes.map((type) => (
                        <SelectItem key={type.id} value={type.name}>
                          {type.name.charAt(0).toUpperCase() + type.name.slice(1)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Date de Paiement</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Montant Payé (FCFA)</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      step="0.01" 
                      placeholder="0.00"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="Description de la facture"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={onClose} type="button">
                Annuler
              </Button>
              <Button 
                type="submit" 
                disabled={isUpdating}
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white"
              >
                {isUpdating ? "Modification..." : "Modifier"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
