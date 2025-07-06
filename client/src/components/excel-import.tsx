import { useState, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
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
import { Upload, FileSpreadsheet, AlertCircle, CheckCircle, X, File } from "lucide-react";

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
  const [selectedFiles, setSelectedFiles] = useState<{expenses: File | null, bills: File | null}>({
    expenses: null,
    bills: null
  });
  const [dragOver, setDragOver] = useState<string | null>(null);
  const expensesFileRef = useRef<HTMLInputElement>(null);
  const billsFileRef = useRef<HTMLInputElement>(null);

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

  const validateFile = (file: File): boolean => {
    if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
      toast({
        title: "Format de fichier invalide",
        description: "Veuillez sélectionner un fichier Excel (.xlsx ou .xls)",
        variant: "destructive",
      });
      return false;
    }
    
    if (file.size > 5 * 1024 * 1024) { // 5MB
      toast({
        title: "Fichier trop volumineux",
        description: "La taille maximale autorisée est de 5MB",
        variant: "destructive",
      });
      return false;
    }
    
    return true;
  };

  const handleFileSelect = (file: File, type: 'expenses' | 'bills') => {
    if (!validateFile(file)) return;
    
    setSelectedFiles(prev => ({
      ...prev,
      [type]: file
    }));
  };

  const handleFileUpload = (type: 'expenses' | 'bills') => {
    const file = selectedFiles[type];
    if (!file) return;

    setImportResult(null);
    if (type === 'expenses') {
      importExpensesMutation.mutate(file);
    } else {
      importBillsMutation.mutate(file);
    }
  };

  const handleDragOver = (e: React.DragEvent, type: 'expenses' | 'bills') => {
    e.preventDefault();
    setDragOver(type);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(null);
  };

  const handleDrop = (e: React.DragEvent, type: 'expenses' | 'bills') => {
    e.preventDefault();
    setDragOver(null);
    
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileSelect(files[0], type);
    }
  };

  const removeFile = (type: 'expenses' | 'bills') => {
    setSelectedFiles(prev => ({
      ...prev,
      [type]: null
    }));
  };

  const downloadTemplate = (type: 'expenses' | 'bills') => {
    let csvContent = '';
    
    if (type === 'expenses') {
      csvContent = 'date,amount,description,category\n20-06-2025,5000,Achat alimentaire,alimentation\n19/06/2025,15000,,transport\n2025-06-18,8000,Cinéma,loisirs';
    } else {
      csvContent = 'date,amount,description,type\n20-06-2025,25000,Facture électricité,recurrente\n19/06/2025,8000,,ponctuelle\n2025-06-18,15000,Internet,recurrente';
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

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      setImportResult(null);
      setSelectedFiles({ expenses: null, bills: null });
      setDragOver(null);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" className="bg-green-600 hover:bg-green-700 text-white border-green-600">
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
                    <li><strong>date</strong> - Formats acceptés: <span className="text-red-500">*</span>
                      <ul className="ml-4 mt-1 text-xs text-gray-500">
                        <li>• DD-MM-YYYY (ex: 20-06-2025)</li>
                        <li>• DD/MM/YYYY (ex: 20/06/2025)</li>
                        <li>• DD-mois-YY (ex: 01-mars-25)</li>
                        <li>• Format Excel automatique</li>
                      </ul>
                    </li>
                    <li><strong>amount</strong> - Montant en FCFA (ex: 5000) <span className="text-red-500">*</span></li>
                    <li><strong>description</strong> - Description de la dépense <span className="text-gray-500">(optionnel)</span></li>
                    <li><strong>category</strong> - Catégorie (alimentation, transport, etc.) <span className="text-gray-500">(optionnel)</span></li>
                  </ul>
                  <p className="text-xs text-gray-500 mt-2">
                    <span className="text-red-500">*</span> Colonnes obligatoires
                  </p>
                </div>
                
                <div className="space-y-4">
                  <Button
                    variant="outline"
                    onClick={() => downloadTemplate('expenses')}
                    className="w-full"
                  >
                    <FileSpreadsheet className="mr-2 h-4 w-4" />
                    Télécharger le modèle Excel
                  </Button>
                  
                  {/* Zone de drop */}
                  <div
                    className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
                      dragOver === 'expenses' 
                        ? 'border-blue-400 bg-blue-50' 
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                    onDragOver={(e) => handleDragOver(e, 'expenses')}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDrop(e, 'expenses')}
                  >
                    {selectedFiles.expenses ? (
                      <div className="flex items-center justify-between p-3 bg-green-50 rounded border">
                        <div className="flex items-center">
                          <File className="h-5 w-5 text-green-600 mr-2" />
                          <span className="text-sm font-medium">{selectedFiles.expenses.name}</span>
                          <span className="text-xs text-gray-500 ml-2">
                            ({(selectedFiles.expenses.size / 1024).toFixed(1)} KB)
                          </span>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeFile('expenses')}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <Upload className="h-8 w-8 text-gray-400 mx-auto" />
                        <p className="text-sm text-gray-600">
                          Glissez votre fichier Excel ici ou cliquez pour sélectionner
                        </p>
                        <Button
                          variant="outline"
                          onClick={() => expensesFileRef.current?.click()}
                        >
                          Choisir un fichier
                        </Button>
                      </div>
                    )}
                    
                    <input
                      ref={expensesFileRef}
                      type="file"
                      accept=".xlsx,.xls"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileSelect(file, 'expenses');
                      }}
                    />
                  </div>
                  
                  {selectedFiles.expenses && (
                    <Button
                      onClick={() => handleFileUpload('expenses')}
                      disabled={importExpensesMutation.isPending}
                      className="w-full bg-green-600 hover:bg-green-700"
                    >
                      {importExpensesMutation.isPending ? (
                        <>Importation en cours...</>
                      ) : (
                        <>
                          <Upload className="mr-2 h-4 w-4" />
                          Importer les dépenses
                        </>
                      )}
                    </Button>
                  )}
                  
                  {importExpensesMutation.isPending && (
                    <div className="space-y-2">
                      <Progress value={50} className="w-full" />
                      <p className="text-sm text-blue-600 text-center">Traitement du fichier...</p>
                    </div>
                  )}
                </div>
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
                    <li><strong>date</strong> - Format: DD-MM-YYYY ou YYYY-MM-DD (ex: 20-06-2025 ou 2025-06-20) <span className="text-red-500">*</span></li>
                    <li><strong>amount</strong> - Montant en FCFA (ex: 25000) <span className="text-red-500">*</span></li>
                    <li><strong>description</strong> - Description de la facture <span className="text-gray-500">(optionnel)</span></li>
                    <li><strong>type</strong> - Type: "recurrente" ou "ponctuelle" <span className="text-gray-500">(optionnel)</span></li>
                  </ul>
                  <p className="text-xs text-gray-500 mt-2">
                    <span className="text-red-500">*</span> Colonnes obligatoires
                  </p>
                </div>
                
                <div className="space-y-4">
                  <Button
                    variant="outline"
                    onClick={() => downloadTemplate('bills')}
                    className="w-full"
                  >
                    <FileSpreadsheet className="mr-2 h-4 w-4" />
                    Télécharger le modèle Excel
                  </Button>
                  
                  {/* Zone de drop */}
                  <div
                    className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
                      dragOver === 'bills' 
                        ? 'border-blue-400 bg-blue-50' 
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                    onDragOver={(e) => handleDragOver(e, 'bills')}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDrop(e, 'bills')}
                  >
                    {selectedFiles.bills ? (
                      <div className="flex items-center justify-between p-3 bg-green-50 rounded border">
                        <div className="flex items-center">
                          <File className="h-5 w-5 text-green-600 mr-2" />
                          <span className="text-sm font-medium">{selectedFiles.bills.name}</span>
                          <span className="text-xs text-gray-500 ml-2">
                            ({(selectedFiles.bills.size / 1024).toFixed(1)} KB)
                          </span>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeFile('bills')}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <Upload className="h-8 w-8 text-gray-400 mx-auto" />
                        <p className="text-sm text-gray-600">
                          Glissez votre fichier Excel ici ou cliquez pour sélectionner
                        </p>
                        <Button
                          variant="outline"
                          onClick={() => billsFileRef.current?.click()}
                        >
                          Choisir un fichier
                        </Button>
                      </div>
                    )}
                    
                    <input
                      ref={billsFileRef}
                      type="file"
                      accept=".xlsx,.xls"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileSelect(file, 'bills');
                      }}
                    />
                  </div>
                  
                  {selectedFiles.bills && (
                    <Button
                      onClick={() => handleFileUpload('bills')}
                      disabled={importBillsMutation.isPending}
                      className="w-full bg-green-600 hover:bg-green-700"
                    >
                      {importBillsMutation.isPending ? (
                        <>Importation en cours...</>
                      ) : (
                        <>
                          <Upload className="mr-2 h-4 w-4" />
                          Importer les factures
                        </>
                      )}
                    </Button>
                  )}
                  
                  {importBillsMutation.isPending && (
                    <div className="space-y-2">
                      <Progress value={50} className="w-full" />
                      <p className="text-sm text-blue-600 text-center">Traitement du fichier...</p>
                    </div>
                  )}
                </div>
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
                  <div className="max-h-40 overflow-y-auto bg-red-50 p-3 rounded border">
                    {importResult.details.errors.map((error, index) => (
                      <div key={index} className="text-sm text-red-700 mb-2 p-2 bg-white rounded border-l-4 border-red-400">
                        <div className="font-medium">Ligne {error.row}:</div>
                        <div className="text-red-600">{error.error}</div>
                        {error.data && (
                          <div className="text-xs text-gray-600 mt-1">
                            Données: {JSON.stringify(error.data)}
                          </div>
                        )}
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