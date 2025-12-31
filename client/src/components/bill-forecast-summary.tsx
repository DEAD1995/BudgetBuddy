import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { type BillType } from "@shared/schema";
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

interface BillForecast {
  type: string;
  plannedAmount: number;
  actualAmount: number;
  percentage: number;
  description?: string;
  date?: string;
}

export function BillForecastSummary() {
  const { year: currentYear, month: currentMonth } = getCurrentMonth();
  const { toast } = useToast();
  const [forecasts, setForecasts] = useState<BillForecast[]>([]);
  const [newForecast, setNewForecast] = useState<Partial<BillForecast>>({
    type: '',
    plannedAmount: undefined,
    description: '',
    date: ''
  });
  const [isAddingForecast, setIsAddingForecast] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Récupérer les types de factures depuis la base de données
  const { data: billTypes } = useQuery<BillType[]>({
    queryKey: ["/api/bill-types"],
  });

  // Charger les prévisions depuis localStorage
  useEffect(() => {
    const savedForecasts = localStorage.getItem('billForecasts');
    if (savedForecasts) {
      setForecasts(JSON.parse(savedForecasts));
    }
  }, []);

  // Sauvegarder les prévisions dans localStorage
  const saveForecasts = (updatedForecasts: BillForecast[]) => {
    setForecasts(updatedForecasts);
    localStorage.setItem('billForecasts', JSON.stringify(updatedForecasts));
  };

  const addForecast = () => {
    if (!newForecast.type || newForecast.plannedAmount === undefined || newForecast.plannedAmount === 0) {
      toast({
        title: "Erreur",
        description: "Veuillez renseigner le type et le montant prévu.",
        variant: "destructive",
      });
      return;
    }

    const forecast: BillForecast = {
      type: newForecast.type,
      plannedAmount: Number(newForecast.plannedAmount),
      actualAmount: 0,
      percentage: 0,
      description: newForecast.description || '',
      date: newForecast.date || ''
    };

    const updatedForecasts = [...forecasts, forecast];
    saveForecasts(updatedForecasts);
    
    setNewForecast({ type: '', plannedAmount: undefined, description: '', date: '' });
    setIsAddingForecast(false);
    setRefreshKey(prev => prev + 1);
    
    toast({
      title: "Prévision ajoutée",
      description: "La prévision de facture a été ajoutée avec succès.",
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
      description: "La prévision de facture a été supprimée.",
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
              <PieChart className="h-5 w-5 text-purple-600" />
              Prévisions de Factures - {currentMonth}/{currentYear}
            </CardTitle>
            <div className="flex items-center gap-2">
              <Link href="/bill-types">
                <Button
                  variant="outline"
                  size="sm"
                  className="text-purple-600 border-purple-600 hover:bg-purple-50"
                >
                  <Settings className="h-4 w-4 mr-1" />
                  Gérer les types
                </Button>
              </Link>
              <Button
                onClick={() => setIsAddingForecast(!isAddingForecast)}
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white"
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
            <div className="mb-6 p-4 bg-purple-50 border border-purple-200 rounded-lg">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-sm text-gray-600">Total Prévu</p>
                  <p className="text-xl font-bold text-purple-600">{formatCurrency(totalPlanned)}</p>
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
              <h4 className="font-medium mb-4">Nouvelle Prévision de Facture</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <Label htmlFor="type">Type de facture</Label>
                  <Select 
                    value={newForecast.type} 
                    onValueChange={(value) => setNewForecast({...newForecast, type: value})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choisir un type..." />
                    </SelectTrigger>
                    <SelectContent>
                      {billTypes?.map((type) => (
                        <SelectItem key={type.id} value={type.name}>
                          {type.name.charAt(0).toUpperCase() + type.name.slice(1)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="plannedAmount">Montant prévu (€)</Label>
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
                    placeholder="Description de la facture..."
                    rows={2}
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <Button onClick={addForecast} size="sm">Ajouter</Button>
                <Button 
                  variant="outline" 
                  onClick={() => setIsAddingForecast(false)} 
                  size="sm"
                >
                  Annuler
                </Button>
              </div>
            </div>
          )}

          {/* Liste des prévisions */}
          {forecasts.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <PieChart className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>Aucune prévision de facture créée</p>
              <p className="text-sm">Cliquez sur "Ajouter" pour créer votre première prévision</p>
            </div>
          ) : (
            <div className="space-y-4">
              {forecasts.map((forecast, index) => (
                <div 
                  key={index}
                  className={`p-4 border rounded-lg ${getPercentageBgColor(forecast.percentage)}`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900 capitalize">
                        {forecast.type}
                      </h4>
                      {forecast.description && (
                        <p className="text-sm text-gray-600 mt-1">{forecast.description}</p>
                      )}
                      {forecast.date && (
                        <p className="text-xs text-gray-500 mt-1">
                          Prévu le: {new Date(forecast.date).toLocaleDateString('fr-FR')}
                        </p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteForecast(index)}
                      className="text-gray-500 hover:text-red-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                    <div>
                      <Label className="text-sm text-gray-600">Prévu</Label>
                      <p className="font-bold text-purple-600">{formatCurrency(forecast.plannedAmount)}</p>
                    </div>
                    <div>
                      <Label htmlFor={`actual-${index}`} className="text-sm text-gray-600">
                        Montant réel
                      </Label>
                      <Input
                        id={`actual-${index}`}
                        type="number"
                        step="0.01"
                        value={forecast.actualAmount || ''}
                        onChange={(e) => updateActualAmount(index, parseFloat(e.target.value) || 0)}
                        placeholder="0.00"
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label className="text-sm text-gray-600">Écart</Label>
                      <p className={`font-bold ${forecast.actualAmount > forecast.plannedAmount ? 'text-red-600' : 'text-green-600'}`}>
                        {formatCurrency(forecast.actualAmount - forecast.plannedAmount)}
                      </p>
                    </div>
                    <div>
                      <Label className="text-sm text-gray-600">Réalisation</Label>
                      <p className={`font-bold ${getPercentageColor(forecast.percentage)}`}>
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