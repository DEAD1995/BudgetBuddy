import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { insertBillSchema, type InsertBill, type BillType } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { getTodayDateString, getMaxDateString } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

export function BillForm() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Récupérer les types de factures depuis la base de données
  const { data: billTypes } = useQuery<BillType[]>({
    queryKey: ["/api/bill-types"],
  });

  const form = useForm<InsertBill>({
    resolver: zodResolver(insertBillSchema),
    defaultValues: {
      date: getTodayDateString(),
      amount: "",
      description: "",
      type: "",
    },
  });

  const createBillMutation = useMutation({
    mutationFn: async (data: InsertBill) => {
      const response = await apiRequest("POST", "/api/bills", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bills"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      form.reset({
        date: getTodayDateString(),
        amount: "",
        description: "",
        type: "",
      });
      toast({
        title: "Facture ajoutée",
        description: "La facture a été enregistrée avec succès.",
      });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible d'ajouter la facture.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertBill) => {
    createBillMutation.mutate(data);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-6 mb-6">
      <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-6">Ajouter une Facture</h3>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-gray-700 font-semibold">Date de la Facture</FormLabel>
                  <FormControl>
                    <Input 
                      type="date" 
                      max={getMaxDateString()}
                      className="bg-gray-50/50 border-gray-200 focus:bg-white transition-all"
                      {...field} 
                    />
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
                  <FormLabel className="text-gray-700 font-semibold">Montant (FCFA)</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      step="0.01" 
                      placeholder="0.00"
                      className="bg-gray-50/50 border-gray-200 focus:bg-white transition-all"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-gray-700 font-semibold">Type de Facture</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="bg-gray-50/50 border-gray-200 focus:bg-white transition-all">
                        <SelectValue placeholder="Sélectionner..." />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {billTypes?.map((type) => (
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
          </div>

          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-end">
            <div className="flex-1 w-full">
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-gray-700 font-semibold">Description (optionnel)</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Description de la facture (optionnel)..."
                        className="bg-gray-50/50 border-gray-200 focus:bg-white transition-all"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <Button 
              type="submit" 
              className="w-full sm:w-auto bg-blue-500 hover:bg-blue-600 text-white px-8 h-10 shadow-sm transition-all"
              disabled={createBillMutation.isPending}
            >
              {createBillMutation.isPending ? "..." : ""}
              <div className="w-5 h-5 bg-white/20 rounded-full flex items-center justify-center">
                <span className="text-white">+</span>
              </div>
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
