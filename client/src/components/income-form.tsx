import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { insertIncomeSchema, type InsertIncome, type IncomeType } from "@shared/schema";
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

interface IncomeFormProps {
  onSuccess?: () => void;
}

export function IncomeForm({ onSuccess }: IncomeFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: incomeTypes } = useQuery<IncomeType[]>({
    queryKey: ["/api/income-types"],
  });

  const form = useForm<InsertIncome>({
    resolver: zodResolver(insertIncomeSchema),
    defaultValues: {
      date: getTodayDateString(),
      amount: "",
      description: "",
      type: "",
    },
  });

  const createIncomeMutation = useMutation({
    mutationFn: async (data: InsertIncome) => {
      const response = await apiRequest("POST", "/api/income", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/income"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      form.reset({
        date: getTodayDateString(),
        amount: "",
        description: "",
        type: "",
      });
      toast({
        title: "Revenu ajouté",
        description: "Le revenu a été enregistré avec succès.",
      });
      onSuccess?.();
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible d'ajouter le revenu.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertIncome) => {
    console.log("Form data:", data);
    console.log("Form errors:", form.formState.errors);
    createIncomeMutation.mutate(data);
  };

  return (
    <div className="bg-white rounded-xl shadow-md p-6 mb-8">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Ajouter un Revenu</h3>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <FormField
            control={form.control}
            name="date"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Date de Réception</FormLabel>
                <FormControl>
                  <Input 
                    type="date" 
                    max={getMaxDateString()}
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
                <FormLabel>Montant (FCFA)</FormLabel>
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
            name="type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Type de Revenu</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner..." />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {incomeTypes?.map((type) => (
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

          <div className="flex items-end">
            <Button 
              type="submit" 
              className="w-full bg-success hover:bg-green-700"
              disabled={createIncomeMutation.isPending}
            >
              {createIncomeMutation.isPending ? "Ajout..." : "Ajouter"}
            </Button>
          </div>

          <div className="md:col-span-2 lg:col-span-4">
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="Description du revenu..."
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </form>
      </Form>
    </div>
  );
}
