import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Plus, Trash2, TestTube2, Smartphone, Wifi, WifiOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { insertWalletConnectionSchema, type InsertWalletConnection } from "@shared/schema";
import { z } from "zod";

interface WalletConnection {
  id: number;
  provider: string;
  phoneNumber: string;
  isActive: boolean;
  lastSyncAt?: string | Date;
  createdAt: string | Date;
}

interface TransactionSuggestion {
  transactionId: number;
  suggestedType: 'expense' | 'income';
  suggestedCategory: string;
  amount: number;
  description: string;
  date: string | Date;
  provider: string;
  confidence: number;
}

interface SyncResult {
  success: boolean;
  processedTransactions: number;
  createdExpenses: number;
  createdIncomes: number;
  errors: string[];
}

// Schema pour la validation du formulaire de connexion
const walletFormSchema = insertWalletConnectionSchema.extend({
  apiKey: z.string().min(1, "La clé API est requise"),
});

export default function WalletsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  
  // Formulaire avec validation Zod
  const form = useForm<z.infer<typeof walletFormSchema>>({
    resolver: zodResolver(walletFormSchema),
    defaultValues: {
      provider: '',
      phoneNumber: '',
      apiKey: '',
      isActive: true,
    },
  });

  // Requêtes
  const { data: connections = [], isLoading: connectionsLoading, error: connectionsError } = useQuery<WalletConnection[]>({
    queryKey: ["/api/wallets/connections"],
  });

  const { data: suggestions = [], isLoading: suggestionsLoading, error: suggestionsError } = useQuery<TransactionSuggestion[]>({
    queryKey: ["/api/wallets/transactions/suggestions"],
  });

  const { data: unimportedTransactions = [], isLoading: unimportedLoading, error: unimportedError } = useQuery({
    queryKey: ["/api/wallets/transactions/unimported"],
  });

  // Mutations
  const createConnectionMutation = useMutation({
    mutationFn: async (data: z.infer<typeof walletFormSchema>) => {
      return await apiRequest("POST", "/api/wallets/connections", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/wallets/connections"] });
      setIsAddDialogOpen(false);
      form.reset();
      toast({
        title: "Connexion créée",
        description: "Votre portefeuille a été connecté avec succès.",
      });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible de créer la connexion au portefeuille.",
        variant: "destructive",
      });
    },
  });

  const deleteConnectionMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("DELETE", `/api/wallets/connections/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/wallets/connections"] });
      toast({
        title: "Connexion supprimée",
        description: "La connexion au portefeuille a été supprimée.",
      });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible de supprimer la connexion.",
        variant: "destructive",
      });
    },
  });

  const toggleConnectionMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) => {
      return await apiRequest("PUT", `/api/wallets/connections/${id}/status`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/wallets/connections"] });
      toast({
        title: "Statut mis à jour",
        description: "Le statut de la connexion a été modifié.",
      });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible de modifier le statut de la connexion.",
        variant: "destructive",
      });
    },
  });

  const testConnectionMutation = useMutation({
    mutationFn: async (id: number): Promise<{ success: boolean; message: string }> => {
      const response = await apiRequest("POST", `/api/wallets/connections/${id}/test`);
      return response.json();
    },
    onSuccess: (result: { success: boolean; message: string }) => {
      toast({
        title: result.success ? "Test réussi" : "Test échoué",
        description: result.message,
        variant: result.success ? "default" : "destructive",
      });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible de tester la connexion.",
        variant: "destructive",
      });
    },
  });

  const syncTransactionsMutation = useMutation({
    mutationFn: async (): Promise<SyncResult> => {
      const response = await apiRequest("POST", "/api/wallets/sync");
      return response.json();
    },
    onSuccess: (result: SyncResult) => {
      queryClient.invalidateQueries({ queryKey: ["/api/wallets/transactions/suggestions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/wallets/transactions/unimported"] });
      queryClient.invalidateQueries({ queryKey: ["/api/expenses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/income"] });
      
      toast({
        title: "Synchronisation terminée",
        description: `${result.processedTransactions} transactions traitées. ${result.createdExpenses} dépenses et ${result.createdIncomes} revenus créés.`,
      });

      if (result.errors.length > 0) {
        toast({
          title: "Avertissements",
          description: result.errors.join(", "),
          variant: "destructive",
        });
      }
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible de synchroniser les transactions.",
        variant: "destructive",
      });
    },
  });

  const handleCreateConnection = (values: z.infer<typeof walletFormSchema>) => {
    createConnectionMutation.mutate(values);
  };

  const getProviderIcon = (provider: string) => {
    return <Smartphone className="h-4 w-4" />;
  };

  const getProviderName = (provider: string) => {
    switch (provider) {
      case 'wave':
        return 'Wave Money';
      case 'orange_money':
        return 'Orange Money';
      default:
        return provider;
    }
  };

  // Gestion des états de chargement et d'erreur
  if (connectionsLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2 text-muted-foreground">Chargement des portefeuilles...</span>
      </div>
    );
  }

  if (connectionsError) {
    return (
      <div className="container mx-auto p-6 max-w-6xl">
        <Alert variant="destructive">
          <AlertDescription>
            Erreur lors du chargement des portefeuilles. Veuillez réessayer plus tard.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Portefeuilles Électroniques</h1>
          <p className="text-muted-foreground">
            Gérez vos connexions Wave Money et Orange Money pour importer automatiquement vos transactions.
          </p>
        </div>
        <div className="flex gap-3">
          <Button 
            onClick={() => syncTransactionsMutation.mutate()} 
            disabled={syncTransactionsMutation.isPending || connections.length === 0}
            variant="outline"
            aria-label="Synchroniser les transactions des portefeuilles"
          >
            {syncTransactionsMutation.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Wifi className="h-4 w-4 mr-2" />
            )}
            Synchroniser
          </Button>
          
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button aria-label="Ouvrir le formulaire d'ajout de portefeuille">
                <Plus className="h-4 w-4 mr-2" />
                Ajouter un Portefeuille
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Connecter un Portefeuille Électronique</DialogTitle>
                <DialogDescription>
                  Ajoutez vos informations de connexion pour Wave Money ou Orange Money.
                </DialogDescription>
              </DialogHeader>
              
              <Form {...form}>
                <form onSubmit={form.handleSubmit(handleCreateConnection)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="provider"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Fournisseur</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Choisir un fournisseur" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="wave">Wave Money</SelectItem>
                            <SelectItem value="orange_money">Orange Money</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="phoneNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Numéro de Téléphone</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="+221 77 123 45 67"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="apiKey"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          {form.watch('provider') === 'wave' ? 'Clé API Wave' : 'Clé API Orange Money'}
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="password"
                            placeholder="Votre clé API"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Alert>
                    <AlertDescription>
                      Vos clés API sont stockées de manière sécurisée et chiffrées. 
                      Elles ne sont utilisées que pour récupérer vos transactions.
                    </AlertDescription>
                  </Alert>
                </form>
              </Form>

              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                  Annuler
                </Button>
                <Button 
                  type="submit" 
                  onClick={form.handleSubmit(handleCreateConnection)}
                  disabled={createConnectionMutation.isPending}
                >
                  {createConnectionMutation.isPending ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : null}
                  Connecter
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Liste des connexions */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 mb-8">
        {connections.map((connection) => (
          <Card key={connection.id}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {getProviderIcon(connection.provider)}
                  <CardTitle className="text-lg">{getProviderName(connection.provider)}</CardTitle>
                </div>
                <div className="flex items-center gap-1">
                  <Switch
                    checked={connection.isActive}
                    onCheckedChange={(checked) => 
                      toggleConnectionMutation.mutate({ id: connection.id, isActive: checked })
                    }
                    disabled={toggleConnectionMutation.isPending}
                    aria-label={`${connection.isActive ? 'Désactiver' : 'Activer'} la connexion ${getProviderName(connection.provider)}`}
                  />
                  {connection.isActive ? (
                    <Wifi className="h-4 w-4 text-green-500" />
                  ) : (
                    <WifiOff className="h-4 w-4 text-gray-400" />
                  )}
                </div>
              </div>
              <CardDescription>{connection.phoneNumber}</CardDescription>
            </CardHeader>
            
            <CardContent>
              <div className="flex items-center justify-between text-sm text-muted-foreground mb-3">
                <span>
                  {connection.lastSyncAt 
                    ? `Dernière sync: ${new Date(connection.lastSyncAt).toLocaleDateString()}`
                    : 'Jamais synchronisé'
                  }
                </span>
                <Badge variant={connection.isActive ? "secondary" : "outline"}>
                  {connection.isActive ? 'Actif' : 'Inactif'}
                </Badge>
              </div>
              
              <div className="flex gap-2">
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={() => testConnectionMutation.mutate(connection.id)}
                  disabled={testConnectionMutation.isPending}
                  className="flex-1"
                  aria-label={`Tester la connexion ${getProviderName(connection.provider)}`}
                >
                  {testConnectionMutation.isPending ? (
                    <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                  ) : (
                    <TestTube2 className="h-3 w-3 mr-1" />
                  )}
                  Tester
                </Button>
                
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button 
                      size="sm" 
                      variant="destructive" 
                      disabled={deleteConnectionMutation.isPending}
                      aria-label={`Supprimer la connexion ${getProviderName(connection.provider)}`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Supprimer la connexion ?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Cette action est irréversible. Toutes les données de synchronisation seront perdues.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Annuler</AlertDialogCancel>
                      <AlertDialogAction 
                        onClick={() => deleteConnectionMutation.mutate(connection.id)}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        Supprimer
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {connections.length === 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <Smartphone className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Aucun portefeuille connecté</h3>
              <p className="text-muted-foreground mb-4">
                Connectez vos comptes Wave Money ou Orange Money pour importer automatiquement vos transactions.
              </p>
              <Button 
                onClick={() => setIsAddDialogOpen(true)}
                aria-label="Ajouter votre premier portefeuille électronique"
              >
                <Plus className="h-4 w-4 mr-2" />
                Ajouter votre premier portefeuille
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Suggestions de transactions */}
      {suggestions.length > 0 && (
        <div className="mt-8">
          <Separator className="mb-6" />
          
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-semibold">Suggestions d'Import</h2>
              <p className="text-muted-foreground">
                {suggestions.length} transactions en attente de validation
              </p>
            </div>
          </div>

          <div className="grid gap-3">
            {suggestions.slice(0, 5).map((suggestion) => (
              <Card key={suggestion.transactionId}>
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="outline">{getProviderName(suggestion.provider)}</Badge>
                        <Badge variant={suggestion.suggestedType === 'expense' ? 'destructive' : 'secondary'}>
                          {suggestion.suggestedType === 'expense' ? 'Dépense' : 'Revenu'}
                        </Badge>
                        <Badge variant="outline">
                          Confiance: {Math.round(suggestion.confidence * 100)}%
                        </Badge>
                      </div>
                      <p className="font-medium">{suggestion.description}</p>
                      <p className="text-sm text-muted-foreground">
                        {suggestion.suggestedCategory} • {new Date(suggestion.date).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-lg">
                        {suggestion.amount.toLocaleString()} FCFA
                      </p>
                      <Button size="sm" variant="outline">
                        Réviser
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {suggestions.length > 5 && (
            <div className="text-center mt-4">
              <Button variant="outline">
                Voir toutes les suggestions ({suggestions.length})
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}