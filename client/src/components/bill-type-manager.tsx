import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type BillType, type InsertBillType, insertBillTypeSchema } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Edit, Trash2, Plus, Tag } from "lucide-react";

export function BillTypeManager() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [editingType, setEditingType] = useState<BillType | null>(null);
  const [isAddingType, setIsAddingType] = useState(false);

  const { data: billTypes, isLoading } = useQuery<BillType[]>({
    queryKey: ["/api/bill-types"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: InsertBillType) => {
      return await apiRequest("POST", "/api/bill-types", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bill-types"] });
      toast({
        title: "Type de facture créé",
        description: "Le nouveau type de facture a été ajouté avec succès.",
      });
      setIsAddingType(false);
      reset();
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible de créer le type de facture.",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<InsertBillType> }) => {
      return await apiRequest("PUT", `/api/bill-types/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bill-types"] });
      toast({
        title: "Type de facture modifié",
        description: "Le type de facture a été mis à jour avec succès.",
      });
      setEditingType(null);
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible de modifier le type de facture.",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/bill-types/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bill-types"] });
      toast({
        title: "Type de facture supprimé",
        description: "Le type de facture a été supprimé avec succès.",
      });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible de supprimer ce type de facture.",
        variant: "destructive",
      });
    },
  });

  const form = useForm<InsertBillType>({
    resolver: zodResolver(insertBillTypeSchema),
    defaultValues: {
      name: "",
      isDefault: "false",
    },
  });

  const { register, handleSubmit, reset, formState: { errors } } = form;

  const onSubmit = (data: InsertBillType) => {
    createMutation.mutate(data);
  };

  const handleEdit = (type: BillType) => {
    setEditingType(type);
  };

  const handleDelete = (id: number) => {
    if (confirm("Êtes-vous sûr de vouloir supprimer ce type de facture ?")) {
      deleteMutation.mutate(id);
    }
  };

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-8 bg-gray-200 rounded w-64"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-24 bg-gray-200 rounded"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Tag className="h-5 w-5 text-purple-600" />
          <h3 className="text-lg font-semibold">Types de Factures</h3>
        </div>
        <Button
          onClick={() => setIsAddingType(!isAddingType)}
          className="bg-purple-600 hover:bg-purple-700"
          size="sm"
        >
          <Plus className="h-4 w-4 mr-1" />
          Ajouter un type
        </Button>
      </div>

      {isAddingType && (
        <Card>
          <CardHeader>
            <CardTitle>Nouveau Type de Facture</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <Label htmlFor="name">Nom du type</Label>
                <Input
                  id="name"
                  {...register("name")}
                  placeholder="Ex: electricite, gaz, eau..."
                  className={errors.name ? "border-red-500" : ""}
                />
                {errors.name && (
                  <p className="text-sm text-red-500 mt-1">{errors.name.message}</p>
                )}
              </div>
              <div className="flex gap-2">
                <Button 
                  type="submit" 
                  disabled={createMutation.isPending}
                  size="sm"
                >
                  {createMutation.isPending ? "Ajout..." : "Ajouter"}
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => {
                    setIsAddingType(false);
                    reset();
                  }}
                  size="sm"
                >
                  Annuler
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {billTypes?.map((type) => (
          <Card key={type.id} className="hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h4 className="font-medium capitalize">{type.name}</h4>
                    {type.isDefault === "true" && (
                      <Badge variant="secondary" className="text-xs">
                        Par défaut
                      </Badge>
                    )}
                  </div>
                </div>
                {type.isDefault !== "true" && (
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-gray-500 hover:text-purple-600"
                      onClick={() => handleEdit(type)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-gray-500 hover:text-red-600"
                      onClick={() => handleDelete(type.id)}
                      disabled={deleteMutation.isPending}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {editingType && (
        <EditTypeForm
          type={editingType}
          onSave={(data) => {
            updateMutation.mutate({ id: editingType.id, data });
          }}
          onCancel={() => setEditingType(null)}
          isLoading={updateMutation.isPending}
        />
      )}
    </div>
  );
}

function EditTypeForm({
  type,
  onSave,
  onCancel,
  isLoading,
}: {
  type: BillType;
  onSave: (data: Partial<InsertBillType>) => void;
  onCancel: () => void;
  isLoading: boolean;
}) {
  const [name, setName] = useState(type.name);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onSave({ name: name.trim() });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Modifier le Type de Facture</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="edit-name">Nom du type</Label>
            <Input
              id="edit-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nom du type de facture"
            />
          </div>
          <div className="flex gap-2">
            <Button 
              type="submit" 
              disabled={isLoading || !name.trim()}
              size="sm"
            >
              {isLoading ? "Modification..." : "Modifier"}
            </Button>
            <Button 
              type="button" 
              variant="outline" 
              onClick={onCancel}
              size="sm"
            >
              Annuler
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}