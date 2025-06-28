import { useQuery } from "@tanstack/react-query";
import { getCurrentMonth, getMonthName, formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Target, Eye, AlertCircle } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Link } from "wouter";

export function ExpenseForecastSummary() {
  const { year: currentYear, month: currentMonth } = getCurrentMonth();

  // Utilisation du localStorage pour stocker les prévisions localement
  const getStoredForecasts = (): Record<string, Record<string, any>> => {
    const stored = localStorage.getItem('expenseForecasts');
    return stored ? JSON.parse(stored) : {};
  };

  const { data: expenses } = useQuery<any[]>({
    queryKey: [`/api/expenses/${currentYear}/${currentMonth}`],
  });

  // Calculer les montants actuels par catégorie
  const expensesByCategory = expenses?.reduce((acc, expense) => {
    acc[expense.category] = (acc[expense.category] || 0) + parseFloat(expense.amount);
    return acc;
  }, {} as Record<string, number>) || {};

  // Obtenir les prévisions pour le mois courant
  const monthKey = `${currentYear}-${currentMonth}`;
  const storedForecasts = getStoredForecasts();
  const monthForecasts = storedForecasts[monthKey] || {};

  // Calculer les totaux
  let totalPlanned = 0;
  Object.values(monthForecasts).forEach((forecast: any) => {
    const amount = typeof forecast === 'number' ? forecast : forecast.amount || 0;
    totalPlanned += amount;
  });
  
  let totalActual = 0;
  Object.values(expensesByCategory).forEach((amount: number) => {
    totalActual += amount;
  });
  const overallPercentage = totalPlanned > 0 ? (totalActual / totalPlanned) * 100 : 0;
  const forecastCount = Object.keys(monthForecasts).length;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Target className="h-5 w-5 text-primary" />
            <CardTitle>Aperçu des Prévisions</CardTitle>
          </div>
          <Link href="/forecasts">
            <Button variant="outline" size="sm" className="gap-2">
              <Eye className="h-4 w-4" />
              Voir tout
            </Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        {forecastCount === 0 ? (
          <div className="text-center py-8">
            <Target className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500 mb-4">Aucune prévision pour ce mois</p>
            <Link href="/forecasts">
              <Button>
                Créer des prévisions
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-lg font-bold text-blue-600">
                  {formatCurrency(totalPlanned)}
                </div>
                <div className="text-sm text-gray-600">Budget prévu</div>
              </div>
              <div>
                <div className="text-lg font-bold text-green-600">
                  {formatCurrency(totalActual)}
                </div>
                <div className="text-sm text-gray-600">Dépensé</div>
              </div>
              <div>
                <div className={`text-lg font-bold ${totalPlanned - totalActual >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatCurrency(totalPlanned - totalActual)}
                </div>
                <div className="text-sm text-gray-600">
                  {totalPlanned - totalActual >= 0 ? 'Restant' : 'Dépassement'}
                </div>
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Progression globale</span>
                <span className={`text-sm font-medium ${overallPercentage > 100 ? 'text-red-600' : 'text-gray-600'}`}>
                  {overallPercentage.toFixed(1)}%
                </span>
              </div>
              <Progress value={Math.min(overallPercentage, 100)} className="h-3" />
              {overallPercentage > 100 && (
                <div className="flex items-center mt-2 text-red-600">
                  <AlertCircle className="h-4 w-4 mr-1" />
                  <span className="text-sm">Budget dépassé</span>
                </div>
              )}
            </div>

            <div className="text-center pt-2">
              <p className="text-sm text-gray-600">
                {forecastCount} prévision{forecastCount > 1 ? 's' : ''} pour {getMonthName(currentMonth)}
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}