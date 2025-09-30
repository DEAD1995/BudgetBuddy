import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Download, FileSpreadsheet, Calendar } from "lucide-react";
import { getCurrentMonth, getMonthName } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

interface ExcelExportProps {
  type: 'expenses' | 'bills' | 'income';
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'sm' | 'default' | 'lg';
  className?: string;
}

export function ExcelExport({ type, variant = 'default', size = 'default', className }: ExcelExportProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState('current-month');
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();
  
  const { year: currentYear, month: currentMonth } = getCurrentMonth();
  
  // Generate period options
  const periodOptions = [
    { value: 'current-month', label: `${getMonthName(currentMonth)} ${currentYear}` },
    { value: 'all', label: 'Toutes les données' },
    ...Array.from({ length: 12 }, (_, i) => {
      const month = i + 1;
      return {
        value: `${currentYear}-${month}`,
        label: `${getMonthName(month)} ${currentYear}`
      };
    })
  ];

  const handleExport = async () => {
    setIsExporting(true);
    
    try {
      let url = `/api/export/${type}`;
      
      if (selectedPeriod !== 'all') {
        if (selectedPeriod === 'current-month') {
          url += `/${currentYear}/${currentMonth}`;
        } else {
          const [year, month] = selectedPeriod.split('-');
          url += `/${year}/${month}`;
        }
      }
      
      // Create a temporary link and trigger download
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast({
        title: "Export réussi",
        description: `Le fichier Excel des ${type === 'expenses' ? 'dépenses' : type === 'bills' ? 'factures' : 'revenus'} a été téléchargé.`,
      });
      
      setIsOpen(false);
    } catch (error) {
      toast({
        title: "Erreur d'export",
        description: "Une erreur est survenue lors de l'export. Veuillez réessayer.",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const buttonText = type === 'expenses' ? 'Exporter Dépenses' : type === 'bills' ? 'Exporter Factures' : 'Exporter Revenus';
  const dialogTitle = type === 'expenses' ? 'Exporter les Dépenses' : type === 'bills' ? 'Exporter les Factures' : 'Exporter les Revenus';
  const dialogDescription = type === 'expenses' 
    ? 'Téléchargez vos dépenses au format Excel pour analyse ou archivage.'
    : type === 'bills'
    ? 'Téléchargez vos factures au format Excel pour analyse ou archivage.'
    : 'Téléchargez vos revenus au format Excel pour analyse ou archivage.';

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant={variant} size={size} className={className}>
          <FileSpreadsheet className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" />
          <span className="hidden sm:inline">{buttonText}</span>
          <span className="sm:hidden">Excel</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Download className="h-5 w-5" />
            {dialogTitle}
          </DialogTitle>
          <DialogDescription>
            {dialogDescription}
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Période à exporter
            </label>
            <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {periodOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div className="flex gap-2 pt-4">
            <Button
              variant="outline"
              onClick={() => setIsOpen(false)}
              className="flex-1"
            >
              Annuler
            </Button>
            <Button
              onClick={handleExport}
              disabled={isExporting}
              className="flex-1 bg-green-600 hover:bg-green-700"
            >
              {isExporting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Export...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" />
                  Télécharger
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}