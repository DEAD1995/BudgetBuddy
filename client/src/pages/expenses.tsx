import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getCurrentMonth, formatCurrency, formatDate } from "@/lib/utils";
import { type Expense, type ExpenseCategory } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { ExpenseForm } from "@/components/expense-form";
import { ExcelImport } from "@/components/excel-import";
import { ExcelExport } from "@/components/excel-export";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Edit, Trash2, Download, Settings, Target } from "lucide-react";
import { Link } from "wouter";

// Composant pour afficher le résumé mensuel des dépenses
function MonthlyExpensesSummary({ selectedYear, selectedMonth, categoryFilter }: { 
  selectedYear: number; 
  selectedMonth: number; 
  categoryFilter: string;
}) {
  const { data: expenses } = useQuery<Expense[]>({
    queryKey: [`/api/expenses/${selectedYear}/${selectedMonth}`],
  });

  // Filtrer les dépenses par catégorie si une catégorie est sélectionnée
  const filteredExpenses = categoryFilter === "all" 
    ? expenses || []
    : expenses?.filter(expense => expense.category === categoryFilter) || [];

  const total = filteredExpenses.reduce((sum, expense) => sum + parseFloat(expense.amount), 0);
  const count = filteredExpenses.length;
  
  const monthNames = [
    "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
    "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"
  ];

  if (count === 0) {
    return null; // Ne rien afficher s'il n'y a pas de dépenses
  }

  const titleSuffix = categoryFilter === "all" 
    ? "" 
    : ` - ${categoryFilter.charAt(0).toUpperCase() + categoryFilter.slice(1)}`;

  const cardStyle = categoryFilter === "all"
    ? "bg-gradient-to-r from-red-50 to-orange-50 border-red-200"
    : "bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200";

  const textColor = categoryFilter === "all" ? "text-red-600" : "text-blue-600";

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle>
          Résumé des Dépenses - {monthNames[selectedMonth - 1]} {selectedYear}{titleSuffix}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex justify-center">
          <div className={`p-6 border rounded-lg hover:shadow-md transition-shadow w-full max-w-sm ${cardStyle}`}>
            <div className="text-center">
              <p className="text-lg font-medium text-gray-600 mb-2">
                {categoryFilter === "all" ? "Total des dépenses" : `Dépenses ${categoryFilter}`}
              </p>
              <p className={`text-3xl font-bold mb-3 ${textColor}`}>
                {formatCurrency(total)}
              </p>
              <p className="text-sm text-gray-500">
                {count} dépense(s) ce mois-ci
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Composant pour afficher le résumé mensuel par catégorie
function CategoryMonthlyExpensesSummary({ selectedYear, category }: { selectedYear: number; category: string }) {
  const months = Array.from({ length: 12 }, (_, i) => i + 1);
  
  const monthNames = [
    "Jan", "Fév", "Mar", "Avr", "Mai", "Jun",
    "Jul", "Aoû", "Sep", "Oct", "Nov", "Déc"
  ];

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle>
          Dépenses "{category.charAt(0).toUpperCase() + category.slice(1)}" par Mois - {selectedYear}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {months.map((month) => (
            <CategoryMonthCard 
              key={month} 
              year={selectedYear} 
              month={month} 
              category={category}
              monthName={monthNames[month - 1]}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// Composant pour une carte mensuelle de catégorie
function CategoryMonthCard({ year, month, category, monthName }: { 
  year: number; 
  month: number; 
  category: string;
  monthName: string;
}) {
  const { data: expenses } = useQuery<Expense[]>({
    queryKey: [`/api/expenses/${year}/${month}`],
  });

  const categoryExpenses = expenses?.filter(expense => expense.category === category) || [];
  const total = categoryExpenses.reduce((sum, expense) => sum + parseFloat(expense.amount), 0);
  const count = categoryExpenses.length;

  return (
    <div className={`p-3 border rounded-lg transition-all hover:shadow-md ${
      total > 0 
        ? 'bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200' 
        : 'bg-gray-50 border-gray-200'
    }`}>
      <div className="text-center">
        <p className="text-xs font-medium text-gray-600 mb-1">
          {monthName}
        </p>
        <p className={`text-lg font-bold mb-1 ${
          total > 0 ? 'text-blue-600' : 'text-gray-400'
        }`}>
          {total > 0 ? formatCurrency(total) : '0 €'}
        </p>
        <p className="text-xs text-gray-500">
          {count} dép.
        </p>
      </div>
    </div>
  );
}

export default function Expenses() {
  const { year: currentYear, month: currentMonth } = getCurrentMonth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  const { data: categories } = useQuery<ExpenseCategory[]>({
    queryKey: ["/api/expense-categories"],
  });

  const { data: expenses, isLoading } = useQuery<Expense[]>({
    queryKey: [`/api/expenses/${selectedYear}/${selectedMonth}`],
  });

  const deleteExpenseMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/expenses/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/expenses/${selectedYear}/${selectedMonth}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      toast({
        title: "Dépense supprimée",
        description: "La dépense a été supprimée avec succès.",
      });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible de supprimer la dépense.",
        variant: "destructive",
      });
    },
  });

  const updateExpenseMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<Expense> }) => {
      return await apiRequest("PUT", `/api/expenses/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/expenses/${selectedYear}/${selectedMonth}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      setEditingExpense(null);
      toast({
        title: "Dépense modifiée",
        description: "La dépense a été modifiée avec succès.",
      });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible de modifier la dépense.",
        variant: "destructive",
      });
    },
  });

  const filteredExpenses = expenses?.filter(expense => 
    categoryFilter === "all" || expense.category === categoryFilter
  ) || [];

  const handleDelete = (id: number) => {
    if (confirm("Êtes-vous sûr de vouloir supprimer cette dépense ?")) {
      deleteExpenseMutation.mutate(id);
    }
  };

  const handleEdit = (expense: Expense) => {
    setEditingExpense(expense);
  };

  const handleUpdate = (updatedData: Partial<Expense>) => {
    if (editingExpense) {
      updateExpenseMutation.mutate({
        id: editingExpense.id,
        data: updatedData
      });
    }
  };

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-64"></div>
          <div className="h-64 bg-gray-200 rounded-xl"></div>
          <div className="h-96 bg-gray-200 rounded-xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 w-full overflow-hidden">
      <div className="flex flex-col space-y-4 sm:flex-row sm:justify-between sm:items-start sm:space-y-0">
        <div>
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900">Gestion des Dépenses</h2>
          <p className="text-gray-600 mt-2 text-sm sm:text-base">Enregistrez vos dépenses quotidiennes</p>
        </div>
        <div className="flex flex-wrap gap-2 sm:gap-4">
          <Link href="/expense-categories">
            <Button variant="outline" size="sm" className="gap-2 text-xs sm:text-sm">
              <Settings className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">Gérer les</span> Catégories
            </Button>
          </Link>
          <Link href="/expense-forecasts">
            <Button size="sm" className="gap-2 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white border-0 text-xs sm:text-sm">
              <Target className="h-3 w-3 sm:h-4 sm:w-4" />
              Prévisions
            </Button>
          </Link>
          <ExcelImport />
          <ExcelExport type="expenses" variant="outline" size="sm" className="text-xs sm:text-sm" />
        </div>
      </div>

      <ExpenseForm />

      {/* Résumé des dépenses pour le mois sélectionné */}
      <MonthlyExpensesSummary 
        selectedYear={selectedYear} 
        selectedMonth={selectedMonth} 
        categoryFilter={categoryFilter}
      />

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col space-y-4">
            <CardTitle className="text-lg sm:text-xl">Dépenses de {selectedMonth}/{selectedYear}</CardTitle>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3">
              <Select value={String(selectedYear)} onValueChange={(value) => setSelectedYear(Number(value))}>
                <SelectTrigger className="w-full min-w-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="2024">2024</SelectItem>
                  <SelectItem value="2025">2025</SelectItem>
                  <SelectItem value="2026">2026</SelectItem>
                </SelectContent>
              </Select>
              
              <Select value={String(selectedMonth)} onValueChange={(value) => setSelectedMonth(Number(value))}>
                <SelectTrigger className="w-full min-w-0">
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
              
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-full min-w-0 col-span-2 sm:col-span-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toutes catégories</SelectItem>
                  {categories?.map((category) => (
                    <SelectItem key={`expenses-filter-${category.id}`} value={category.name}>
                      {category.name.charAt(0).toUpperCase() + category.name.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <ExcelExport type="expenses" variant="outline" size="sm" className="lg:col-start-4 text-xs" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredExpenses.length === 0 ? (
            <p className="text-gray-500 text-center py-8">
              {categoryFilter !== "all" ? "Aucune dépense dans cette catégorie" : "Aucune dépense ce mois-ci"}
            </p>
          ) : (
            <>
            {/* Mobile Cards View */}
            <div className="block sm:hidden space-y-3">
              {filteredExpenses.map((expense) => (
                <div key={expense.id} className="border border-gray-200 rounded-lg p-4 bg-white">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 text-sm">{expense.description}</p>
                      <p className="text-xs text-gray-500">{formatDate(expense.date)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-destructive">
                        {formatCurrency(parseFloat(expense.amount))}
                      </p>
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">
                      {expense.category.charAt(0).toUpperCase() + expense.category.slice(1)}
                    </span>
                    <div className="flex space-x-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-gray-500 hover:text-primary"
                        onClick={() => handleEdit(expense)}
                      >
                        <Edit className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-gray-500 hover:text-destructive"
                        onClick={() => handleDelete(expense.id)}
                        disabled={deleteExpenseMutation.isPending}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table View */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Date</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Description</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Catégorie</th>
                    <th className="text-right py-3 px-4 font-medium text-gray-600">Montant</th>
                    <th className="text-center py-3 px-4 font-medium text-gray-600">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredExpenses.map((expense) => (
                    <tr key={expense.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 text-gray-700">
                        {formatDate(expense.date)}
                      </td>
                      <td className="py-3 px-4 text-gray-900">{expense.description}</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">
                          {expense.category.charAt(0).toUpperCase() + expense.category.slice(1)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-medium text-destructive">
                        {formatCurrency(parseFloat(expense.amount))}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center space-x-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-gray-500 hover:text-primary"
                            onClick={() => handleEdit(expense)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-gray-500 hover:text-destructive"
                            onClick={() => handleDelete(expense.id)}
                            disabled={deleteExpenseMutation.isPending}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Dialog de modification */}
      <Dialog open={editingExpense !== null} onOpenChange={(open) => !open && setEditingExpense(null)}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Modifier la dépense</DialogTitle>
            <DialogDescription>
              Mettez à jour les détails de votre dépense
            </DialogDescription>
          </DialogHeader>
          {editingExpense && (
            <EditExpenseForm
              expense={editingExpense}
              categories={categories || []}
              onSave={handleUpdate}
              onCancel={() => setEditingExpense(null)}
              isLoading={updateExpenseMutation.isPending}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Composant de formulaire de modification
function EditExpenseForm({ 
  expense, 
  categories, 
  onSave, 
  onCancel, 
  isLoading 
}: {
  expense: Expense;
  categories: ExpenseCategory[];
  onSave: (data: Partial<Expense>) => void;
  onCancel: () => void;
  isLoading: boolean;
}) {
  const [formData, setFormData] = useState({
    description: expense.description === "Dépense importée" ? "" : expense.description,
    amount: expense.amount,
    category: expense.category,
    date: expense.date
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="edit-description">Description</Label>
        <Input
          id="edit-description"
          value={formData.description || ""}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="Description (optionnel)"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="edit-amount">Montant</Label>
        <Input
          id="edit-amount"
          type="number"
          step="0.01"
          value={formData.amount}
          onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="edit-category">Catégorie</Label>
        <Select value={formData.category} onValueChange={(value) => setFormData({ ...formData, category: value })}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {categories.map((category) => (
              <SelectItem key={category.id} value={category.name}>
                {category.name.charAt(0).toUpperCase() + category.name.slice(1)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="edit-date">Date</Label>
        <Input
          id="edit-date"
          type="date"
          value={formData.date}
          onChange={(e) => setFormData({ ...formData, date: e.target.value })}
          required
        />
      </div>

      <div className="flex justify-end space-x-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Annuler
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? "Modification..." : "Modifier"}
        </Button>
      </div>
    </form>
  );
}
