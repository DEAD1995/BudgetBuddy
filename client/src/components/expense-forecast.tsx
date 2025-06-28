import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getCurrentMonth, getMonthName, formatCurrency } from "@/lib/utils";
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
} from "@/components/ui/dialog";
import { TrendingUp, Target, AlertCircle, Plus } from "lucide-react";
import { Progress } from "@/components/ui/progress";

interface ExpenseForecast {
  category: string;
  plannedAmount: number;
  actualAmount: number;
  percentage: number;
}

export function ExpenseForecast() {
  const { year: currentYear, month: currentMonth } = getCurrentMonth();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newForecast, setNewForecast] = useState({
    category: "",
    plannedAmount: "",
  });

  // Utilisation du localStorage pour stocker les prévisions localement
  const getStoredForecasts = (): Record<string, Record<string, number>> => {
    const stored = localStorage.getItem('expenseForecasts');
    return stored ? JSON.parse(stored) : {};
  };

  const setStoredForecasts = (forecasts: Record<string, Record<string, number>>) => {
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

  // Obtenir les prévisions pour le mois sélectionné
  const monthKey = `${selectedYear}-${selectedMonth}`;
  const storedForecasts = getStoredForecasts();
  const monthForecasts = storedForecasts[monthKey] || {};

  // Préparer les données de prévision
  const forecastData: ExpenseForecast[] = Object.keys(monthForecasts).map(category => {
    const plannedAmount = monthForecasts[category];
    const actualAmount = expensesByCategory[category] || 0;
    const percentage = plannedAmount > 0 ? (actualAmount / plannedAmount) * 100 : 0;
    
    return {
      category,
      plannedAmount,
      actualAmount,
      percentage,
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
    
    forecasts[monthKey][newForecast.category] = parseFloat(newForecast.plannedAmount);
    setStoredForecasts(forecasts);
    
    setNewForecast({ category: "", plannedAmount: "" });
    setIsDialogOpen(false);
    
    // Force re-render en mettant à jour l'état
    window.location.reload();
  };

  const handleDeleteForecast = (category: string) => {
    const forecasts = getStoredForecasts();
    if (forecasts[monthKey] && forecasts[monthKey][category]) {
      delete forecasts[monthKey][category];
      setStoredForecasts(forecasts);
      window.location.reload();
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Target className="h-5 w-5 text-primary" />
            <CardTitle>Prévisions de Dépenses</CardTitle>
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
            
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-2">
                  <Plus className="h-4 w-4" />
                  Ajouter
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Nouvelle Prévision</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="category">Catégorie</Label>
                    <Select value={newForecast.category} onValueChange={(value) => setNewForecast({ ...newForecast, category: value })}>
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
                  <div className="flex justify-end space-x-2">
                    <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                      Annuler
                    </Button>
                    <Button onClick={handleAddForecast}>
                      Ajouter
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {forecastData.length === 0 ? (
          <div className="text-center py-8">
            <Target className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500 mb-4">Aucune prévision définie pour ce mois</p>
            <p className="text-sm text-gray-400">
              Ajoutez des prévisions de budget pour suivre vos objectifs de dépenses
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Résumé global */}
            <div className="p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium">Budget Global - {getMonthName(selectedMonth)} {selectedYear}</span>
                <div className="text-right">
                  <div className="text-sm text-gray-600">
                    {formatCurrency(totalActual)} / {formatCurrency(totalPlanned)}
                  </div>
                  <div className={`text-sm font-medium ${overallPercentage > 100 ? 'text-red-600' : overallPercentage > 80 ? 'text-orange-600' : 'text-green-600'}`}>
                    {overallPercentage.toFixed(1)}%
                  </div>
                </div>
              </div>
              <Progress value={Math.min(overallPercentage, 100)} className="h-2" />
              {overallPercentage > 100 && (
                <div className="flex items-center mt-2 text-red-600">
                  <AlertCircle className="h-4 w-4 mr-1" />
                  <span className="text-sm">Budget dépassé de {formatCurrency(totalActual - totalPlanned)}</span>
                </div>
              )}
            </div>

            {/* Détails par catégorie */}
            <div className="space-y-4">
              {forecastData.map((forecast) => (
                <div key={forecast.category} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <span className="font-medium capitalize">{forecast.category}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0 text-red-500 hover:text-red-700"
                        onClick={() => handleDeleteForecast(forecast.category)}
                      >
                        ×
                      </Button>
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-gray-600">
                        {formatCurrency(forecast.actualAmount)} / {formatCurrency(forecast.plannedAmount)}
                      </div>
                      <div className={`text-sm font-medium ${forecast.percentage > 100 ? 'text-red-600' : forecast.percentage > 80 ? 'text-orange-600' : 'text-green-600'}`}>
                        {forecast.percentage.toFixed(1)}%
                      </div>
                    </div>
                  </div>
                  <Progress value={Math.min(forecast.percentage, 100)} className="h-2" />
                  {forecast.percentage > 100 && (
                    <div className="text-sm text-red-600 mt-1">
                      Dépassement: {formatCurrency(forecast.actualAmount - forecast.plannedAmount)}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}