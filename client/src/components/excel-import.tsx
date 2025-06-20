import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Upload, FileSpreadsheet, AlertCircle, CheckCircle } from "lucide-react";

interface ImportResult {
  success: boolean;
  imported: number;
  errors: number;
  details: {
    importedExpenses?: any[];
    importedBills?: any[];
    errors: { row: number; data: any; error: string }[];
  };
}

export function ExcelImport() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);

  const importExpensesMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch('/api/upload/expenses', {
        method: 'POST',
        body: formData,
      });
      if (!response.ok) {
        throw new Error('Erreur lors de l\'importation');
      }
      return response.json();
    },
    onSuccess: (data: ImportResult) => {
      setImportResult(data);
      queryClient.invalidateQueries({ queryKey: ["/api/expenses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      toast({
        title: "Importation terminée",
        description: `${data.imported} dépenses importées, ${data.errors} erreurs`,
      });
    },
    onError: () => {
      toast({
        title: "Erreur d'importation",
        description: "Impossible d'importer le fichier Excel.",
        variant: "destructive",
      });
    },
  });

  const importBillsMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch('/api/upload/bills', {
        method: 'POST',
        body: formData,
      });
      if (!response.ok) {
        throw new Error('Erreur lors de l\'importation');
      }
      return response.json();
    },
    onSuccess: (data: ImportResult) => {
      setImportResult(data);
      queryClient.invalidateQueries({ queryKey: ["/api/bills"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      toast({
        title: "Importation terminée",
        description: `${data.imported} factures importées, ${data.errors} erreurs`,
      });
    },
    onError: () => {
      toast({
        title: "Erreur d'importation",
        description: "Impossible d'importer le fichier Excel.",
        variant: "destructive",
      });
    },
  });

  const handleFileUpload = (file: File, type: 'expenses' | 'bills') => {
    if (!file) return;

    if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
      toast({
        title: "Format de fichier invalide",
        description: "Veuillez sélectionner un fichier Excel (.xlsx ou .xls)",
        variant: "destructive",
      });
      return;
    }

    setImportResult(null);
    if (type === 'expenses') {
      importExpensesMutation.mutate(file);
    } else {
      importBillsMutation.mutate(file);
    }
  };

  const downloadTemplate = (type: 'expenses' | 'bills') => {
    let csvContent = '';
    
    if (type === 'expenses') {
      csvContent = 'date,amount,description,category\n2025-06-20,5000,Achat alimentaire,alimentation\n2025-06-20,15000,Transport taxi,transport';
    } else {
      csvContent = 'date,amount,description,type\n2025-06-20,25000,Facture électricité,recurrente\n2025-06-20,8000,Réparation plomberie,ponctuelle';
    }

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `template_${type}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="bg-success hover:bg-green-700 text-white">
          <Upload className="mr-2 h-4 w-4" />
          Importer Excel
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <FileSpreadsheet className="mr-2 h-5 w-5" />
            Importation Excel
          </DialogTitle>
          <DialogDescription>
            Importez vos dépenses et factures depuis un fichier Excel
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="expenses" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="expenses">Dépenses</TabsTrigger>
            <TabsTrigger value="bills">Factures</TabsTrigger>
          </TabsList>

          <TabsContent value="expenses" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Format requis pour les dépenses</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600 mb-2">Colonnes requises:</p>
                  <ul className="text-sm space-y-1">
                    <li><strong>date</strong> - Format: YYYY-MM-DD (ex: 2025-06-20)</li>
                    <li><strong>amount</strong> - Montant en FCFA (ex: 5000)</li>
                    <li><strong>description</strong> - Description de la dépense</li>
                    <li><strong>category</strong> - Catégorie (alimentation, transport, etc.)</li>
                  </ul>
                </div>
                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    onClick={() => downloadTemplate('expenses')}
                  >
                    Télécharger un modèle
                  </Button>
                  <div className="flex-1">
                    <Input
                      type="file"
                      accept=".xlsx,.xls"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileUpload(file, 'expenses');
                      }}
                    />
                  </div>
                </div>
                {importExpensesMutation.isPending && (
                  <p className="text-blue-600">Importation en cours...</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="bills" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Format requis pour les factures</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600 mb-2">Colonnes requises:</p>
                  <ul className="text-sm space-y-1">
                    <li><strong>date</strong> - Format: YYYY-MM-DD (ex: 2025-06-20)</li>
                    <li><strong>amount</strong> - Montant en FCFA (ex: 25000)</li>
                    <li><strong>description</strong> - Description de la facture</li>
                    <li><strong>type</strong> - Type: "recurrente" ou "ponctuelle"</li>
                  </ul>
                </div>
                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    onClick={() => downloadTemplate('bills')}
                  >
                    Télécharger un modèle
                  </Button>
                  <div className="flex-1">
                    <Input
                      type="file"
                      accept=".xlsx,.xls"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileUpload(file, 'bills');
                      }}
                    />
                  </div>
                </div>
                {importBillsMutation.isPending && (
                  <p className="text-blue-600">Importation en cours...</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {importResult && (
          <Card className="mt-4">
            <CardHeader>
              <CardTitle className="flex items-center">
                {importResult.imported > 0 ? (
                  <CheckCircle className="mr-2 h-5 w-5 text-green-600" />
                ) : (
                  <AlertCircle className="mr-2 h-5 w-5 text-yellow-600" />
                )}
                Résultat de l'importation
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="text-center p-3 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">{importResult.imported}</div>
                  <div className="text-sm text-green-700">Importées</div>
                </div>
                <div className="text-center p-3 bg-red-50 rounded-lg">
                  <div className="text-2xl font-bold text-red-600">{importResult.errors}</div>
                  <div className="text-sm text-red-700">Erreurs</div>
                </div>
              </div>
              
              {importResult.details.errors.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-medium text-red-600">Erreurs détaillées:</h4>
                  <div className="max-h-32 overflow-y-auto bg-red-50 p-3 rounded">
                    {importResult.details.errors.map((error, index) => (
                      <div key={index} className="text-sm text-red-700 mb-1">
                        Ligne {error.row}: {error.error}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </DialogContent>
    </Dialog>
  );
}