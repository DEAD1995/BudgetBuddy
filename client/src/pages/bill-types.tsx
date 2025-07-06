import { BillTypeManager } from "@/components/bill-type-manager";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";

export default function BillTypes() {
  return (
    <div className="p-8">
      <div className="mb-8">
        <div className="flex items-center gap-4 mb-4">
          <Link href="/bills">
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Retour aux Factures
            </Button>
          </Link>
        </div>
        <h2 className="text-3xl font-bold text-gray-900">Types de Factures</h2>
        <p className="text-gray-600 mt-2">Gérez vos types de factures personnalisés</p>
      </div>
      
      <BillTypeManager />
    </div>
  );
}