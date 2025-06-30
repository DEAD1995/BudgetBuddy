import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getCurrentMonth, getMonthName, formatCurrency, getTodayDateString } from "@/lib/utils";
import { type ExpenseCategory, type MonthlyStats } from "@shared/schema";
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
import { TrendingUp, Target, AlertCircle, Plus, Edit, Trash2, Calculator } from "lucide-react";
import { Progress } from "@/components/ui/progress";

interface ExpenseForecast {
  category: string;
  plannedAmount: number;
  actualAmount: number;
  percentage: number;
  description?: string;
  date?: string;
}

export default function Forecasts() {
  const { year: currentYear, month: currentMonth } = getCurrentMonth();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingForecast, setEditingForecast] = useState<string | null>(null);
  const [newForecast, setNewForecast] = useState({
    category: "",
    plannedAmount: "",
    description: "",
    date: "",
  });
  const [refreshKey, setRefreshKey] = useState(0);

  // Utilisation du localStorage pour stocker les prévisions localement
  const getStoredForecasts = (): Record<string, Record<string, { amount: number; description?: string; date?: string }>> => {
    const stored = localStorage.getItem('expenseForecasts');
    return stored ? JSON.parse(stored) : {};
  };

  const setStoredForecasts = (forecasts: Record<string, Record<string, { amount: number; description?: string }>>) => {
    localStorage.setItem('expenseForecasts', JSON.stringify(forecasts));
  };

  const { data: categories } = useQuery<ExpenseCategory[]>({
    queryKey: ["/api/expense-categories"],
  });

  const { data: currentStats } = useQuery<MonthlyStats>({
    queryKey: [`/api/stats/${selectedYear}/${selectedMonth}`],
  });

  const { data: expenses } = useQuery<any[]>({
    queryKey: [`/api/expenses/${selectedYear}/${selectedMonth}`],
  });

  // Calculer les montants actuels par catégorie
  const expensesByCategory = expenses?.reduce((acc, expense) => {
    acc[expense.category] = (acc[expense.category] || 0) + parseFloat(expense.amount);
    return acc;
  }, {} as Record<string, number>) || {};

  // Obtenir les prévisions pour le mois sélectionné (refresh key force la recalculation)
  const monthKey = `${selectedYear}-${selectedMonth}`;
  const storedForecasts = getStoredForecasts();
  const monthForecasts = storedForecasts[monthKey] || {};
  
  // Use refreshKey to force component updates
  const _ = refreshKey;

  // Préparer les données de prévision
  const forecastData: ExpenseForecast[] = Object.keys(monthForecasts).map(category => {
    const forecastInfo = monthForecasts[category];
    const plannedAmount = typeof forecastInfo === 'number' ? forecastInfo : forecastInfo.amount;
    const description = typeof forecastInfo === 'object' ? forecastInfo.description : undefined;
    const date = typeof forecastInfo === 'object' ? forecastInfo.date : undefined;
    const actualAmount = expensesByCategory[category] || 0;
    const percentage = plannedAmount > 0 ? (actualAmount / plannedAmount) * 100 : 0;
    
    return {
      category,
      plannedAmount,
      actualAmount,
      percentage,
      description,
      date,
    };
  });

  const totalPlanned = forecastData.reduce((sum, item) => sum + item.plannedAmount, 0);
  const totalActual = forecastData.reduce((sum, item) => sum + item.actualAmount, 0);
  const overallPercentage = totalPlanned > 0 ? (totalActual / totalPlanned) * 100 : 0;

  const handleAddForecast = () => {
    if (!newForecast.category || !newForecast.plannedAmount) return;

    const forecasts = getStoredForecasts();
    if (!forecasts[monthKey]) {
      forecasts[monthKey] = {};
    }
    
    forecasts[monthKey][newForecast.category] = {
      amount: parseFloat(newForecast.plannedAmount),
      description: newForecast.description || undefined,
      date: newForecast.date || undefined,
    };
    setStoredForecasts(forecasts);
    
    setNewForecast({ category: "", plannedAmount: "", description: "", date: "" });
    setIsDialogOpen(false);
    setEditingForecast(null);
    
    // Trigger re-render
    setRefreshKey(prev => prev + 1);
  };

  const handleEditForecast = (category: string) => {
    const forecast = monthForecasts[category];
    const forecastInfo = typeof forecast === 'number' ? { amount: forecast } : forecast;
    
    setNewForecast({
      category,
      plannedAmount: forecastInfo.amount.toString(),
      description: forecastInfo.description || "",
      date: forecastInfo.date || "",
    });
    setEditingForecast(category);
    setIsDialogOpen(true);
  };

  const handleDeleteForecast = (category: string) => {
    if (confirm("Êtes-vous sûr de vouloir supprimer cette prévision ?")) {
      const forecasts = getStoredForecasts();
      if (forecasts[monthKey] && forecasts[monthKey][category]) {
        delete forecasts[monthKey][category];
        setStoredForecasts(forecasts);
        setRefreshKey(prev => prev + 1);
      }
    }
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingForecast(null);
    setNewForecast({ category: "", plannedAmount: "", description: "", date: "" });
  };

  const handleDialogChange = (open: boolean) => {
    if (!open) {
      handleCloseDialog();
    }
    setIsDialogOpen(open);
  };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Prévisions de Dépenses</h2>
          <p className="text-gray-600 mt-2">Gérez vos budgets prévisionnels par catégorie</p>
        </div>
        <div className="flex items-center space-x-4">
          <Select value={selectedMonth.toString()} onValueChange={(value) => setSelectedMonth(parseInt(value))}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">Janvier</SelectItem>
              <SelectItem value="2">Février</SelectItem>
              <SelectItem value="3">Mars</SelectItem>
              <SelectItem value="4">Avril</SelectItem>
              <SelectItem value="5">Mai</SelectItem>
              <SelectItem value="6">Juin</SelectItem>
              <SelectItem value="7">Juillet</SelectItem>
              <SelectItem value="8">Août</SelectItem>
              <SelectItem value="9">Septembre</SelectItem>
              <SelectItem value="10">Octobre</SelectItem>
              <SelectItem value="11">Novembre</SelectItem>
              <SelectItem value="12">Décembre</SelectItem>
            </SelectContent>
          </Select>
          
          <Select value={selectedYear.toString()} onValueChange={(value) => setSelectedYear(parseInt(value))}>
            <SelectTrigger className="w-24">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="2024">2024</SelectItem>
              <SelectItem value="2025">2025</SelectItem>
              <SelectItem value="2026">2026</SelectItem>
            </SelectContent>
          </Select>
          
          <Dialog open={isDialogOpen} onOpenChange={handleDialogChange}>
            <DialogTrigger asChild>
              <Button className="gap-2" onClick={() => {
                setEditingForecast(null);
                setNewForecast({ category: "", plannedAmount: "", description: "", date: "" });
                setIsDialogOpen(true);
              }}>
                <Plus className="h-4 w-4" />
                Nouvelle Prévision
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingForecast ? "Modifier la Prévision" : "Nouvelle Prévision"}
                </DialogTitle>
                <DialogDescription>
                  {editingForecast 
                    ? "Modifiez les détails de cette prévision de dépense."
                    : "Créez une nouvelle prévision de budget pour une catégorie."}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="category">Catégorie</Label>
                  <Select 
                    value={newForecast.category} 
                    onValueChange={(value) => setNewForecast({ ...newForecast, category: value })}
                    disabled={!!editingForecast}
                  >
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
                <div className="space-y-2">
                  <Label htmlFor="amount">Montant Prévu (€)</Label>
                  <Input
                    id="amount"
                    type="number"
                    step="0.01"
                    value={newForecast.plannedAmount}
                    onChange={(e) => setNewForecast({ ...newForecast, plannedAmount: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description (optionnel)</Label>
                  <Input
                    id="description"
                    value={newForecast.description}
                    onChange={(e) => setNewForecast({ ...newForecast, description: e.target.value })}
                    placeholder="Note ou objectif pour cette prévision..."
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="date">Date prévue (optionnel)</Label>
                  <Input
                    id="date"
                    type="date"
                    value={newForecast.date}
                    onChange={(e) => setNewForecast({ ...newForecast, date: e.target.value })}
                  />
                </div>
                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={handleCloseDialog}>
                    Annuler
                  </Button>
                  <Button onClick={handleAddForecast}>
                    {editingForecast ? "Modifier" : "Ajouter"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Résumé global */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Calculator className="mr-2 h-5 w-5" />
            Résumé - {getMonthName(selectedMonth)} {selectedYear}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">
                {formatCurrency(totalPlanned)}
              </div>
              <div className="text-sm text-gray-600 mt-1">Budget Total Prévu</div>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">
                {formatCurrency(totalActual)}
              </div>
              <div className="text-sm text-gray-600 mt-1">Dépensé à ce jour</div>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className={`text-2xl font-bold ${totalPlanned - totalActual >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatCurrency(totalPlanned - totalActual)}
              </div>
              <div className="text-sm text-gray-600 mt-1">
                {totalPlanned - totalActual >= 0 ? 'Reste disponible' : 'Dépassement'}
              </div>
            </div>
          </div>
          
          {totalPlanned > 0 && (
            <div className="mt-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Progression globale</span>
                <span className={`text-sm font-medium ${overallPercentage > 100 ? 'text-red-600' : 'text-gray-600'}`}>
                  {overallPercentage.toFixed(1)}%
                </span>
              </div>
              <Progress value={Math.min(overallPercentage, 100)} className="h-3" />
              {overallPercentage > 100 && (
                <div className="flex items-center mt-2 text-red-600">
                  <AlertCircle className="h-4 w-4 mr-1" />
                  <span className="text-sm">Budget global dépassé</span>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Liste des prévisions */}
      <Card>
        <CardHeader>
          <CardTitle>Prévisions par Catégorie</CardTitle>
        </CardHeader>
        <CardContent>
          {forecastData.length === 0 ? (
            <div className="text-center py-12">
              <Target className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Aucune prévision définie
              </h3>
              <p className="text-gray-500 mb-6">
                Commencez par créer des prévisions de budget pour ce mois
              </p>
              <Dialog open={isDialogOpen} onOpenChange={handleCloseDialog}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Créer ma première prévision
                  </Button>
                </DialogTrigger>
              </Dialog>
            </div>
          ) : (
            <div className="space-y-2">
              {forecastData.map((forecast) => (
                <Card key={forecast.category} className="border-l-4 border-l-primary">
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h3 className="font-semibold text-base capitalize">
                            {forecast.category}
                          </h3>
                          <div className="flex items-center space-x-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditForecast(forecast.category)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-red-500 hover:text-red-700"
                              onClick={() => handleDeleteForecast(forecast.category)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                        {forecast.description && (
                          <p className="text-gray-600 text-xs mt-0.5">{forecast.description}</p>
                        )}
                        {forecast.date && (
                          <p className="text-blue-600 text-xs mt-0.5">
                            📅 Date prévue : {new Date(forecast.date).toLocaleDateString('fr-FR')}
                          </p>
                        )}
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-2 mb-3">
                      <div className="text-center p-2 bg-blue-50 rounded">
                        <div className="font-semibold text-sm text-blue-600">
                          {formatCurrency(forecast.plannedAmount)}
                        </div>
                        <div className="text-xs text-gray-600">Budget prévu</div>
                      </div>
                      <div className="text-center p-2 bg-green-50 rounded">
                        <div className="font-semibold text-sm text-green-600">
                          {formatCurrency(forecast.actualAmount)}
                        </div>
                        <div className="text-xs text-gray-600">Dépensé</div>
                      </div>
                      <div className="text-center p-2 bg-gray-50 rounded">
                        <div className={`font-semibold text-sm ${forecast.plannedAmount - forecast.actualAmount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {formatCurrency(forecast.plannedAmount - forecast.actualAmount)}
                        </div>
                        <div className="text-xs text-gray-600">Restant</div>
                      </div>
                    </div>
                    
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium">Utilisation</span>
                        <span className={`text-xs font-medium ${forecast.percentage > 100 ? 'text-red-600' : forecast.percentage > 80 ? 'text-orange-600' : 'text-green-600'}`}>
                          {forecast.percentage.toFixed(1)}%
                        </span>
                      </div>
                      <Progress value={Math.min(forecast.percentage, 100)} className="h-1.5" />
                      {forecast.percentage > 100 && (
                        <div className="text-xs text-red-600 flex items-center">
                          <AlertCircle className="h-3 w-3 mr-1" />
                          Dépassement de {formatCurrency(forecast.actualAmount - forecast.plannedAmount)}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}