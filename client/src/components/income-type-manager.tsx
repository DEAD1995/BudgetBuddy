import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { insertIncomeTypeSchema, type InsertIncomeType, type IncomeType } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Trash2, Edit, Plus } from "lucide-react";

export function IncomeTypeManager() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [editingType, setEditingType] = useState<IncomeType | null>(null);

  const { data: types, isLoading } = useQuery<IncomeType[]>({
    queryKey: ["/api/income-types"],
  });

  const form = useForm<InsertIncomeType>({
    resolver: zodResolver(insertIncomeTypeSchema),
    defaultValues: {
      name: "",
    },
  });

  const createTypeMutation = useMutation({
    mutationFn: async (data: InsertIncomeType) => {
      const response = await apiRequest("POST", "/api/income-types", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/income-types"] });
      form.reset();
      toast({
        title: "Type de revenu ajouté",
        description: "Le nouveau type de revenu a été ajouté avec succès.",
      });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible d'ajouter le type de revenu.",
        variant: "destructive",
      });
    },
  });

  const updateTypeMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<InsertIncomeType> }) => {
      const response = await apiRequest("PUT", `/api/income-types/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/income-types"] });
      setEditingType(null);
      toast({
        title: "Type de revenu modifié",
        description: "Le type de revenu a été modifié avec succès.",
      });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible de modifier le type de revenu.",
        variant: "destructive",
      });
    },
  });

  const deleteTypeMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/income-types/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/income-types"] });
      toast({
        title: "Type de revenu supprimé",
        description: "Le type de revenu a été supprimé avec succès.",
      });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible de supprimer ce type de revenu.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertIncomeType) => {
    createTypeMutation.mutate(data);
  };

  const handleEdit = (type: IncomeType) => {
    setEditingType(type);
  };

  const handleUpdate = (updatedName: string) => {
    if (editingType) {
      updateTypeMutation.mutate({
        id: editingType.id,
        data: { name: updatedName }
      });
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Êtes-vous sûr de vouloir supprimer ce type de revenu ?")) {
      deleteTypeMutation.mutate(id);
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="space-y-2">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-8 bg-gray-200 rounded"></div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Plus className="h-5 w-5" />
          Gestion des Types de Revenus
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mb-6">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nouveau type de revenu</FormLabel>
                  <div className="flex gap-2">
                    <FormControl>
                      <Input 
                        placeholder="Nom du type de revenu..."
                        {...field}
                      />
                    </FormControl>
                    <Button 
                      type="submit" 
                      disabled={createTypeMutation.isPending}
                      className="shrink-0"
                    >
                      {createTypeMutation.isPending ? "Ajout..." : "Ajouter"}
                    </Button>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
          </form>
        </Form>

        <div className="space-y-2">
          <h4 className="font-medium text-gray-900">Types existants :</h4>
          {types?.map((type) => (
            <div key={type.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              {editingType?.id === type.id ? (
                <EditTypeForm
                  type={type}
                  onSave={handleUpdate}
                  onCancel={() => setEditingType(null)}
                  isLoading={updateTypeMutation.isPending}
                />
              ) : (
                <>
                  <span className="font-medium capitalize">{type.name}</span>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEdit(type)}
                      className="h-8 w-8 p-0"
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    {type.isDefault !== "true" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(type.id)}
                        className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                        disabled={deleteTypeMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function EditTypeForm({
  type,
  onSave,
  onCancel,
  isLoading
}: {
  type: IncomeType;
  onSave: (name: string) => void;
  onCancel: () => void;
  isLoading: boolean;
}) {
  const [name, setName] = useState(type.name);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onSave(name.trim());
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2 w-full">
      <Input
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="flex-1"
        autoFocus
      />
      <Button type="submit" size="sm" disabled={isLoading}>
        {isLoading ? "..." : "OK"}
      </Button>
      <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
        Annuler
      </Button>
    </form>
  );
}