import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { getCurrentMonth, getMonthName, formatCurrency, getTodayDateString } from "@/lib/utils";
import { type ExpenseCategory } from "@shared/schema";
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
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import { Plus, Edit, Trash2, Calculator, Target, TrendingUp } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

interface ExpenseForecast {
  id: string;
  category: string;
  amount: number;
  description: string;
  date: string;
  month: number;
  year: number;
}

export default function ExpenseForecasts() {
  const { toast } = useToast();
  const { year: currentYear, month: currentMonth } = getCurrentMonth();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingForecast, setEditingForecast] = useState<string | null>(null);
  const [newForecast, setNewForecast] = useState({
    category: "",
    amount: "",
    description: "",
    date: getTodayDateString(),
  });

  // Récupérer les catégories de dépenses
  const { data: categories } = useQuery<ExpenseCategory[]>({
    queryKey: ["/api/expense-categories"],
  });

  // Gestion du localStorage pour les prévisions
  const getStorageKey = (year: number, month: number) => `expense-forecasts-${year}-${month}`;

  const [forecasts, setForecasts] = useState<ExpenseForecast[]>(() => {
    const stored = localStorage.getItem(getStorageKey(selectedYear, selectedMonth));
    return stored ? JSON.parse(stored) : [];
  });

  // Charger les prévisions quand le mois/année change
  useEffect(() => {
    const stored = localStorage.getItem(getStorageKey(selectedYear, selectedMonth));
    setForecasts(stored ? JSON.parse(stored) : []);
  }, [selectedYear, selectedMonth]);

  // Sauvegarder les prévisions dans le localStorage
  const saveForecasts = (newForecasts: ExpenseForecast[]) => {
    localStorage.setItem(getStorageKey(selectedYear, selectedMonth), JSON.stringify(newForecasts));
    setForecasts(newForecasts);
  };

  // Ajouter une nouvelle prévision
  const handleAddForecast = () => {
    if (!newForecast.category || !newForecast.amount) {
      toast({
        title: "Erreur",
        description: "Veuillez remplir tous les champs obligatoires.",
        variant: "destructive",
      });
      return;
    }

    const forecast: ExpenseForecast = {
      id: Date.now().toString(),
      category: newForecast.category,
      amount: parseFloat(newForecast.amount),
      description: newForecast.description,
      date: newForecast.date,
      month: selectedMonth,
      year: selectedYear,
    };

    const updatedForecasts = [...forecasts, forecast];
    saveForecasts(updatedForecasts);

    setNewForecast({
      category: "",
      amount: "",
      description: "",
      date: getTodayDateString(),
    });
    setIsDialogOpen(false);

    toast({
      title: "Prévision ajoutée",
      description: "La prévision de dépense a été enregistrée avec succès.",
    });
  };

  // Modifier une prévision
  const handleEditForecast = (id: string) => {
    const forecast = forecasts.find(f => f.id === id);
    if (forecast) {
      setNewForecast({
        category: forecast.category,
        amount: forecast.amount.toString(),
        description: forecast.description,
        date: forecast.date,
      });
      setEditingForecast(id);
      setIsDialogOpen(true);
    }
  };

  // Sauvegarder les modifications
  const handleSaveEdit = () => {
    if (!newForecast.category || !newForecast.amount) {
      toast({
        title: "Erreur",
        description: "Veuillez remplir tous les champs obligatoires.",
        variant: "destructive",
      });
      return;
    }

    const updatedForecasts = forecasts.map(f => 
      f.id === editingForecast 
        ? {
            ...f,
            category: newForecast.category,
            amount: parseFloat(newForecast.amount),
            description: newForecast.description,
            date: newForecast.date,
          }
        : f
    );

    saveForecasts(updatedForecasts);
    setEditingForecast(null);
    setNewForecast({
      category: "",
      amount: "",
      description: "",
      date: getTodayDateString(),
    });
    setIsDialogOpen(false);

    toast({
      title: "Prévision modifiée",
      description: "La prévision a été mise à jour avec succès.",
    });
  };

  // Supprimer une prévision
  const handleDeleteForecast = (id: string) => {
    const updatedForecasts = forecasts.filter(f => f.id !== id);
    saveForecasts(updatedForecasts);

    toast({
      title: "Prévision supprimée",
      description: "La prévision a été supprimée avec succès.",
    });
  };

  // Calculer le total des prévisions
  const totalForecasted = forecasts.reduce((sum, forecast) => sum + forecast.amount, 0);

  // Grouper par catégorie
  const forecastsByCategory = forecasts.reduce((acc, forecast) => {
    if (!acc[forecast.category]) {
      acc[forecast.category] = [];
    }
    acc[forecast.category].push(forecast);
    return acc;
  }, {} as Record<string, ExpenseForecast[]>);

  return (
    <div className="space-y-6">
      {/* En-tête avec contrôles */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Prévisions de Dépenses</h1>
          <p className="text-gray-600">
            Planifiez et suivez vos dépenses prévues pour {getMonthName(selectedMonth)} {selectedYear}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <Select value={selectedMonth.toString()} onValueChange={(value) => setSelectedMonth(parseInt(value))}>
            <SelectTrigger className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: 12 }, (_, i) => (
                <SelectItem key={i + 1} value={(i + 1).toString()}>
                  {getMonthName(i + 1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedYear.toString()} onValueChange={(value) => setSelectedYear(parseInt(value))}>
            <SelectTrigger className="w-[100px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Array.from({ length: 5 }, (_, i) => (
                <SelectItem key={currentYear - 2 + i} value={(currentYear - 2 + i).toString()}>
                  {currentYear - 2 + i}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button 
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white"
                onClick={() => {
                  setEditingForecast(null);
                  setNewForecast({
                    category: "",
                    amount: "",
                    description: "",
                    date: getTodayDateString(),
                  });
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                Ajouter Prévision
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingForecast ? "Modifier la Prévision" : "Nouvelle Prévision de Dépense"}
                </DialogTitle>
                <DialogDescription>
                  {editingForecast 
                    ? "Modifiez les détails de votre prévision de dépense."
                    : "Ajoutez une nouvelle prévision de dépense pour planifier votre budget."
                  }
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="category">Catégorie *</Label>
                  <Select value={newForecast.category} onValueChange={(value) => setNewForecast({...newForecast, category: value})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner une catégorie" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories?.map((category) => (
                        <SelectItem key={category.id} value={category.name}>
                          {category.name.charAt(0).toUpperCase() + category.name.slice(1)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="amount">Montant Prévu (FCFA) *</Label>
                  <Input
                    id="amount"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={newForecast.amount}
                    onChange={(e) => setNewForecast({...newForecast, amount: e.target.value})}
                  />
                </div>

                <div>
                  <Label htmlFor="date">Date Prévue</Label>
                  <Input
                    id="date"
                    type="date"
                    value={newForecast.date}
                    onChange={(e) => setNewForecast({...newForecast, date: e.target.value})}
                  />
                </div>

                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    placeholder="Détails sur cette dépense prévue..."
                    value={newForecast.description}
                    onChange={(e) => setNewForecast({...newForecast, description: e.target.value})}
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Annuler
                  </Button>
                  <Button 
                    onClick={editingForecast ? handleSaveEdit : handleAddForecast}
                    className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white"
                  >
                    {editingForecast ? "Sauvegarder" : "Ajouter"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Résumé total */}
      <Card className="bg-gradient-to-r from-purple-50 to-pink-50 border-purple-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-purple-700">
            <Calculator className="h-5 w-5" />
            Total des Dépenses Prévues
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-purple-900">
            {formatCurrency(totalForecasted)}
          </div>
          <p className="text-purple-600 mt-1">
            {forecasts.length} prévision{forecasts.length > 1 ? 's' : ''} enregistrée{forecasts.length > 1 ? 's' : ''}
          </p>
        </CardContent>
      </Card>

      {/* Liste des prévisions */}
      {forecasts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Target className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-600 mb-2">
              Aucune prévision pour ce mois
            </h3>
            <p className="text-gray-500 mb-4">
              Commencez à planifier vos dépenses en ajoutant des prévisions.
            </p>
            <Button 
              onClick={() => setIsDialogOpen(true)}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white"
            >
              <Plus className="h-4 w-4 mr-2" />
              Ajouter votre première prévision
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {Object.entries(forecastsByCategory).map(([category, categoryForecasts]) => {
            const categoryTotal = categoryForecasts.reduce((sum, f) => sum + f.amount, 0);
            
            return (
              <Card key={category}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <TrendingUp className="h-5 w-5 text-purple-600" />
                      {category.charAt(0).toUpperCase() + category.slice(1)}
                    </span>
                    <span className="text-purple-700 font-bold">
                      {formatCurrency(categoryTotal)}
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {categoryForecasts.map((forecast) => (
                      <div
                        key={forecast.id}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <div className="font-medium text-gray-900">
                              {formatCurrency(forecast.amount)}
                            </div>
                            <div className="text-sm text-gray-500">
                              {new Date(forecast.date).toLocaleDateString('fr-FR')}
                            </div>
                          </div>
                          {forecast.description && (
                            <div className="text-sm text-gray-600 mt-1">
                              {forecast.description}
                            </div>
                          )}
                        </div>
                        
                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleEditForecast(forecast.id)}
                            className="h-8 w-8 p-0"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDeleteForecast(forecast.id)}
                            className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}