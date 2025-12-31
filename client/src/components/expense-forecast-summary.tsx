import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { type ExpenseCategory } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency, getCurrentMonth } from "@/lib/utils";
import { Trash2, Plus, PieChart, Settings } from "lucide-react";
import { Link } from "wouter";

interface ExpenseForecast {
  category: string;
  plannedAmount: number;
  actualAmount: number;
  percentage: number;
  description?: string;
  date?: string;
}

export function ExpenseForecastSummary() {
  const { year: currentYear, month: currentMonth } = getCurrentMonth();
  const { toast } = useToast();
  const [forecasts, setForecasts] = useState<ExpenseForecast[]>([]);
  const [newForecast, setNewForecast] = useState<Partial<ExpenseForecast>>({
    category: '',
    plannedAmount: undefined,
    description: '',
    date: ''
  });
  const [isAddingForecast, setIsAddingForecast] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Récupérer les catégories de dépenses depuis la base de données
  const { data: categories } = useQuery<ExpenseCategory[]>({
    queryKey: ["/api/expense-categories"],
  });

  // Charger les prévisions depuis localStorage
  useEffect(() => {
    const savedForecasts = localStorage.getItem('expenseForecasts');
    if (savedForecasts) {
      setForecasts(JSON.parse(savedForecasts));
    }
  }, []);

  // Sauvegarder les prévisions dans localStorage
  const saveForecasts = (updatedForecasts: ExpenseForecast[]) => {
    setForecasts(updatedForecasts);
    localStorage.setItem('expenseForecasts', JSON.stringify(updatedForecasts));
  };

  const addForecast = () => {
    if (!newForecast.category || newForecast.plannedAmount === undefined || newForecast.plannedAmount === 0) {
      toast({
        title: "Erreur",
        description: "Veuillez renseigner la catégorie et le montant prévu.",
        variant: "destructive",
      });
      return;
    }

    const forecast: ExpenseForecast = {
      category: newForecast.category,
      plannedAmount: Number(newForecast.plannedAmount),
      actualAmount: 0,
      percentage: 0,
      description: newForecast.description || '',
      date: newForecast.date || ''
    };

    const updatedForecasts = [...forecasts, forecast];
    saveForecasts(updatedForecasts);
    
    setNewForecast({ category: '', plannedAmount: undefined, description: '', date: '' });
    setIsAddingForecast(false);
    setRefreshKey(prev => prev + 1);
    
    toast({
      title: "Prévision ajoutée",
      description: "La prévision de dépense a été ajoutée avec succès.",
    });
  };

  const updateActualAmount = (index: number, actualAmount: number) => {
    const updatedForecasts = [...forecasts];
    updatedForecasts[index].actualAmount = actualAmount;
    updatedForecasts[index].percentage = updatedForecasts[index].plannedAmount > 0 
      ? (actualAmount / updatedForecasts[index].plannedAmount) * 100 
      : 0;
    saveForecasts(updatedForecasts);
  };

  const deleteForecast = (index: number) => {
    const updatedForecasts = forecasts.filter((_, i) => i !== index);
    saveForecasts(updatedForecasts);
    toast({
      title: "Prévision supprimée",
      description: "La prévision de dépense a été supprimée.",
    });
  };

  const totalPlanned = forecasts.reduce((sum, forecast) => sum + forecast.plannedAmount, 0);
  const totalActual = forecasts.reduce((sum, forecast) => sum + forecast.actualAmount, 0);
  const overallPercentage = totalPlanned > 0 ? (totalActual / totalPlanned) * 100 : 0;

  const getPercentageColor = (percentage: number) => {
    if (percentage <= 75) return "text-green-600";
    if (percentage <= 100) return "text-yellow-600";
    return "text-red-600";
  };

  const getPercentageBgColor = (percentage: number) => {
    if (percentage <= 75) return "bg-green-50 border-green-200";
    if (percentage <= 100) return "bg-yellow-50 border-yellow-200";
    return "bg-red-50 border-red-200";
  };

  return (
    <div className="w-full max-w-4xl mx-auto" key={refreshKey}>
      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <PieChart className="h-5 w-5 text-blue-600" />
              Prévisions de Dépenses - {currentMonth}/{currentYear}
            </CardTitle>
            <div className="flex items-center gap-2">
              <Link href="/expense-categories">
                <Button
                  variant="outline"
                  size="sm"
                  className="text-blue-600 border-blue-600 hover:bg-blue-50"
                >
                  <Settings className="h-4 w-4 mr-1" />
                  Gérer les catégories
                </Button>
              </Link>
              <Button
                onClick={() => setIsAddingForecast(!isAddingForecast)}
                className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white"
                size="sm"
              >
                <Plus className="h-4 w-4 mr-1" />
                Ajouter
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Résumé global */}
          {forecasts.length > 0 && (
            <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-sm text-gray-600">Total Prévu</p>
                  <p className="text-xl font-bold text-blue-600">{formatCurrency(totalPlanned)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Total Réel</p>
                  <p className="text-xl font-bold text-gray-900">{formatCurrency(totalActual)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Réalisation</p>
                  <p className={`text-xl font-bold ${getPercentageColor(overallPercentage)}`}>
                    {overallPercentage.toFixed(1)}%
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Formulaire d'ajout */}
          {isAddingForecast && (
            <div className="mb-6 p-4 border border-gray-200 rounded-lg bg-gray-50">
              <h4 className="font-medium mb-4">Nouvelle Prévision de Dépense</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <Label htmlFor="category">Catégorie de dépense</Label>
                  <Select 
                    value={newForecast.category} 
                    onValueChange={(value) => setNewForecast({...newForecast, category: value})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choisir une catégorie..." />
                    </SelectTrigger>
                    <SelectContent>
                      {categories?.map((cat) => (
                        <SelectItem key={cat.id} value={cat.name}>
                          {cat.name.charAt(0).toUpperCase() + cat.name.slice(1)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="plannedAmount">Montant prévu (FCFA)</Label>
                  <Input
                    id="plannedAmount"
                    type="number"
                    step="0.01"
                    value={newForecast.plannedAmount || ''}
                    onChange={(e) => setNewForecast({...newForecast, plannedAmount: parseFloat(e.target.value) || 0})}
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <Label htmlFor="date">Date prévue (optionnel)</Label>
                  <Input
                    id="date"
                    type="date"
                    value={newForecast.date || ''}
                    onChange={(e) => setNewForecast({...newForecast, date: e.target.value})}
                  />
                </div>
                <div>
                  <Label htmlFor="description">Description (optionnel)</Label>
                  <Textarea
                    id="description"
                    value={newForecast.description || ''}
                    onChange={(e) => setNewForecast({...newForecast, description: e.target.value})}
                    placeholder="Détails de la prévision..."
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setIsAddingForecast(false)}>
                  Annuler
                </Button>
                <Button className="bg-blue-600 hover:bg-blue-700 text-white" onClick={addForecast}>
                  Ajouter la prévision
                </Button>
              </div>
            </div>
          )}

          {/* Liste des prévisions */}
          {forecasts.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>Aucune prévision pour le moment</p>
              <p className="text-sm">Cliquez sur "Ajouter" pour créer votre première prévision</p>
            </div>
          ) : (
            <div className="space-y-3">
              {forecasts.map((forecast, index) => (
                <div 
                  key={index} 
                  className={`p-4 border rounded-lg ${getPercentageBgColor(forecast.percentage)}`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900">
                        {forecast.category.charAt(0).toUpperCase() + forecast.category.slice(1)}
                      </h4>
                      {forecast.date && <p className="text-sm text-gray-600">{forecast.date}</p>}
                      {forecast.description && <p className="text-sm text-gray-600 mt-1">{forecast.description}</p>}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteForecast(index)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-center">
                    <div>
                      <p className="text-xs text-gray-600">Prévu</p>
                      <p className="text-sm font-semibold text-gray-900">{formatCurrency(forecast.plannedAmount)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600">Réel</p>
                      <Input
                        type="number"
                        step="0.01"
                        value={forecast.actualAmount || ''}
                        onChange={(e) => updateActualAmount(index, parseFloat(e.target.value) || 0)}
                        placeholder="0.00"
                        className="text-center text-sm"
                      />
                    </div>
                    <div>
                      <p className="text-xs text-gray-600">Écart</p>
                      <p className="text-sm font-semibold text-gray-900">
                        {formatCurrency(forecast.plannedAmount - forecast.actualAmount)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600">Réalisation</p>
                      <p className={`text-sm font-semibold ${getPercentageColor(forecast.percentage)}`}>
                        {forecast.percentage.toFixed(1)}%
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
