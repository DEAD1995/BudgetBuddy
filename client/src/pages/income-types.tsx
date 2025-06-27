import { IncomeTypeManager } from "@/components/income-type-manager";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Settings } from "lucide-react";
import { Link } from "wouter";

export default function IncomeTypes() {
  return (
    <div className="max-w-7xl mx-auto p-4 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Link href="/income">
              <Button variant="ghost" size="sm" className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Retour aux revenus
              </Button>
            </Link>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <Settings className="h-8 w-8 text-blue-600" />
            Gestion des Types de Revenus
          </h1>
          <p className="text-gray-600 mt-2">Créez et gérez vos catégories de revenus personnalisées</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Configuration des Types</CardTitle>
        </CardHeader>
        <CardContent>
          <IncomeTypeManager />
        </CardContent>
      </Card>
    </div>
  );
}