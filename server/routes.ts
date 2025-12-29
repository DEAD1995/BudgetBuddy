import type { Express, Request } from "express";
import { createServer, type Server } from "http";
import * as XLSX from "xlsx";
import { storage } from "./storage";
import { 
  insertExpenseSchema, 
  insertBillSchema, 
  insertIncomeSchema, 
  insertExpenseCategorySchema, 
  insertIncomeTypeSchema, 
  loginSchema, 
  registerSchema,
  insertWalletConnectionSchema,
  insertCategorizationRuleSchema,
  insertExpenseForecastSchema,
  type LoginData, 
  type RegisterData 
} from "@shared/schema";
import bcrypt from "bcryptjs";
import { db } from "./db";
import { users, categorizationRules } from "@shared/schema";
import { eq } from "drizzle-orm";
import "./types"; // Import session types
import { WalletService } from "./services/walletService";
import { TransactionSyncService } from "./services/transactionSyncService";

export async function registerRoutes(app: Express): Promise<Server> {
  // Expenses routes
  app.get("/api/expenses", async (req, res) => {
    try {
      const expenses = await storage.getExpenses();
      res.json(expenses);
    } catch (error) {
      res.status(500).json({ message: "Erreur lors de la récupération des dépenses" });
    }
  });

  app.get("/api/expenses/:year/:month", async (req, res) => {
    try {
      const year = parseInt(req.params.year);
      const month = parseInt(req.params.month);
      const expenses = await storage.getExpensesByMonth(year, month);
      res.json(expenses);
    } catch (error) {
      res.status(500).json({ message: "Erreur lors de la récupération des dépenses du mois" });
    }
  });

  app.post("/api/expenses", async (req, res) => {
    try {
      const validated = insertExpenseSchema.parse(req.body);
      const expense = await storage.createExpense(validated);
      res.json(expense);
    } catch (error) {
      res.status(400).json({ message: "Données invalides pour la dépense" });
    }
  });

  app.put("/api/expenses/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validated = insertExpenseSchema.partial().parse(req.body);
      const expense = await storage.updateExpense(id, validated);
      if (!expense) {
        return res.status(404).json({ message: "Dépense non trouvée" });
      }
      res.json(expense);
    } catch (error) {
      res.status(400).json({ message: "Données invalides pour la mise à jour" });
    }
  });

  app.delete("/api/expenses/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteExpense(id);
      if (!success) {
        return res.status(404).json({ message: "Dépense non trouvée" });
      }
      res.json({ message: "Dépense supprimée avec succès" });
    } catch (error) {
      res.status(500).json({ message: "Erreur lors de la suppression" });
    }
  });

  // Bills routes
  app.get("/api/bills", async (req, res) => {
    try {
      const bills = await storage.getBills();
      res.json(bills);
    } catch (error) {
      res.status(500).json({ message: "Erreur lors de la récupération des factures" });
    }
  });

  app.get("/api/bills/:year/:month", async (req, res) => {
    try {
      const year = parseInt(req.params.year);
      const month = parseInt(req.params.month);
      const bills = await storage.getBillsByMonth(year, month);
      res.json(bills);
    } catch (error) {
      res.status(500).json({ message: "Erreur lors de la récupération des factures du mois" });
    }
  });

  app.post("/api/bills", async (req, res) => {
    try {
      const validated = insertBillSchema.parse(req.body);
      const bill = await storage.createBill(validated);
      res.json(bill);
    } catch (error) {
      res.status(400).json({ message: "Données invalides pour la facture" });
    }
  });

  app.put("/api/bills/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validated = insertBillSchema.partial().parse(req.body);
      const bill = await storage.updateBill(id, validated);
      if (!bill) {
        return res.status(404).json({ message: "Facture non trouvée" });
      }
      res.json(bill);
    } catch (error) {
      res.status(400).json({ message: "Données invalides pour la mise à jour" });
    }
  });

  app.delete("/api/bills/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteBill(id);
      if (!success) {
        return res.status(404).json({ message: "Facture non trouvée" });
      }
      res.json({ message: "Facture supprimée avec succès" });
    } catch (error) {
      res.status(500).json({ message: "Erreur lors de la suppression" });
    }
  });

  // Income routes
  app.get("/api/income", async (req, res) => {
    try {
      const income = await storage.getIncome();
      res.json(income);
    } catch (error) {
      res.status(500).json({ message: "Erreur lors de la récupération des revenus" });
    }
  });

  app.get("/api/income/:year/:month", async (req, res) => {
    try {
      const year = parseInt(req.params.year);
      const month = parseInt(req.params.month);
      const income = await storage.getIncomeByMonth(year, month);
      res.json(income);
    } catch (error) {
      res.status(500).json({ message: "Erreur lors de la récupération des revenus du mois" });
    }
  });

  app.post("/api/income", async (req, res) => {
    try {
      const validated = insertIncomeSchema.parse(req.body);
      const income = await storage.createIncome(validated);
      res.json(income);
    } catch (error) {
      res.status(400).json({ message: "Données invalides pour le revenu" });
    }
  });

  app.put("/api/income/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validated = insertIncomeSchema.partial().parse(req.body);
      const income = await storage.updateIncome(id, validated);
      if (!income) {
        return res.status(404).json({ message: "Revenu non trouvé" });
      }
      res.json(income);
    } catch (error) {
      res.status(400).json({ message: "Données invalides pour la mise à jour" });
    }
  });

  app.delete("/api/income/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteIncome(id);
      if (!success) {
        return res.status(404).json({ message: "Revenu non trouvé" });
      }
      res.json({ message: "Revenu supprimé avec succès" });
    } catch (error) {
      res.status(500).json({ message: "Erreur lors de la suppression" });
    }
  });

  // Analytics routes
  app.get("/api/stats/:year/:month", async (req, res) => {
    try {
      const year = parseInt(req.params.year);
      const month = parseInt(req.params.month);
      const stats = await storage.getMonthlyStats(year, month);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Erreur lors de la récupération des statistiques" });
    }
  });

  app.get("/api/transactions", async (req, res) => {
    try {
      const transactions = await storage.getAllTransactions();
      res.json(transactions);
    } catch (error) {
      res.status(500).json({ message: "Erreur lors de la récupération des transactions" });
    }
  });

  app.get("/api/transactions/:year/:month", async (req, res) => {
    try {
      const year = parseInt(req.params.year);
      const month = parseInt(req.params.month);
      const transactions = await storage.getTransactionsByMonth(year, month);
      res.json(transactions);
    } catch (error) {
      res.status(500).json({ message: "Erreur lors de la récupération des transactions du mois" });
    }
  });

  app.get("/api/categories/:year/:month", async (req, res) => {
    try {
      const year = parseInt(req.params.year);
      const month = parseInt(req.params.month);
      const breakdown = await storage.getCategoryBreakdown(year, month);
      res.json(breakdown);
    } catch (error) {
      res.status(500).json({ message: "Erreur lors de la récupération de la répartition par catégorie" });
    }
  });

  // Expense Categories routes
  app.get("/api/expense-categories", async (req, res) => {
    try {
      const categories = await storage.getExpenseCategories();
      res.json(categories);
    } catch (error) {
      res.status(500).json({ message: "Erreur lors de la récupération des catégories" });
    }
  });

  app.post("/api/expense-categories", async (req, res) => {
    try {
      const validated = insertExpenseCategorySchema.parse(req.body);
      const category = await storage.createExpenseCategory(validated);
      res.json(category);
    } catch (error) {
      res.status(400).json({ message: "Données invalides pour la catégorie" });
    }
  });

  app.put("/api/expense-categories/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validated = insertExpenseCategorySchema.partial().parse(req.body);
      const category = await storage.updateExpenseCategory(id, validated);
      if (!category) {
        return res.status(404).json({ message: "Catégorie non trouvée" });
      }
      res.json(category);
    } catch (error) {
      res.status(400).json({ message: "Données invalides pour la mise à jour" });
    }
  });

  app.delete("/api/expense-categories/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteExpenseCategory(id);
      if (!success) {
        return res.status(404).json({ message: "Catégorie non trouvée ou catégorie par défaut" });
      }
      res.json({ message: "Catégorie supprimée avec succès" });
    } catch (error) {
      res.status(500).json({ message: "Erreur lors de la suppression" });
    }
  });

  // Income Types routes
  app.get("/api/income-types", async (req, res) => {
    try {
      const types = await storage.getIncomeTypes();
      res.json(types);
    } catch (error) {
      res.status(500).json({ message: "Erreur lors de la récupération des types de revenus" });
    }
  });

  app.post("/api/income-types", async (req, res) => {
    try {
      const validated = insertIncomeTypeSchema.parse(req.body);
      const type = await storage.createIncomeType(validated);
      res.json(type);
    } catch (error) {
      res.status(400).json({ message: "Données invalides pour le type de revenu" });
    }
  });

  app.put("/api/income-types/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validated = insertIncomeTypeSchema.partial().parse(req.body);
      const type = await storage.updateIncomeType(id, validated);
      if (!type) {
        return res.status(404).json({ message: "Type de revenu non trouvé" });
      }
      res.json(type);
    } catch (error) {
      res.status(400).json({ message: "Données invalides pour la mise à jour" });
    }
  });

  app.delete("/api/income-types/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteIncomeType(id);
      if (!success) {
        return res.status(404).json({ message: "Type de revenu non trouvé ou type par défaut" });
      }
      res.json({ message: "Type de revenu supprimé avec succès" });
    } catch (error) {
      res.status(500).json({ message: "Erreur lors de la suppression" });
    }
  });

  // Excel Import routes
  app.post("/api/upload/expenses", async (req: Request, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "Aucun fichier fourni" });
      }

      const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json(worksheet);

      const importedExpenses = [];
      const errors = [];

      for (let i = 0; i < data.length; i++) {
        const row = data[i] as any;
        
        // Skip completely empty rows
        const rowValues = Object.values(row).filter(val => val !== null && val !== undefined && String(val).trim() !== '');
        if (rowValues.length === 0) {
          console.log(`Skipping empty row ${i + 2}`);
          continue;
        }
        
        try {

          
          // Process amount more carefully - check all possible column names
          let rawAmount = null;
          const amountKeys = Object.keys(row).filter(key => 
            key.toLowerCase().includes('amount') || 
            key.toLowerCase().includes('montant') || 
            key.toLowerCase().includes('prix') || 
            key.toLowerCase().includes('cout') ||
            key.toLowerCase().includes('valeur') ||
            key.toLowerCase().includes('total')
          );
          
          // If we found potential amount columns, use the first one
          if (amountKeys.length > 0) {
            rawAmount = row[amountKeys[0]];
          } else {
            // Fallback to specific column names
            rawAmount = row.amount || row.montant || row.Montant || row.MONTANT || row.Amount || row.prix || row.Prix || row.cout || row.Cout;
            
            // If still no amount found, try to auto-detect by content
            if (rawAmount === null || rawAmount === undefined) {
              const allKeys = Object.keys(row);
              // Look for numeric values that could be amounts
              for (const key of allKeys) {
                const value = row[key];
                if (value && (
                  (typeof value === 'number' && value > 0 && value < 1000000) ||
                  (typeof value === 'string' && /^[\d\s,.']+$/.test(value.replace(/\s/g, '')))
                )) {
                  // Skip if this looks like a date
                  if (!(typeof value === 'number' && value > 40000 && value < 50000)) {
                    rawAmount = value;
                    console.log(`Auto-detected amount column: ${key} = ${value}`);
                    break;
                  }
                }
              }
            }
          }
          
          let processedAmount = '0';
          
          if (rawAmount !== undefined && rawAmount !== null && rawAmount !== '') {
            // Convert to string and clean up common formatting
            let amountStr = String(rawAmount).trim();
            
            // Remove common currency symbols and spaces
            amountStr = amountStr.replace(/[€$£¥₹\s]/g, '');
            
            // Replace comma with dot for decimal separator (French format: 12,50 -> 12.50)
            amountStr = amountStr.replace(',', '.');
            
            // Remove any remaining non-numeric characters except dots and minus
            amountStr = amountStr.replace(/[^0-9.-]/g, '');
            
            // Parse as float and convert back to string
            const numericAmount = parseFloat(amountStr);
            if (!isNaN(numericAmount) && numericAmount >= 0) {
              processedAmount = numericAmount.toFixed(2);
            } else {
              throw new Error(`Montant invalide: ${rawAmount}`);
            }
          } else {
            throw new Error('Montant manquant ou invalide');
          }

          // Process date more carefully - check all possible column names and positions
          let rawDate = null;
          const dateKeys = Object.keys(row).filter(key => 
            key.toLowerCase().includes('date') || 
            key.toLowerCase().includes('jour') ||
            key.toLowerCase().includes('day')
          );
          
          if (dateKeys.length > 0) {
            rawDate = row[dateKeys[0]];
          } else {
            // Try standard column names
            rawDate = row.date || row.Date || row.DATE;
            
            // If still no date found, try to detect by position or content
            if (!rawDate) {
              const allKeys = Object.keys(row);
              // Try first column that looks like a date (contains numbers or date-like patterns)
              for (const key of allKeys) {
                const value = row[key];
                if (value && (
                  (typeof value === 'number' && value > 40000 && value < 50000) || // Excel date serial
                  (typeof value === 'string' && (
                    /\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4}/.test(value) ||
                    /\d{1,2}\s+[a-zA-Zàâäçéèêëïîôùûüÿñæœ]+\.?\s+\d{4}/.test(value)
                  ))
                )) {
                  rawDate = value;
                  console.log(`Auto-detected date column: ${key} = ${value}`);
                  break;
                }
              }
            }
          }

          // Auto-detect description and category
          let description = row.description || row.Description || row.DESCRIPTION;
          let category = row.category || row.categorie || row.Category || row.Categorie;
          
          if (!description || !category) {
            const allKeys = Object.keys(row);
            const usedKeys = new Set();
            
            // Mark already used keys
            if (rawDate !== null) {
              for (const key of allKeys) {
                if (row[key] === rawDate) {
                  usedKeys.add(key);
                  break;
                }
              }
            }
            if (rawAmount !== null) {
              for (const key of allKeys) {
                if (row[key] === rawAmount) {
                  usedKeys.add(key);
                  break;
                }
              }
            }
            
            // Find remaining text columns for description and category
            const textColumns = allKeys.filter(key => {
              const value = row[key];
              return !usedKeys.has(key) && value && typeof value === 'string' && value.trim() !== '';
            });
            
            if (!description && textColumns.length > 0) {
              description = row[textColumns[0]];
              console.log(`Auto-detected description column: ${textColumns[0]} = ${description}`);
            }
            
            if (!category && textColumns.length > 1) {
              category = row[textColumns[1]];
              console.log(`Auto-detected category column: ${textColumns[1]} = ${category}`);
            }
          }

          const expenseData = {
            date: rawDate,
            amount: processedAmount,
            description: description || 'Dépense importée',
            category: category || 'autres',
          };

          // Validate and parse date format (supports DD-MM-YYYY and YYYY-MM-DD)
          if (expenseData.date) {
            let date: Date | undefined;
            const dateStr = String(expenseData.date).trim();
            console.log(`Processing date: "${dateStr}"`);
            
            // Check if it's an Excel serial number (numeric value like 45717)
            const excelSerialNumber = parseFloat(dateStr);
            if (!isNaN(excelSerialNumber) && excelSerialNumber > 1 && excelSerialNumber < 100000 && !dateStr.includes(' ')) {
              // Convert Excel serial number to JavaScript Date (only if it's pure numeric, not text with spaces)
              // Excel epoch is January 1, 1900 (but Excel incorrectly treats 1900 as a leap year)
              const excelEpoch = new Date(1900, 0, 1);
              date = new Date(excelEpoch.getTime() + (excelSerialNumber - 2) * 24 * 60 * 60 * 1000);
              console.log(`Parsed Excel serial format: ${dateStr} -> ${date.toISOString()}`);
            }
            // Check for DD-MM-YY format (01-mars-25)
            else if (dateStr.match(/^(\d{1,2})[-\/]([a-zA-Zàâäçéèêëïîôùûüÿñæœ]+)[-\/](\d{2})$/i)) {
              const ddmmyyMatch = dateStr.match(/^(\d{1,2})[-\/]([a-zA-Zàâäçéèêëïîôùûüÿñæœ]+)[-\/](\d{2})$/i);
              if (ddmmyyMatch) {
                const day = parseInt(ddmmyyMatch[1], 10);
                const monthName = ddmmyyMatch[2].toLowerCase();
                let year = parseInt(ddmmyyMatch[3], 10);
                
                // Convert 2-digit year to 4-digit (assuming 20xx for years 00-99)
                if (year < 100) {
                  year = year < 50 ? 2000 + year : 1900 + year;
                }
                
                const frenchMonths: Record<string, string> = {
                  'janv.': '01', 'janvier': '01', 'jan': '01',
                  'févr.': '02', 'février': '02', 'fev.': '02', 'fevrier': '02', 'feb': '02', 'mars': '03', 'mar': '03',
                  'avr.': '04', 'avril': '04', 'apr': '04',
                  'mai': '05', 'may': '05',
                  'juin': '06', 'jun': '06',
                  'juil.': '07', 'juillet': '07', 'jul': '07',
                  'août': '08', 'aout': '08', 'aoû.': '08', 'aug': '08',
                  'sept.': '09', 'septembre': '09', 'sep': '09',
                  'oct.': '10', 'octobre': '10',
                  'nov.': '11', 'novembre': '11',
                  'déc.': '12', 'décembre': '12', 'dec': '12', 'decembre': '12'
                };
                
                const month = frenchMonths[monthName];
                if (month && day >= 1 && day <= 31 && year >= 1900 && year <= 2100) {
                  date = new Date(year, parseInt(month) - 1, day);
                  console.log(`Parsed DD-month-YY format: ${dateStr} -> ${date.toISOString()}`);
                }
              }
            }
            // Check if it's DD-MM-YYYY or DD/MM/YYYY format
            else if (dateStr.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/)) {
              const ddmmyyyy = dateStr.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/);
              if (ddmmyyyy) {
                const day = parseInt(ddmmyyyy[1], 10);
                const month = parseInt(ddmmyyyy[2], 10);
                const year = parseInt(ddmmyyyy[3], 10);
                
                // Validate reasonable date ranges
                if (day >= 1 && day <= 31 && month >= 1 && month <= 12 && year >= 1900 && year <= 2100) {
                  date = new Date(year, month - 1, day); // JavaScript months are 0-indexed
                  console.log(`Parsed DD-MM-YYYY format: ${dateStr} -> ${date.toISOString()}`);
                } else {
                  throw new Error(`Date invalide: ${expenseData.date}`);
                }
              }
            } else {
              // Try parsing French format dates (e.g., "1 févr. 2025", "23 janv. 2025")
              const frenchMonths: Record<string, string> = {
                'janv.': '01', 'janvier': '01',
                'févr.': '02', 'février': '02', 'fev.': '02', 'fevrier': '02',
                'mars': '03', 'mar.': '03',
                'avr.': '04', 'avril': '04',
                'mai': '05',
                'juin': '06', 'jun.': '06',
                'juil.': '07', 'juillet': '07',
                'août': '08', 'aout': '08', 'aoû.': '08',
                'sept.': '09', 'septembre': '09', 'sep.': '09',
                'oct.': '10', 'octobre': '10',
                'nov.': '11', 'novembre': '11',
                'déc.': '12', 'décembre': '12', 'dec.': '12', 'decembre': '12'
              };
              
              // More flexible regex to handle various formats
              const frenchDateMatch = dateStr.match(/^(\d{1,2})\s+([a-zA-Zàâäçéèêëïîôùûüÿñæœ]+\.?)\s+(\d{4})$/i);
              if (frenchDateMatch) {
                const day = parseInt(frenchDateMatch[1], 10);
                const monthName = frenchDateMatch[2].toLowerCase();
                const year = parseInt(frenchDateMatch[3], 10);
                const month = frenchMonths[monthName];
                
                if (month && day >= 1 && day <= 31 && year >= 1900 && year <= 2100) {
                  date = new Date(year, parseInt(month) - 1, day);
                  console.log(`Parsed French format: ${dateStr} -> ${date.toISOString()}`);
                } else {
                  console.log(`Failed to parse French date: ${dateStr}, month: ${monthName}, found: ${month}`);
                }
              }
              
              if (!date || isNaN(date.getTime())) {
                // Try default parsing (YYYY-MM-DD, etc.)
                date = new Date(expenseData.date);
              }
            }
            
            if (date && !isNaN(date.getTime())) {
              expenseData.date = date.toISOString().split('T')[0];
            } else {
              throw new Error(`Date invalide: ${expenseData.date} (formats supportés: DD-MM-YYYY, DD/MM/YYYY, "01-mars-25" ou "1 févr. 2025")`);
            }
          } else {
            throw new Error('Date manquante');
          }

          const validated = insertExpenseSchema.parse(expenseData);
          const expense = await storage.createExpense(validated);
          importedExpenses.push(expense);
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue';
          
          // Get all possible date values for debugging
          const allDateFields = Object.keys(row).filter(key => 
            key.toLowerCase().includes('date') || 
            key.toLowerCase().includes('jour') ||
            key.toLowerCase().includes('day')
          );
          
          // Get all possible amount values for debugging  
          const allAmountFields = Object.keys(row).filter(key => 
            key.toLowerCase().includes('amount') || 
            key.toLowerCase().includes('montant') || 
            key.toLowerCase().includes('prix') || 
            key.toLowerCase().includes('cout')
          );
          
          console.log(`Error on row ${i + 2}:`, {
            error: errorMessage,
            availableFields: Object.keys(row),
            dateFields: allDateFields.map(key => ({ [key]: row[key] })),
            amountFields: allAmountFields.map(key => ({ [key]: row[key] })),
            rowData: row
          });
          
          errors.push({ 
            row: i + 2, // +2 because Excel rows start at 1 and we have a header row
            data: {
              date: row.date || row.Date || row.DATE || 'Non spécifié',
              amount: row.amount || row.montant || row.Montant || row.MONTANT || 'Non spécifié',
              description: row.description || row.Description || row.DESCRIPTION || 'Non spécifié',
              category: row.category || row.categorie || row.Category || row.Categorie || 'Non spécifié'
            },
            error: errorMessage
          });
        }
      }

      res.json({
        success: true,
        imported: importedExpenses.length,
        errors: errors.length,
        details: { importedExpenses, errors }
      });
    } catch (error) {
      res.status(500).json({ message: "Erreur lors de l'importation du fichier Excel" });
    }
  });

  app.post("/api/upload/bills", async (req: Request, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "Aucun fichier fourni" });
      }

      const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json(worksheet);

      const importedBills = [];
      const errors = [];

      for (let i = 0; i < data.length; i++) {
        const row = data[i] as any;
        try {
          // Process amount more carefully (same logic as expenses)
          let rawAmount = row.amount || row.montant || row.Montant || row.MONTANT || row.Amount || row.prix || row.Prix || row.cout || row.Cout;
          let processedAmount = '0';
          
          if (rawAmount !== undefined && rawAmount !== null && rawAmount !== '') {
            // Convert to string and clean up common formatting
            let amountStr = String(rawAmount).trim();
            
            // Remove common currency symbols and spaces
            amountStr = amountStr.replace(/[€$£¥₹\s]/g, '');
            
            // Replace comma with dot for decimal separator (French format: 12,50 -> 12.50)
            amountStr = amountStr.replace(',', '.');
            
            // Remove any remaining non-numeric characters except dots and minus
            amountStr = amountStr.replace(/[^0-9.-]/g, '');
            
            // Parse as float and convert back to string
            const numericAmount = parseFloat(amountStr);
            if (!isNaN(numericAmount) && numericAmount >= 0) {
              processedAmount = numericAmount.toFixed(2);
            } else {
              throw new Error(`Montant invalide: ${rawAmount}`);
            }
          } else {
            throw new Error('Montant manquant ou invalide');
          }

          const billData = {
            date: row.date || row.Date || row.DATE,
            amount: processedAmount,
            description: row.description || row.Description || row.DESCRIPTION || 'Facture importée',
            type: row.type || row.Type || row.TYPE || 'ponctuelle',
          };

          // Validate and parse date format (supports DD-MM-YYYY and YYYY-MM-DD)
          if (billData.date) {
            let date;
            const dateStr = String(billData.date).trim();
            
            // Check if it's DD-MM-YYYY or DD/MM/YYYY format
            const ddmmyyyy = dateStr.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/);
            if (ddmmyyyy) {
              const day = parseInt(ddmmyyyy[1], 10);
              const month = parseInt(ddmmyyyy[2], 10);
              const year = parseInt(ddmmyyyy[3], 10);
              
              // Validate reasonable date ranges
              if (day >= 1 && day <= 31 && month >= 1 && month <= 12 && year >= 1900 && year <= 2100) {
                date = new Date(year, month - 1, day); // JavaScript months are 0-indexed
              } else {
                throw new Error(`Date invalide: ${billData.date}`);
              }
            } else {
              // Try default parsing (YYYY-MM-DD, etc.)
              date = new Date(billData.date);
            }
            
            if (!isNaN(date.getTime())) {
              billData.date = date.toISOString().split('T')[0];
            } else {
              throw new Error(`Date invalide: ${billData.date}`);
            }
          } else {
            throw new Error('Date manquante');
          }

          // Validate type
          if (!['recurrente', 'ponctuelle'].includes(billData.type)) {
            billData.type = 'ponctuelle';
          }

          const validated = insertBillSchema.parse(billData);
          const bill = await storage.createBill(validated);
          importedBills.push(bill);
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue';
          errors.push({ 
            row: i + 2, // +2 because Excel rows start at 1 and we have a header row
            data: {
              date: row.date || row.Date || row.DATE || 'Non spécifié',
              amount: row.amount || row.montant || row.Montant || row.MONTANT || 'Non spécifié',
              description: row.description || row.Description || row.DESCRIPTION || 'Non spécifié',
              type: row.type || row.Type || row.TYPE || 'Non spécifié'
            },
            error: errorMessage
          });
        }
      }

      res.json({
        success: true,
        imported: importedBills.length,
        errors: errors.length,
        details: { importedBills, errors }
      });
    } catch (error) {
      res.status(500).json({ message: "Erreur lors de l'importation du fichier Excel" });
    }
  });

  // Bill Types routes
  app.get("/api/bill-types", async (_req, res) => {
    try {
      const billTypes = await storage.getBillTypes();
      res.json(billTypes);
    } catch (error) {
      res.status(500).json({ message: "Erreur lors de la récupération des types de factures" });
    }
  });

  app.post("/api/bill-types", async (req, res) => {
    try {
      const billType = await storage.createBillType(req.body);
      res.json(billType);
    } catch (error) {
      res.status(500).json({ message: "Erreur lors de la création du type de facture" });
    }
  });

  app.put("/api/bill-types/:id", async (req, res) => {
    try {
      const billType = await storage.updateBillType(parseInt(req.params.id), req.body);
      if (!billType) {
        res.status(404).json({ message: "Type de facture introuvable" });
        return;
      }
      res.json(billType);
    } catch (error) {
      res.status(500).json({ message: "Erreur lors de la modification du type de facture" });
    }
  });

  app.delete("/api/bill-types/:id", async (req, res) => {
    try {
      const success = await storage.deleteBillType(parseInt(req.params.id));
      if (!success) {
        res.status(404).json({ message: "Type de facture introuvable ou non supprimable" });
        return;
      }
      res.json({ message: "Type de facture supprimé" });
    } catch (error) {
      res.status(500).json({ message: "Erreur lors de la suppression du type de facture" });
    }
  });

  // Authentication routes
  app.post("/api/auth/register", async (req, res) => {
    try {
      const { email, password, firstName, lastName } = registerSchema.parse(req.body);
      
      // Check if user already exists
      const [existingUser] = await db.select().from(users).where(eq(users.email, email));
      
      if (existingUser) {
        return res.status(400).json({ message: "Un utilisateur avec cet email existe déjà" });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);
      
      // Generate unique ID
      const userId = Date.now().toString();
      
      // Create user
      const [newUser] = await db.insert(users).values({
        id: userId,
        email,
        password: hashedPassword,
        firstName,
        lastName,
        createdAt: new Date(),
        updatedAt: new Date()
      }).returning();
      
      // Store user in session
      req.session.userId = newUser.id;
      
      res.json({ 
        success: true, 
        user: { 
          id: newUser.id, 
          email: newUser.email, 
          firstName: newUser.firstName,
          lastName: newUser.lastName 
        } 
      });
    } catch (error) {
      res.status(400).json({ message: "Données d'inscription invalides" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = loginSchema.parse(req.body);
      
      const [user] = await db.select().from(users).where(eq(users.email, email));
      
      if (!user) {
        return res.status(401).json({ message: "Email ou mot de passe incorrect" });
      }

      const isValidPassword = await bcrypt.compare(password, user.password);
      
      if (!isValidPassword) {
        return res.status(401).json({ message: "Email ou mot de passe incorrect" });
      }

      // Store user in session
      req.session.userId = user.id;
      
      res.json({ 
        success: true, 
        user: { 
          id: user.id, 
          email: user.email, 
          firstName: user.firstName,
          lastName: user.lastName 
        } 
      });
    } catch (error) {
      res.status(400).json({ message: "Données de connexion invalides" });
    }
  });

  app.post("/api/auth/auto-login", async (req, res) => {
    try {
      const demoEmail = "demo@budget.local";
      const demoPassword = "DemoUser123!";
      
      // Check if demo user exists
      let [demoUser] = await db.select().from(users).where(eq(users.email, demoEmail));
      
      // Create demo user if doesn't exist
      if (!demoUser) {
        const hashedPassword = await bcrypt.hash(demoPassword, 10);
        [demoUser] = await db.insert(users).values({
          id: `demo-user-${Date.now()}`,
          email: demoEmail,
          firstName: "Utilisateur",
          lastName: "Démo",
          password: hashedPassword,
          createdAt: new Date(),
          updatedAt: new Date()
        }).returning();
      }
      
      // Establish session
      req.session.userId = demoUser.id;
      
      res.json({
        success: true,
        user: {
          id: demoUser.id,
          email: demoUser.email,
          firstName: demoUser.firstName,
          lastName: demoUser.lastName
        }
      });
    } catch (error) {
      console.error('Auto-login error:', error);
      res.status(500).json({ message: "Erreur lors de l'authentification automatique" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Erreur lors de la déconnexion" });
      }
      res.json({ success: true });
    });
  });

  app.get("/api/auth/me", (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Non authentifié" });
    }
    
    // For now, we'll just return a simple response
    // In a real app, you'd fetch the user from the database
    res.json({ authenticated: true, userId: req.session.userId });
  });

  // Export routes
  app.get("/api/export/expenses/:year?/:month?", async (req, res) => {
    try {
      const year = req.params.year ? parseInt(req.params.year) : undefined;
      const month = req.params.month ? parseInt(req.params.month) : undefined;
      
      let expenses;
      if (year && month) {
        expenses = await storage.getExpensesByMonth(year, month);
      } else {
        expenses = await storage.getExpenses();
      }

      // Create workbook and worksheet
      const workbook = XLSX.utils.book_new();
      
      // Prepare data for Excel
      const excelData = expenses.map(expense => ({
        'Date': expense.date,
        'Montant (€)': parseFloat(expense.amount),
        'Description': expense.description,
        'Catégorie': expense.category
      }));

      const worksheet = XLSX.utils.json_to_sheet(excelData);
      
      // Set column widths
      worksheet['!cols'] = [
        { width: 12 }, // Date
        { width: 15 }, // Montant
        { width: 30 }, // Description
        { width: 20 }  // Catégorie
      ];
      
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Dépenses');
      
      // Generate Excel buffer
      const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
      
      // Set response headers
      const filename = year && month 
        ? `depenses_${year}_${month.toString().padStart(2, '0')}.xlsx`
        : `depenses_${new Date().toISOString().split('T')[0]}.xlsx`;
        
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      
      res.send(excelBuffer);
    } catch (error) {
      console.error('Export expenses error:', error);
      res.status(500).json({ message: "Erreur lors de l'export des dépenses" });
    }
  });

  app.get("/api/export/bills/:year?/:month?", async (req, res) => {
    try {
      const year = req.params.year ? parseInt(req.params.year) : undefined;
      const month = req.params.month ? parseInt(req.params.month) : undefined;
      
      let bills;
      if (year && month) {
        bills = await storage.getBillsByMonth(year, month);
      } else {
        bills = await storage.getBills();
      }

      // Create workbook and worksheet
      const workbook = XLSX.utils.book_new();
      
      // Prepare data for Excel
      const excelData = bills.map(bill => ({
        'Date': bill.date,
        'Montant (€)': parseFloat(bill.amount),
        'Description': bill.description,
        'Type': bill.type,
        'Catégorie': bill.type || 'Non spécifié'
      }));

      const worksheet = XLSX.utils.json_to_sheet(excelData);
      
      // Set column widths
      worksheet['!cols'] = [
        { width: 12 }, // Date
        { width: 15 }, // Montant
        { width: 30 }, // Description
        { width: 15 }, // Type
        { width: 20 }  // Catégorie
      ];
      
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Factures');
      
      // Generate Excel buffer
      const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
      
      // Set response headers
      const filename = year && month 
        ? `factures_${year}_${month.toString().padStart(2, '0')}.xlsx`
        : `factures_${new Date().toISOString().split('T')[0]}.xlsx`;
        
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      
      res.send(excelBuffer);
    } catch (error) {
      console.error('Export bills error:', error);
      res.status(500).json({ message: "Erreur lors de l'export des factures" });
    }
  });

  app.get("/api/export/income/:year?/:month?", async (req, res) => {
    try {
      const year = req.params.year ? parseInt(req.params.year) : undefined;
      const month = req.params.month ? parseInt(req.params.month) : undefined;
      
      let incomes;
      if (year && month) {
        incomes = await storage.getIncomeByMonth(year, month);
      } else {
        incomes = await storage.getIncome();
      }

      // Create workbook and worksheet
      const workbook = XLSX.utils.book_new();
      
      // Prepare data for Excel
      const excelData = incomes.map(income => ({
        'Date': income.date,
        'Montant (FCFA)': parseFloat(income.amount),
        'Description': income.description,
        'Type': income.type
      }));

      const worksheet = XLSX.utils.json_to_sheet(excelData);
      
      // Set column widths
      worksheet['!cols'] = [
        { width: 12 }, // Date
        { width: 15 }, // Montant
        { width: 30 }, // Description
        { width: 20 }  // Type
      ];
      
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Revenus');
      
      // Generate Excel buffer
      const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
      
      // Set response headers
      const filename = year && month 
        ? `revenus_${year}_${month.toString().padStart(2, '0')}.xlsx`
        : `revenus_${new Date().toISOString().split('T')[0]}.xlsx`;
        
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      
      res.send(excelBuffer);
    } catch (error) {
      console.error('Export income error:', error);
      res.status(500).json({ message: "Erreur lors de l'export des revenus" });
    }
  });

  // ==== WALLET INTEGRATION ROUTES ====
  const walletService = new WalletService();
  const syncService = new TransactionSyncService();

  // Middleware pour vérifier l'authentification
  const requireAuth = (req: any, res: any, next: any) => {
    if (!req.session?.userId) {
      return res.status(401).json({ message: "Authentification requise" });
    }
    next();
  };

  // Routes pour la gestion des connexions de portefeuille
  app.get("/api/wallets/connections", requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const connections = await walletService.getUserWalletConnections(userId);
      res.json(connections);
    } catch (error) {
      console.error('Get wallet connections error:', error);
      res.status(500).json({ message: "Erreur lors de la récupération des connexions" });
    }
  });

  app.post("/api/wallets/connections", requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const validated = insertWalletConnectionSchema.parse({
        ...req.body,
        userId
      });
      
      const connection = await walletService.createWalletConnection(validated);
      res.json(connection);
    } catch (error) {
      console.error('Create wallet connection error:', error);
      res.status(400).json({ message: "Données invalides pour la connexion de portefeuille" });
    }
  });

  app.delete("/api/wallets/connections/:id", requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const connectionId = parseInt(req.params.id);
      
      // Vérifier que la connexion appartient à l'utilisateur
      const connection = await walletService.getWalletConnection(connectionId);
      if (!connection || connection.userId !== userId) {
        return res.status(403).json({ message: "Accès refusé à cette connexion" });
      }
      
      await walletService.deleteWalletConnection(connectionId);
      res.json({ message: "Connexion supprimée avec succès" });
    } catch (error) {
      console.error('Delete wallet connection error:', error);
      res.status(500).json({ message: "Erreur lors de la suppression de la connexion" });
    }
  });

  app.put("/api/wallets/connections/:id/status", requireAuth, async (req: any, res) => {
    try {
      const connectionId = parseInt(req.params.id);
      const { isActive } = req.body;
      await walletService.updateWalletConnectionStatus(connectionId, isActive);
      res.json({ message: "Statut mis à jour avec succès" });
    } catch (error) {
      console.error('Update wallet connection status error:', error);
      res.status(500).json({ message: "Erreur lors de la mise à jour du statut" });
    }
  });

  app.post("/api/wallets/connections/:id/test", requireAuth, async (req: any, res) => {
    try {
      const connectionId = parseInt(req.params.id);
      const result = await walletService.testConnection(connectionId);
      res.json(result);
    } catch (error) {
      console.error('Test wallet connection error:', error);
      res.status(500).json({ message: "Erreur lors du test de connexion" });
    }
  });

  // Routes pour la synchronisation des transactions
  app.post("/api/wallets/sync", requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const result = await syncService.autoSyncUserTransactions(userId);
      res.json(result);
    } catch (error) {
      console.error('Sync transactions error:', error);
      res.status(500).json({ message: "Erreur lors de la synchronisation" });
    }
  });

  app.get("/api/wallets/transactions/suggestions", requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const suggestions = await syncService.getSuggestedMappings(userId);
      res.json(suggestions);
    } catch (error) {
      console.error('Get transaction suggestions error:', error);
      res.status(500).json({ message: "Erreur lors de la récupération des suggestions" });
    }
  });

  app.post("/api/wallets/transactions/:id/import", requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const transactionId = parseInt(req.params.id);
      const { type, category, description } = req.body;
      
      // Vérifier que la transaction appartient à l'utilisateur via sa connexion de portefeuille
      const transaction = await walletService.getWalletTransaction(transactionId);
      if (!transaction) {
        return res.status(404).json({ message: "Transaction introuvable" });
      }
      
      const connection = await walletService.getWalletConnection(transaction.walletConnectionId);
      if (!connection || connection.userId !== userId) {
        return res.status(403).json({ message: "Accès refusé à cette transaction" });
      }
      
      await syncService.manualImportTransaction(
        userId, 
        transactionId, 
        type, 
        category, 
        description
      );
      
      res.json({ message: "Transaction importée avec succès" });
    } catch (error) {
      console.error('Manual import transaction error:', error);
      res.status(500).json({ message: "Erreur lors de l'import manuel" });
    }
  });

  app.get("/api/wallets/transactions/unimported", requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.userId;
      const transactions = await walletService.getUnimportedTransactions(userId);
      res.json(transactions);
    } catch (error) {
      console.error('Get unimported transactions error:', error);
      res.status(500).json({ message: "Erreur lors de la récupération des transactions" });
    }
  });

  // Routes pour les règles de catégorisation
  app.get("/api/wallets/categorization-rules", requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.user.id;
      const rules = await db.select().from(categorizationRules)
        .where(eq(categorizationRules.userId, userId));
      res.json(rules);
    } catch (error) {
      console.error('Get categorization rules error:', error);
      res.status(500).json({ message: "Erreur lors de la récupération des règles" });
    }
  });

  app.post("/api/wallets/categorization-rules", requireAuth, async (req: any, res) => {
    try {
      const userId = req.session.user.id;
      const validated = insertCategorizationRuleSchema.parse({
        ...req.body,
        userId
      });
      
      const [rule] = await db.insert(categorizationRules)
        .values(validated)
        .returning();
      
      res.json(rule);
    } catch (error) {
      console.error('Create categorization rule error:', error);
      res.status(400).json({ message: "Données invalides pour la règle de catégorisation" });
    }
  });

  app.delete("/api/wallets/categorization-rules/:id", requireAuth, async (req: any, res) => {
    try {
      const ruleId = parseInt(req.params.id);
      await db.delete(categorizationRules)
        .where(eq(categorizationRules.id, ruleId));
      res.json({ message: "Règle supprimée avec succès" });
    } catch (error) {
      console.error('Delete categorization rule error:', error);
      res.status(500).json({ message: "Erreur lors de la suppression de la règle" });
    }
  });

  // Expense Forecasts routes
  app.get("/api/expense-forecasts", async (req, res) => {
    try {
      const forecasts = await storage.getExpenseForecasts();
      res.json(forecasts);
    } catch (error) {
      res.status(500).json({ message: "Erreur lors de la récupération des prévisions" });
    }
  });

  app.get("/api/expense-forecasts/:year/:month", async (req, res) => {
    try {
      const year = parseInt(req.params.year);
      const month = parseInt(req.params.month);
      const forecasts = await storage.getExpenseForecastsByMonth(year, month);
      res.json(forecasts);
    } catch (error) {
      res.status(500).json({ message: "Erreur lors de la récupération des prévisions du mois" });
    }
  });

  app.post("/api/expense-forecasts", async (req, res) => {
    try {
      const validated = insertExpenseForecastSchema.parse(req.body);
      const forecast = await storage.createExpenseForecast(validated);
      res.json(forecast);
    } catch (error) {
      res.status(400).json({ message: "Données invalides pour la prévision" });
    }
  });

  app.put("/api/expense-forecasts/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validated = insertExpenseForecastSchema.partial().parse(req.body);
      const forecast = await storage.updateExpenseForecast(id, validated);
      if (!forecast) {
        return res.status(404).json({ message: "Prévision non trouvée" });
      }
      res.json(forecast);
    } catch (error) {
      res.status(400).json({ message: "Données invalides pour la mise à jour" });
    }
  });

  app.delete("/api/expense-forecasts/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteExpenseForecast(id);
      if (!success) {
        return res.status(404).json({ message: "Prévision non trouvée" });
      }
      res.json({ message: "Prévision supprimée avec succès" });
    } catch (error) {
      res.status(500).json({ message: "Erreur lors de la suppression" });
    }
  });

  // Bilan Annuel route - Annual financial report
  app.get("/api/bilan/:year", async (req, res) => {
    try {
      const year = parseInt(req.params.year);
      
      if (isNaN(year) || year < 1900 || year > 2100) {
        return res.status(400).json({ message: "Année invalide" });
      }

      // Récupérer les données pour chaque mois de l'année
      const monthlyData = [];
      let totalExpenses = 0;
      let totalBills = 0;
      let totalIncome = 0;

      const allExpenses = [];
      const allBills = [];
      const allIncome = [];

      for (let month = 1; month <= 12; month++) {
        const expenses = await storage.getExpensesByMonth(year, month);
        const bills = await storage.getBillsByMonth(year, month);
        const income = await storage.getIncomeByMonth(year, month);

        const monthExpenses = expenses.reduce((sum, e) => sum + parseFloat(e.amount), 0);
        const monthBills = bills.reduce((sum, b) => sum + parseFloat(b.amount), 0);
        const monthIncome = income.reduce((sum, i) => sum + parseFloat(i.amount), 0);

        totalExpenses += monthExpenses;
        totalBills += monthBills;
        totalIncome += monthIncome;

        allExpenses.push(...expenses);
        allBills.push(...bills);
        allIncome.push(...income);

        monthlyData.push({
          month,
          monthName: new Intl.DateTimeFormat('fr-FR', { month: 'long' }).format(new Date(year, month - 1)),
          expenses: monthExpenses,
          bills: monthBills,
          income: monthIncome,
          balance: monthIncome - monthExpenses - monthBills
        });
      }

      // Calcul des catégories de dépenses
      const expensesByCategory: Record<string, number> = {};
      for (const expense of allExpenses) {
        const category = expense.category || 'autres';
        expensesByCategory[category] = (expensesByCategory[category] || 0) + parseFloat(expense.amount);
      }

      // Calcul des types de factures
      const billsByType: Record<string, number> = {};
      for (const bill of allBills) {
        const type = bill.type || 'autre';
        billsByType[type] = (billsByType[type] || 0) + parseFloat(bill.amount);
      }

      // Calcul des types de revenus
      const incomeByType: Record<string, number> = {};
      for (const inc of allIncome) {
        const type = inc.type || 'autre';
        incomeByType[type] = (incomeByType[type] || 0) + parseFloat(inc.amount);
      }

      const balance = totalIncome - totalExpenses - totalBills;
      const savingsRate = totalIncome > 0 ? ((balance / totalIncome) * 100).toFixed(1) : "0";

      res.json({
        year,
        summary: {
          totalExpenses: totalExpenses.toFixed(2),
          totalBills: totalBills.toFixed(2),
          totalIncome: totalIncome.toFixed(2),
          balance: balance.toFixed(2),
          savingsRate: parseFloat(savingsRate)
        },
        monthlyData,
        categories: {
          expenses: expensesByCategory,
          bills: billsByType,
          income: incomeByType
        },
        details: {
          expenses: allExpenses,
          bills: allBills,
          income: allIncome
        }
      });
    } catch (error) {
      console.error('Error fetching annual report:', error);
      res.status(500).json({ message: "Erreur lors de la récupération du bilan annuel" });
    }
  });

  // Export Excel du bilan annuel
  app.get("/api/export/bilan/:year", async (req, res) => {
    try {
      const year = parseInt(req.params.year);
      
      if (isNaN(year) || year < 1900 || year > 2100) {
        return res.status(400).json({ message: "Année invalide" });
      }

      const allExpenses = [];
      const allBills = [];
      const allIncome = [];
      const monthlyData = [];

      for (let month = 1; month <= 12; month++) {
        const expenses = await storage.getExpensesByMonth(year, month);
        const bills = await storage.getBillsByMonth(year, month);
        const income = await storage.getIncomeByMonth(year, month);

        allExpenses.push(...expenses);
        allBills.push(...bills);
        allIncome.push(...income);

        const monthExpenses = expenses.reduce((sum, e) => sum + parseFloat(e.amount), 0);
        const monthBills = bills.reduce((sum, b) => sum + parseFloat(b.amount), 0);
        const monthIncome = income.reduce((sum, i) => sum + parseFloat(i.amount), 0);

        monthlyData.push({
          Mois: new Intl.DateTimeFormat('fr-FR', { month: 'long' }).format(new Date(year, month - 1)),
          Revenus: monthIncome,
          Dépenses: monthExpenses,
          Factures: monthBills,
          Balance: monthIncome - monthExpenses - monthBills
        });
      }

      // Créer le workbook Excel avec plusieurs feuilles
      const wb = XLSX.utils.book_new();

      // Feuille 1: Résumé mensuel
      const wsSummary = XLSX.utils.json_to_sheet(monthlyData);
      XLSX.utils.book_append_sheet(wb, wsSummary, "Résumé Mensuel");

      // Feuille 2: Dépenses détaillées
      const expensesData = allExpenses.map(e => ({
        Date: e.date,
        Description: e.description,
        Catégorie: e.category,
        Montant: parseFloat(e.amount)
      }));
      const wsExpenses = XLSX.utils.json_to_sheet(expensesData);
      XLSX.utils.book_append_sheet(wb, wsExpenses, "Dépenses");

      // Feuille 3: Factures détaillées
      const billsData = allBills.map(b => ({
        Date: b.date,
        Description: b.description,
        Type: b.type,
        Montant: parseFloat(b.amount)
      }));
      const wsBills = XLSX.utils.json_to_sheet(billsData);
      XLSX.utils.book_append_sheet(wb, wsBills, "Factures");

      // Feuille 4: Revenus détaillés
      const incomeData = allIncome.map(i => ({
        Date: i.date,
        Description: i.description,
        Type: i.type,
        Montant: parseFloat(i.amount)
      }));
      const wsIncome = XLSX.utils.json_to_sheet(incomeData);
      XLSX.utils.book_append_sheet(wb, wsIncome, "Revenus");

      const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

      res.setHeader("Content-Disposition", `attachment; filename="bilan-annuel-${year}.xlsx"`);
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.send(buffer);
    } catch (error) {
      console.error('Error exporting annual report:', error);
      res.status(500).json({ message: "Erreur lors de l'export du bilan annuel" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
