import { BillForecastSummary } from "@/components/bill-forecast-summary";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";

export default function BillForecasts() {
  return (
    <div className="p-8">
      <div className="flex items-center mb-8">
        <Link href="/bills">
          <Button variant="ghost" className="mr-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retour aux Factures
          </Button>
        </Link>
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Prévisions de Factures</h2>
          <p className="text-gray-600 mt-2">Planifiez et suivez vos prévisions de factures</p>
        </div>
      </div>
      
      <BillForecastSummary />
    </div>
  );
}