import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Wallet, TrendingUp, BarChart3, PieChart } from "lucide-react";

export default function Landing() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-4xl mx-auto text-center">
        <div className="mb-8">
          <div className="flex items-center justify-center mb-4">
            <Wallet className="h-12 w-12 text-primary mr-3" />
            <h1 className="text-4xl font-bold text-gray-900">Budget Personnel</h1>
          </div>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Gérez vos finances personnelles avec simplicité et efficacité. 
            Suivez vos revenus, dépenses et factures en temps réel.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <div className="flex items-center justify-center mb-2">
                <TrendingUp className="h-8 w-8 text-green-600" />
              </div>
              <CardTitle className="text-lg">Suivi des Revenus</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                Enregistrez et catégorisez tous vos revenus facilement
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <div className="flex items-center justify-center mb-2">
                <BarChart3 className="h-8 w-8 text-blue-600" />
              </div>
              <CardTitle className="text-lg">Gestion des Dépenses</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                Analysez vos dépenses par catégorie et optimisez votre budget
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <div className="flex items-center justify-center mb-2">
                <PieChart className="h-8 w-8 text-purple-600" />
              </div>
              <CardTitle className="text-lg">Rapports Détaillés</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                Visualisez vos données financières avec des graphiques clairs
              </p>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-white/90 backdrop-blur-sm max-w-md mx-auto">
          <CardContent className="p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Commencer maintenant
            </h2>
            <p className="text-gray-600 mb-6">
              Connectez-vous avec votre compte Replit pour accéder à votre tableau de bord personnel
            </p>
            <Button 
              onClick={handleLogin}
              className="w-full bg-primary hover:bg-primary/90 text-white py-3"
              size="lg"
            >
              Se connecter
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}