import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Wallet, LogOut } from "lucide-react";

export default function Home() {
  const { user } = useAuth();

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center">
            <Wallet className="h-8 w-8 text-primary mr-3" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Budget Personnel</h1>
              <p className="text-gray-600">
                Bienvenue, {user?.firstName || user?.email || "utilisateur"} !
              </p>
            </div>
          </div>
          <Button variant="outline" onClick={handleLogout} className="flex items-center">
            <LogOut className="h-4 w-4 mr-2" />
            Se déconnecter
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Tableau de Bord</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">
              Vous êtes maintenant connecté à votre application de gestion financière.
              Utilisez le menu de navigation pour accéder aux différentes sections :
            </p>
            <ul className="list-disc list-inside space-y-2 text-gray-700">
              <li>Tableau de Bord - Vue d'ensemble de vos finances</li>
              <li>Dépenses - Gérer vos dépenses quotidiennes</li>
              <li>Factures - Suivre vos factures récurrentes et ponctuelles</li>
              <li>Revenus - Enregistrer vos sources de revenus</li>
              <li>Rapports - Analyser vos données financières</li>
              <li>Historique - Consulter l'historique de vos transactions</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}