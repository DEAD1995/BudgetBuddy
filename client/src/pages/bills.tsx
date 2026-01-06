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

  const getMonthName = (month: number) => {
    const date = new Date(2000, month - 1);
    return date.toLocaleString('fr-FR', { month: 'long' });
  };

  const totalBills = bills?.reduce((sum, bill) => sum + Number(bill.amount), 0) || 0;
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
    <div className="space-y-6 w-full overflow-hidden pb-10">
      <div className="flex flex-col space-y-4 sm:flex-row sm:justify-between sm:items-center sm:space-y-0">
        <div>
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900">Gestion des Factures</h2>
          <p className="text-gray-600 mt-1 text-sm sm:text-base">Suivez vos factures récurrentes et ponctuelles</p>
        </div>
        <div className="flex flex-wrap gap-2 sm:gap-3">
          <Link href="/bill-types">
            <Button 
              variant="outline"
              size="sm"
              className="border-gray-200 text-gray-600 hover:bg-gray-50 text-xs sm:text-sm"
            >
              <Settings className="mr-2 h-4 w-4" />
              Gérer les Types
            </Button>
          </Link>
          <Link href="/bill-forecasts">
            <Button 
              size="sm"
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white text-xs sm:text-sm"
            >
              <Target className="mr-2 h-4 w-4" />
              Prévisions
            </Button>
          </Link>
          <ExcelImport />
          <ExcelExport type="bills" variant="outline" size="sm" className="text-xs sm:text-sm" />
        </div>
      </div>

      {/* Add Bill Section */}
      <BillForm />

      <div className="space-y-6">
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Résumé des Factures - {getMonthName(selectedMonth)} {selectedYear}</h2>
        
        {/* Centered Total Card */}
        <div className="flex justify-center">
          <Card className="w-full max-w-md bg-red-50/30 border-red-100 shadow-sm">
            <CardContent className="p-8 text-center flex flex-col items-center">
              <p className="text-sm sm:text-base font-semibold text-gray-600 mb-3">Total des factures</p>
              <p className="text-3xl sm:text-4xl font-bold text-red-600 mb-3">{formatCurrency(totalBills)}</p>
              <p className="text-xs sm:text-sm text-gray-500 font-medium">{bills?.length || 0} facture(s) ce mois-ci</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters and List */}
        <Card className="border-gray-100 shadow-sm">
          <CardHeader className="pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <CardTitle className="text-lg font-bold">Liste des Factures</CardTitle>
              <div className="flex gap-2 w-full sm:w-auto">
                <Select value={String(selectedYear)} onValueChange={(value) => setSelectedYear(Number(value))}>
                  <SelectTrigger className="w-full sm:w-[120px] bg-white border-gray-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="2024">2024</SelectItem>
                    <SelectItem value="2025">2025</SelectItem>
                    <SelectItem value="2026">2026</SelectItem>
                  </SelectContent>
                </Select>
                
                <Select value={String(selectedMonth)} onValueChange={(value) => setSelectedMonth(Number(value))}>
                  <SelectTrigger className="w-full sm:w-[150px] bg-white border-gray-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 12 }, (_, i) => (
                      <SelectItem key={i + 1} value={String(i + 1)}>
                        {getMonthName(i + 1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {!bills || bills.length === 0 ? (
              <p className="text-gray-500 text-center py-12">Aucune facture pour {getMonthName(selectedMonth)} {selectedYear}</p>
            ) : (
              <>
              {/* Mobile Cards View */}
              <div className="block sm:hidden space-y-3">
                {bills.map((bill) => (
                  <div key={bill.id} className="border border-gray-100 rounded-lg p-4 bg-white shadow-sm">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex-1">
                        <p className="font-bold text-gray-900 text-sm">{bill.description || bill.type}</p>
                        <p className="text-[10px] text-gray-500 font-medium">{formatDate(bill.date)}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-red-600 text-sm">
                          {formatCurrency(Number(bill.amount))}
                        </p>
                      </div>
                    </div>
                    <div className="flex justify-between items-center mt-3 pt-3 border-t border-gray-50">
                      <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-[10px] font-bold uppercase tracking-wider">
                        {bill.type}
                      </span>
                      <div className="flex space-x-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-gray-400 hover:text-blue-500"
                          onClick={() => handleEdit(bill)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-gray-400 hover:text-red-500"
                          onClick={() => handleDelete(bill.id)}
                          disabled={deleteBillMutation.isPending}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table View */}
              <div className="hidden sm:block w-full">
                <div className="min-w-full inline-block align-middle">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-100 text-left">
                        <th className="py-4 px-2 font-bold text-[10px] md:text-xs text-gray-500 uppercase tracking-wider">Date</th>
                        <th className="py-4 px-2 font-bold text-[10px] md:text-xs text-gray-500 uppercase tracking-wider">Description</th>
                        <th className="py-4 px-2 font-bold text-[10px] md:text-xs text-gray-500 uppercase tracking-wider">Type</th>
                        <th className="py-4 px-2 font-bold text-[10px] md:text-xs text-gray-500 uppercase tracking-wider text-right">Montant</th>
                        <th className="py-4 px-2 font-bold text-[10px] md:text-xs text-gray-500 uppercase tracking-wider text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {bills.map((bill) => (
                        <tr key={bill.id} className="hover:bg-gray-50 transition-colors">
                          <td className="py-4 px-2 text-[11px] md:text-sm text-gray-600 font-medium whitespace-nowrap">
                            {formatDate(bill.date)}
                          </td>
                          <td className="py-4 px-2 text-[11px] md:text-sm text-gray-900 font-bold max-w-[100px] md:max-w-xs truncate">
                            {bill.description || bill.type}
                          </td>
                          <td className="py-4 px-2">
                            <span className="px-1.5 py-0.5 bg-gray-100 text-gray-600 rounded text-[9px] md:text-[10px] font-bold uppercase tracking-wider">
                              {bill.type}
                            </span>
                          </td>
                          <td className="py-4 px-2 text-right font-bold text-red-600 text-[11px] md:text-sm whitespace-nowrap">
                            {formatCurrency(Number(bill.amount))}
                          </td>
                          <td className="py-4 px-2">
                            <div className="flex items-center justify-center space-x-0.5 md:space-x-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 md:h-8 md:w-8 text-gray-400 hover:text-blue-500"
                                onClick={() => handleEdit(bill)}
                              >
                                <Edit className="h-3.5 w-3.5 md:h-4 md:w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 md:h-8 md:w-8 text-gray-400 hover:text-red-500"
                                onClick={() => handleDelete(bill.id)}
                                disabled={deleteBillMutation.isPending}
                              >
                                <Trash2 className="h-3.5 w-3.5 md:h-4 md:w-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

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
