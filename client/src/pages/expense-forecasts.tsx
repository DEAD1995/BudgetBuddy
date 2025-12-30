import { ExpenseForecastSummary } from "@/components/expense-forecast-summary";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";

export default function ExpenseForecasts() {
  return (
    <div className="p-8">
      <div className="flex items-center mb-8">
        <Link href="/expenses">
          <Button variant="ghost" className="mr-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retour aux Dépenses
          </Button>
        </Link>
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Prévisions de Dépenses</h2>
          <p className="text-gray-600 mt-2">Planifiez et suivez vos prévisions de dépenses</p>
        </div>
      </div>
      
      <ExpenseForecastSummary />
    </div>
  );
}
