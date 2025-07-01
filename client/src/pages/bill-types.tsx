import { BillTypeManager } from "@/components/bill-type-manager";

export default function BillTypes() {
  return (
    <div className="p-8">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900">Types de Factures</h2>
        <p className="text-gray-600 mt-2">Gérez vos types de factures personnalisés</p>
      </div>
      
      <BillTypeManager />
    </div>
  );
}