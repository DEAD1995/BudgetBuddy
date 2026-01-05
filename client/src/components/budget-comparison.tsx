import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { type Bill, type Expense } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";

interface BillForecast {
  type: string;
  plannedAmount: number;
  actualAmount: number;
  percentage: number;
  description?: string;
  date?: string;
}

interface ExpenseForecast {
  category: string;
  plannedAmount: number;
  actualAmount: number;
  percentage: number;
  description?: string;
  date?: string;
}

interface BudgetComparisonProps {
  year: number;
  month: number;
}

export function BudgetComparison({ year, month }: BudgetComparisonProps) {
  const [billForecasts, setBillForecasts] = useState<BillForecast[]>([]);
  const [expenseForecasts, setExpenseForecasts] = useState<ExpenseForecast[]>([]);

  // Fetch real bills data
  const { data: bills } = useQuery<Bill[]>({
    queryKey: [`/api/bills/${year}/${month}`],
  });

  // Fetch real expenses data
  const { data: expenses } = useQuery<Expense[]>({
    queryKey: [`/api/expenses/${year}/${month}`],
  });

  // Load forecasts from localStorage
  useEffect(() => {
    const savedBillForecasts = localStorage.getItem('billForecasts');
    if (savedBillForecasts) {
      setBillForecasts(JSON.parse(savedBillForecasts));
    }

    const savedExpenseForecasts = localStorage.getItem('expenseForecasts');
    if (savedExpenseForecasts) {
      setExpenseForecasts(JSON.parse(savedExpenseForecasts));
    }
  }, []);

  // Group real bills by type
  const realBillsByType: Record<string, number> = {};
  bills?.forEach(bill => {
    if (!realBillsByType[bill.type]) {
      realBillsByType[bill.type] = 0;
    }
    realBillsByType[bill.type] += Number(bill.amount) || 0;
  });

  // Group real expenses by category
  const realExpensesByCategory: Record<string, number> = {};
  expenses?.forEach(expense => {
    if (!realExpensesByCategory[expense.category]) {
      realExpensesByCategory[expense.category] = 0;
    }
    realExpensesByCategory[expense.category] += Number(expense.amount) || 0;
  });

  // Group forecasted bills by type
  const forecastedBillsByType: Record<string, number> = {};
  billForecasts.forEach(forecast => {
    if (!forecastedBillsByType[forecast.type]) {
      forecastedBillsByType[forecast.type] = 0;
    }
    forecastedBillsByType[forecast.type] += forecast.plannedAmount;
  });

  // Group forecasted expenses by category
  const forecastedExpensesByCategory: Record<string, number> = {};
  expenseForecasts.forEach(forecast => {
    if (!forecastedExpensesByCategory[forecast.category]) {
      forecastedExpensesByCategory[forecast.category] = 0;
    }
    forecastedExpensesByCategory[forecast.category] += forecast.plannedAmount;
  });

  // Calculate totals
  const realBillsTotal = Object.values(realBillsByType).reduce((a, b) => a + b, 0);
  const realExpensesTotal = Object.values(realExpensesByCategory).reduce((a, b) => a + b, 0);
  const realGrandTotal = realBillsTotal + realExpensesTotal;

  const forecastedBillsTotal = Object.values(forecastedBillsByType).reduce((a, b) => a + b, 0);
  const forecastedExpensesTotal = Object.values(forecastedExpensesByCategory).reduce((a, b) => a + b, 0);
  const forecastedGrandTotal = forecastedBillsTotal + forecastedExpensesTotal;

  // Get all bill types and expense categories
  const allBillTypes = new Set([...Object.keys(realBillsByType), ...Object.keys(forecastedBillsByType)]);
  const allExpenseCategories = new Set([...Object.keys(realExpensesByCategory), ...Object.keys(forecastedExpensesByCategory)]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Réel Column */}
        <Card>
          <CardHeader>
            <CardTitle className="text-center text-lg sm:text-xl">Réel</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Bills Section */}
            {allBillTypes.size > 0 && (
              <div>
                <h4 className="font-semibold text-gray-900 mb-3">Factures</h4>
                <div className="space-y-2 mb-4">
                  {Array.from(allBillTypes).sort().map(billType => (
                    <div key={billType} className="flex justify-between items-center text-sm sm:text-base">
                      <span className="text-gray-700 capitalize">{billType}</span>
                      <span className="font-medium text-gray-900">
                        {formatCurrency(realBillsByType[billType] || 0)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-gray-200 pt-2 mb-4">
                  <div className="flex justify-between items-center font-semibold text-sm sm:text-base">
                    <span>Sous-total Factures</span>
                    <span className="text-blue-600">{formatCurrency(realBillsTotal)}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Expenses Section */}
            {allExpenseCategories.size > 0 && (
              <div>
                <h4 className="font-semibold text-gray-900 mb-3">Dépenses</h4>
                <div className="space-y-2 mb-4">
                  {Array.from(allExpenseCategories).sort().map(category => (
                    <div key={category} className="flex justify-between items-center text-sm sm:text-base">
                      <span className="text-gray-700 capitalize">{category}</span>
                      <span className="font-medium text-gray-900">
                        {formatCurrency(realExpensesByCategory[category] || 0)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-gray-200 pt-2 mb-4">
                  <div className="flex justify-between items-center font-semibold text-sm sm:text-base">
                    <span>Sous-total Dépenses</span>
                    <span className="text-blue-600">{formatCurrency(realExpensesTotal)}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Grand Total */}
            <div className="border-t-2 border-gray-900 pt-4 mt-4">
              <div className="flex justify-between items-center font-bold text-base sm:text-lg">
                <span>Total dépensé</span>
                <span className="text-gray-900">{formatCurrency(realGrandTotal)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Prévisionnel Column */}
        <Card>
          <CardHeader>
            <CardTitle className="text-center text-lg sm:text-xl">Prévisionnel</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Bills Section */}
            {allBillTypes.size > 0 && (
              <div>
                <h4 className="font-semibold text-gray-900 mb-3">Factures</h4>
                <div className="space-y-2 mb-4">
                  {Array.from(allBillTypes).sort().map(billType => (
                    <div key={billType} className="flex justify-between items-center text-sm sm:text-base">
                      <span className="text-gray-700 capitalize">{billType}</span>
                      <span className="font-medium text-gray-900">
                        {formatCurrency(forecastedBillsByType[billType] || 0)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-gray-200 pt-2 mb-4">
                  <div className="flex justify-between items-center font-semibold text-sm sm:text-base">
                    <span>Sous-total Factures</span>
                    <span className="text-blue-600">{formatCurrency(forecastedBillsTotal)}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Expenses Section */}
            {allExpenseCategories.size > 0 && (
              <div>
                <h4 className="font-semibold text-gray-900 mb-3">Dépenses</h4>
                <div className="space-y-2 mb-4">
                  {Array.from(allExpenseCategories).sort().map(category => (
                    <div key={category} className="flex justify-between items-center text-sm sm:text-base">
                      <span className="text-gray-700 capitalize">{category}</span>
                      <span className="font-medium text-gray-900">
                        {formatCurrency(forecastedExpensesByCategory[category] || 0)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-gray-200 pt-2 mb-4">
                  <div className="flex justify-between items-center font-semibold text-sm sm:text-base">
                    <span>Sous-total Dépenses</span>
                    <span className="text-blue-600">{formatCurrency(forecastedExpensesTotal)}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Grand Total */}
            <div className="border-t-2 border-gray-900 pt-4 mt-4">
              <div className="flex justify-between items-center font-bold text-base sm:text-lg">
                <span>Total :</span>
                <span className="text-gray-900">{formatCurrency(forecastedGrandTotal)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Comparison Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg sm:text-xl">Tableau de Comparaison Détaillé</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm sm:text-base border-collapse">
              <thead>
                <tr className="bg-gray-50 text-left border-b border-gray-200">
                  <th className="p-3 font-semibold text-gray-900">Catégorie / Facture</th>
                  <th className="p-3 font-semibold text-gray-900 text-right">Prévision</th>
                  <th className="p-3 font-semibold text-gray-900 text-right">Réel</th>
                  <th className="p-3 font-semibold text-gray-900 text-right">Écart</th>
                </tr>
              </thead>
              <tbody>
                {/* Factures Rows */}
                <tr className="bg-blue-50/30">
                  <td colSpan={4} className="p-3 font-bold text-blue-700">Factures</td>
                </tr>
                {Array.from(allBillTypes).sort().map(type => {
                  const forecasted = forecastedBillsByType[type] || 0;
                  const real = realBillsByType[type] || 0;
                  const diff = real - forecasted;
                  return (
                    <tr key={type} className="border-b border-gray-100 hover:bg-gray-50/50">
                      <td className="p-3 text-gray-700 capitalize">{type}</td>
                      <td className="p-3 text-right text-gray-900">{formatCurrency(forecasted)}</td>
                      <td className="p-3 text-right text-gray-900">{formatCurrency(real)}</td>
                      <td className={`p-3 text-right font-medium ${diff > 0 ? 'text-red-600' : diff < 0 ? 'text-green-600' : 'text-gray-500'}`}>
                        {diff > 0 ? '+' : ''}{formatCurrency(diff)}
                      </td>
                    </tr>
                  );
                })}

                {/* Dépenses Rows */}
                <tr className="bg-red-50/30">
                  <td colSpan={4} className="p-3 font-bold text-red-700">Dépenses</td>
                </tr>
                {Array.from(allExpenseCategories).sort().map(category => {
                  const forecasted = forecastedExpensesByCategory[category] || 0;
                  const real = realExpensesByCategory[category] || 0;
                  const diff = real - forecasted;
                  return (
                    <tr key={category} className="border-b border-gray-100 hover:bg-gray-50/50">
                      <td className="p-3 text-gray-700 capitalize">{category}</td>
                      <td className="p-3 text-right text-gray-900">{formatCurrency(forecasted)}</td>
                      <td className="p-3 text-right text-gray-900">{formatCurrency(real)}</td>
                      <td className={`p-3 text-right font-medium ${diff > 0 ? 'text-red-600' : diff < 0 ? 'text-green-600' : 'text-gray-500'}`}>
                        {diff > 0 ? '+' : ''}{formatCurrency(diff)}
                      </td>
                    </tr>
                  );
                })}

                {/* Totals Row */}
                <tr className="bg-gray-100 font-bold border-t-2 border-gray-200">
                  <td className="p-3 text-gray-900">Total Général</td>
                  <td className="p-3 text-right text-gray-900">{formatCurrency(forecastedGrandTotal)}</td>
                  <td className="p-3 text-right text-gray-900">{formatCurrency(realGrandTotal)}</td>
                  <td className={`p-3 text-right ${realGrandTotal > forecastedGrandTotal ? 'text-red-700' : 'text-green-700'}`}>
                    {realGrandTotal > forecastedGrandTotal ? '+' : ''}{formatCurrency(realGrandTotal - forecastedGrandTotal)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
  );
}
