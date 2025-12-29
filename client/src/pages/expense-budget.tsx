import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { getCurrentMonth, getMonthName, formatCurrency, getTodayDateString } from "@/lib/utils";
import { type ExpenseCategory, type ExpenseForecast } from "@shared/schema";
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
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Edit, Trash2, TrendingUp, Target } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

export default function ExpenseBudget() {
  const { toast } = useToast();
  const { year: currentYear, month: currentMonth } = getCurrentMonth();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    category: "",
    amount: "",
    description: "",
    date: getTodayDateString(),
  });

  const { data: categories } = useQuery<ExpenseCategory[]>({
    queryKey: ["/api/expense-categories"],
  });

  const { data: forecasts = [] } = useQuery<ExpenseForecast[]>({
    queryKey: [`/api/expense-forecasts/${selectedYear}/${selectedMonth}`],
  });

  const { data: actualExpenses = [] } = useQuery<any[]>({
    queryKey: [`/api/expenses/${selectedYear}/${selectedMonth}`],
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("POST", "/api/expense-forecasts", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/expense-forecasts/${selectedYear}/${selectedMonth}`] });
      toast({ title: "Prévision ajoutée avec succès" });
      resetForm();
      setIsDialogOpen(false);
    },
    onError: () => {
      toast({ title: "Erreur", description: "Impossible d'ajouter la prévision", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("PUT", `/api/expense-forecasts/${editingId}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/expense-forecasts/${selectedYear}/${selectedMonth}`] });
      toast({ title: "Prévision mise à jour avec succès" });
      resetForm();
      setIsDialogOpen(false);
    },
    onError: () => {
      toast({ title: "Erreur", description: "Impossible de mettre à jour la prévision", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("DELETE", `/api/expense-forecasts/${id}`, null);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/expense-forecasts/${selectedYear}/${selectedMonth}`] });
      toast({ title: "Prévision supprimée avec succès" });
    },
    onError: () => {
      toast({ title: "Erreur", description: "Impossible de supprimer la prévision", variant: "destructive" });
    },
  });

  const handleSubmit = () => {
    if (!formData.category || !formData.amount || !formData.date) {
      toast({ title: "Erreur", description: "Veuillez remplir les champs obligatoires", variant: "destructive" });
      return;
    }

    const data = {
      date: formData.date,
      amount: parseFloat(formData.amount),
      description: formData.description || "",
      category: formData.category,
    };

    if (editingId) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (forecast: ExpenseForecast) => {
    setFormData({
      date: forecast.date,
      amount: forecast.amount,
      description: forecast.description || "",
      category: forecast.category,
    });
    setEditingId(forecast.id);
    setIsDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      category: "",
      amount: "",
      description: "",
      date: getTodayDateString(),
    });
    setEditingId(null);
  };

  const calculateTotals = () => {
    const forecastTotal = forecasts.reduce((sum, f) => sum + parseFloat(f.amount), 0);
    const actualTotal = actualExpenses.reduce((sum, e) => sum + parseFloat(e.amount), 0);
    return { forecastTotal, actualTotal, difference: forecastTotal - actualTotal };
  };

  const totals = calculateTotals();

  const categoryBreakdown = forecasts.reduce((acc, f) => {
    const cat = f.category || "autres";
    acc[cat] = (acc[cat] || 0) + parseFloat(f.amount);
    return acc;
  }, {} as Record<string, number>);

  const monthYear = `${getMonthName(selectedMonth)} ${selectedYear}`;

  return (
    <div className="space-y-4 sm:space-y-6 w-full overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 px-3 sm:px-4 lg:px-8">
        <div>
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900" data-testid="page-title">
            Prévisions de Dépenses
          </h2>
          <p className="text-gray-600 mt-2 text-sm sm:text-base">
            Prévoyez vos dépenses mensuelles et comparez-les aux dépenses réelles
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button className="bg-primary hover:bg-blue-700 w-full sm:w-auto" data-testid="button-add-forecast">
              <Plus className="mr-2 h-4 w-4" />
              Ajouter une Prévision
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingId ? "Modifier" : "Ajouter"} une Prévision</DialogTitle>
              <DialogDescription>
                {editingId ? "Mettez à jour les détails de votre prévision de dépense" : "Ajoutez une nouvelle prévision de dépense pour ce mois"}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Date</Label>
                <Input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  data-testid="input-date"
                />
              </div>
              <div>
                <Label>Catégorie</Label>
                <Select value={formData.category} onValueChange={(value) => setFormData({ ...formData, category: value })}>
                  <SelectTrigger data-testid="select-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories?.map((cat) => (
                      <SelectItem key={cat.id} value={cat.name}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Montant</Label>
                <Input
                  type="number"
                  placeholder="0.00"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  data-testid="input-amount"
                />
              </div>
              <div>
                <Label>Description</Label>
                <Textarea
                  placeholder="Description optionnelle"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  data-testid="input-description"
                />
              </div>
              <Button onClick={handleSubmit} className="w-full bg-primary hover:bg-blue-700">
                {editingId ? "Mettre à jour" : "Ajouter"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="px-3 sm:px-4 lg:px-8">
        <Select
          value={`${selectedYear}-${selectedMonth.toString().padStart(2, "0")}`}
          onValueChange={(value) => {
            const [year, month] = value.split("-");
            setSelectedYear(parseInt(year));
            setSelectedMonth(parseInt(month));
          }}
        >
          <SelectTrigger className="w-full sm:w-48" data-testid="select-month">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Array.from({ length: 5 }, (_, i) => currentYear - i).map((year) =>
              Array.from({ length: 12 }, (_, i) => {
                const month = i + 1;
                return (
                  <SelectItem key={`${year}-${month}`} value={`${year}-${month.toString().padStart(2, "0")}`}>
                    {getMonthName(month)} {year}
                  </SelectItem>
                );
              })
            ).flat()}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 px-3 sm:px-4 lg:px-8">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
          <CardContent className="p-4 sm:p-6">
            <div>
              <p className="text-xs uppercase tracking-wide text-blue-600 font-medium">Prévisions Mensuelles</p>
              <p className="text-2xl font-bold text-blue-700 mt-2" data-testid="text-forecast-total">
                {formatCurrency(totals.forecastTotal)}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-red-50 to-red-100 border-red-200">
          <CardContent className="p-4 sm:p-6">
            <div>
              <p className="text-xs uppercase tracking-wide text-red-600 font-medium">Dépenses Réelles</p>
              <p className="text-2xl font-bold text-red-700 mt-2" data-testid="text-actual-total">
                {formatCurrency(totals.actualTotal)}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className={`bg-gradient-to-br ${totals.difference >= 0 ? "from-green-50 to-green-100 border-green-200" : "from-amber-50 to-amber-100 border-amber-200"}`}>
          <CardContent className="p-4 sm:p-6">
            <div>
              <p className={`text-xs uppercase tracking-wide font-medium ${totals.difference >= 0 ? "text-green-600" : "text-amber-600"}`}>
                {totals.difference >= 0 ? "Économies" : "Dépassement"}
              </p>
              <p className={`text-2xl font-bold mt-2 ${totals.difference >= 0 ? "text-green-700" : "text-amber-700"}`} data-testid="text-difference">
                {formatCurrency(Math.abs(totals.difference))}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mx-3 sm:mx-4 lg:mx-8">
        <CardHeader>
          <CardTitle className="text-lg">Prévisions du mois de {monthYear}</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Catégorie</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Montant</TableHead>
                <TableHead className="text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {forecasts.length > 0 ? (
                forecasts.map((forecast) => (
                  <TableRow key={forecast.id} data-testid={`row-forecast-${forecast.id}`}>
                    <TableCell>{forecast.date}</TableCell>
                    <TableCell className="capitalize">{forecast.category}</TableCell>
                    <TableCell className="text-sm text-gray-600">{forecast.description || "-"}</TableCell>
                    <TableCell className="text-right font-semibold">{formatCurrency(parseFloat(forecast.amount))}</TableCell>
                    <TableCell className="text-center space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(forecast)}
                        data-testid={`button-edit-${forecast.id}`}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => deleteMutation.mutate(forecast.id)}
                        data-testid={`button-delete-${forecast.id}`}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                    Aucune prévision pour ce mois
                  </TableCell>
                </TableRow>
              )}
              {forecasts.length > 0 && (
                <TableRow className="bg-gray-50 font-bold">
                  <TableCell colSpan={3}>TOTAL PRÉVISIONS</TableCell>
                  <TableCell className="text-right">{formatCurrency(totals.forecastTotal)}</TableCell>
                  <TableCell></TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {Object.keys(categoryBreakdown).length > 0 && (
        <Card className="mx-3 sm:mx-4 lg:mx-8">
          <CardHeader>
            <CardTitle className="text-lg">Répartition par Catégorie</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(categoryBreakdown).map(([category, amount]) => (
                <div key={category} className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-gray-600 capitalize">{category}</span>
                  <span className="font-semibold">{formatCurrency(amount)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
