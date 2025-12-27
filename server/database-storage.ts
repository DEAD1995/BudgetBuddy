import { expenses, bills, income, expenseCategories, incomeTypes, billTypes, expenseForecasts, type Expense, type Bill, type Income, type ExpenseCategory, type IncomeType, type BillType, type InsertExpense, type InsertBill, type InsertIncome, type InsertExpenseCategory, type InsertIncomeType, type InsertBillType, type Transaction, type MonthlyStats, type CategoryBreakdown, type ExpenseForecast, type InsertExpenseForecast } from "@shared/schema";
import { db } from "./db";
import { eq, and, sql } from "drizzle-orm";
export interface IStorage {
  // Expenses
  createExpense(expense: InsertExpense): Promise<Expense>;
  getExpenses(): Promise<Expense[]>;
  getExpensesByMonth(year: number, month: number): Promise<Expense[]>;
  updateExpense(id: number, expense: Partial<InsertExpense>): Promise<Expense | undefined>;
  deleteExpense(id: number): Promise<boolean>;

  // Bills
  createBill(bill: InsertBill): Promise<Bill>;
  getBills(): Promise<Bill[]>;
  getBillsByMonth(year: number, month: number): Promise<Bill[]>;
  updateBill(id: number, bill: Partial<InsertBill>): Promise<Bill | undefined>;
  deleteBill(id: number): Promise<boolean>;

  // Income
  createIncome(income: InsertIncome): Promise<Income>;
  getIncome(): Promise<Income[]>;
  getIncomeByMonth(year: number, month: number): Promise<Income[]>;
  updateIncome(id: number, income: Partial<InsertIncome>): Promise<Income | undefined>;
  deleteIncome(id: number): Promise<boolean>;

  // Analytics
  getMonthlyStats(year: number, month: number): Promise<MonthlyStats>;
  getAllTransactions(): Promise<Transaction[]>;
  getTransactionsByMonth(year: number, month: number): Promise<Transaction[]>;
  getCategoryBreakdown(year: number, month: number): Promise<CategoryBreakdown[]>;

  // Expense Categories
  createExpenseCategory(category: InsertExpenseCategory): Promise<ExpenseCategory>;
  getExpenseCategories(): Promise<ExpenseCategory[]>;
  updateExpenseCategory(id: number, category: Partial<InsertExpenseCategory>): Promise<ExpenseCategory | undefined>;
  deleteExpenseCategory(id: number): Promise<boolean>;

  // Income Types
  createIncomeType(type: InsertIncomeType): Promise<IncomeType>;
  getIncomeTypes(): Promise<IncomeType[]>;
  updateIncomeType(id: number, type: Partial<InsertIncomeType>): Promise<IncomeType | undefined>;
  deleteIncomeType(id: number): Promise<boolean>;

  // Bill Types
  createBillType(type: InsertBillType): Promise<BillType>;
  getBillTypes(): Promise<BillType[]>;
  updateBillType(id: number, type: Partial<InsertBillType>): Promise<BillType | undefined>;
  deleteBillType(id: number): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  private initialized = false;

  private async ensureInitialized() {
    if (!this.initialized) {
      try {
        await this.initializeDefaultCategories();
        await this.initializeDefaultBillTypes();
        this.initialized = true;
      } catch (error) {
        console.error('Failed to initialize database:', error);
        throw error;
      }
    }
  }

  private async initializeDefaultCategories() {
    try {
      const existingCategories = await db.select().from(expenseCategories);
      if (existingCategories.length === 0) {
        const defaultCategories = [
          { name: "alimentation", isDefault: "true" },
          { name: "transport", isDefault: "true" },
          { name: "logement", isDefault: "true" },
          { name: "santé", isDefault: "true" },
          { name: "loisirs", isDefault: "true" },
          { name: "shopping", isDefault: "true" },
          { name: "éducation", isDefault: "true" },
          { name: "autres", isDefault: "true" }
        ];
        
        await db.insert(expenseCategories).values(defaultCategories);
      }
    } catch (error) {
      console.error('Error initializing default categories:', error);
      // Don't throw here - allow the app to continue even if categories can't be initialized
    }
  }

  private async initializeDefaultIncomeTypes() {
    try {
      const existingTypes = await db.select().from(incomeTypes);
      if (existingTypes.length === 0) {
        const defaultTypes = [
          { name: "salaire", isDefault: "true" },
          { name: "freelance", isDefault: "true" },
          { name: "investissement", isDefault: "true" },
          { name: "bonus", isDefault: "true" },
          { name: "vente", isDefault: "true" },
          { name: "cadeau", isDefault: "true" },
          { name: "autres", isDefault: "true" }
        ];
        
        await db.insert(incomeTypes).values(defaultTypes);
      }
    } catch (error) {
      console.error('Error initializing default income types:', error);
      // Don't throw here - allow the app to continue even if types can't be initialized
    }
  }

  async createExpense(expenseData: InsertExpense): Promise<Expense> {
    await this.ensureInitialized();
    const [expense] = await db.insert(expenses).values(expenseData).returning();
    return expense;
  }

  async getExpenses(): Promise<Expense[]> {
    await this.ensureInitialized();
    return await db.select().from(expenses).orderBy(sql`${expenses.date} DESC`);
  }

  async getExpensesByMonth(year: number, month: number): Promise<Expense[]> {
    return await db.select().from(expenses)
      .where(and(
        sql`EXTRACT(YEAR FROM ${expenses.date}) = ${year}`,
        sql`EXTRACT(MONTH FROM ${expenses.date}) = ${month}`
      ))
      .orderBy(sql`${expenses.date} DESC`);
  }

  async updateExpense(id: number, expenseData: Partial<InsertExpense>): Promise<Expense | undefined> {
    const [expense] = await db.update(expenses)
      .set(expenseData)
      .where(eq(expenses.id, id))
      .returning();
    return expense || undefined;
  }

  async deleteExpense(id: number): Promise<boolean> {
    const result = await db.delete(expenses).where(eq(expenses.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async createBill(billData: InsertBill): Promise<Bill> {
    const [bill] = await db.insert(bills).values(billData).returning();
    return bill;
  }

  async getBills(): Promise<Bill[]> {
    return await db.select().from(bills).orderBy(sql`${bills.date} DESC`);
  }

  async getBillsByMonth(year: number, month: number): Promise<Bill[]> {
    return await db.select().from(bills)
      .where(and(
        sql`EXTRACT(YEAR FROM ${bills.date}) = ${year}`,
        sql`EXTRACT(MONTH FROM ${bills.date}) = ${month}`
      ))
      .orderBy(sql`${bills.date} DESC`);
  }

  async updateBill(id: number, billData: Partial<InsertBill>): Promise<Bill | undefined> {
    const [bill] = await db.update(bills)
      .set(billData)
      .where(eq(bills.id, id))
      .returning();
    return bill || undefined;
  }

  async deleteBill(id: number): Promise<boolean> {
    const result = await db.delete(bills).where(eq(bills.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async createIncome(incomeData: InsertIncome): Promise<Income> {
    const [incomeEntry] = await db.insert(income).values(incomeData).returning();
    return incomeEntry;
  }

  async getIncome(): Promise<Income[]> {
    return await db.select().from(income).orderBy(sql`${income.date} DESC`);
  }

  async getIncomeByMonth(year: number, month: number): Promise<Income[]> {
    return await db.select().from(income)
      .where(and(
        sql`EXTRACT(YEAR FROM ${income.date}) = ${year}`,
        sql`EXTRACT(MONTH FROM ${income.date}) = ${month}`
      ))
      .orderBy(sql`${income.date} DESC`);
  }

  async updateIncome(id: number, incomeData: Partial<InsertIncome>): Promise<Income | undefined> {
    const [incomeEntry] = await db.update(income)
      .set(incomeData)
      .where(eq(income.id, id))
      .returning();
    return incomeEntry || undefined;
  }

  async deleteIncome(id: number): Promise<boolean> {
    const result = await db.delete(income).where(eq(income.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async getMonthlyStats(year: number, month: number): Promise<MonthlyStats> {
    const monthlyExpenses = await this.getExpensesByMonth(year, month);
    const monthlyBills = await this.getBillsByMonth(year, month);
    const monthlyIncome = await this.getIncomeByMonth(year, month);

    const totalExpenses = monthlyExpenses.reduce((sum, expense) => sum + parseFloat(expense.amount), 0);
    const totalBills = monthlyBills.reduce((sum, bill) => sum + parseFloat(bill.amount), 0);
    const totalIncomeAmount = monthlyIncome.reduce((sum, income) => sum + parseFloat(income.amount), 0);
    const balance = totalIncomeAmount - totalExpenses - totalBills;
    const transactionCount = monthlyExpenses.length + monthlyBills.length + monthlyIncome.length;

    return {
      totalIncome: totalIncomeAmount,
      totalExpenses,
      totalBills,
      balance,
      transactionCount,
    };
  }

  async getAllTransactions(): Promise<Transaction[]> {
    const allExpenses = await this.getExpenses();
    const allBills = await this.getBills();
    const allIncome = await this.getIncome();

    const transactions: Transaction[] = [
      ...allExpenses.map(expense => ({
        id: expense.id,
        date: expense.date,
        amount: expense.amount,
        description: expense.description,
        category: expense.category,
        type: 'expense' as const,
        createdAt: expense.createdAt,
      })),
      ...allBills.map(bill => ({
        id: bill.id,
        date: bill.date,
        amount: bill.amount,
        description: bill.description,
        category: bill.type,
        type: 'bill' as const,
        createdAt: bill.createdAt,
      })),
      ...allIncome.map(income => ({
        id: income.id,
        date: income.date,
        amount: income.amount,
        description: income.description || null,
        category: income.type,
        type: 'income' as const,
        createdAt: income.createdAt,
      })),
    ];

    return transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  async getTransactionsByMonth(year: number, month: number): Promise<Transaction[]> {
    const monthlyExpenses = await this.getExpensesByMonth(year, month);
    const monthlyBills = await this.getBillsByMonth(year, month);
    const monthlyIncome = await this.getIncomeByMonth(year, month);

    const transactions: Transaction[] = [
      ...monthlyExpenses.map(expense => ({
        id: expense.id,
        date: expense.date,
        amount: expense.amount,
        description: expense.description,
        category: expense.category,
        type: 'expense' as const,
        createdAt: expense.createdAt,
      })),
      ...monthlyBills.map(bill => ({
        id: bill.id,
        date: bill.date,
        amount: bill.amount,
        description: bill.description,
        category: bill.type,
        type: 'bill' as const,
        createdAt: bill.createdAt,
      })),
      ...monthlyIncome.map(income => ({
        id: income.id,
        date: income.date,
        amount: income.amount,
        description: income.description || null,
        category: income.type,
        type: 'income' as const,
        createdAt: income.createdAt,
      })),
    ];

    return transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  async getCategoryBreakdown(year: number, month: number): Promise<CategoryBreakdown[]> {
    const monthlyExpenses = await this.getExpensesByMonth(year, month);
    const categoryTotals = new Map<string, number>();

    monthlyExpenses.forEach(expense => {
      const amount = parseFloat(expense.amount);
      const current = categoryTotals.get(expense.category) || 0;
      categoryTotals.set(expense.category, current + amount);
    });

    const totalExpenses = Array.from(categoryTotals.values()).reduce((sum, amount) => sum + amount, 0);
    
    const colors = [
      '#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', 
      '#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981'
    ];

    return Array.from(categoryTotals.entries()).map(([category, amount], index) => ({
      category,
      amount,
      percentage: totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0,
      color: colors[index % colors.length],
    })).sort((a, b) => b.amount - a.amount);
  }

  async createExpenseCategory(categoryData: InsertExpenseCategory): Promise<ExpenseCategory> {
    const [category] = await db.insert(expenseCategories).values(categoryData).returning();
    return category;
  }

  async getExpenseCategories(): Promise<ExpenseCategory[]> {
    await this.initializeDefaultCategories();
    return await db.select().from(expenseCategories).orderBy(expenseCategories.name);
  }

  async updateExpenseCategory(id: number, categoryData: Partial<InsertExpenseCategory>): Promise<ExpenseCategory | undefined> {
    const [category] = await db.update(expenseCategories)
      .set(categoryData)
      .where(eq(expenseCategories.id, id))
      .returning();
    return category || undefined;
  }

  async deleteExpenseCategory(id: number): Promise<boolean> {
    const [category] = await db.select().from(expenseCategories).where(eq(expenseCategories.id, id));
    if (!category || category.isDefault === "true") {
      return false; // Cannot delete default categories
    }
    const result = await db.delete(expenseCategories).where(eq(expenseCategories.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async createIncomeType(typeData: InsertIncomeType): Promise<IncomeType> {
    const [type] = await db.insert(incomeTypes).values(typeData).returning();
    return type;
  }

  async getIncomeTypes(): Promise<IncomeType[]> {
    await this.initializeDefaultIncomeTypes();
    return await db.select().from(incomeTypes).orderBy(incomeTypes.name);
  }

  async updateIncomeType(id: number, typeData: Partial<InsertIncomeType>): Promise<IncomeType | undefined> {
    const [type] = await db.update(incomeTypes)
      .set(typeData)
      .where(eq(incomeTypes.id, id))
      .returning();
    return type || undefined;
  }

  async deleteIncomeType(id: number): Promise<boolean> {
    const [type] = await db.select().from(incomeTypes).where(eq(incomeTypes.id, id));
    if (!type || type.isDefault === "true") {
      return false; // Cannot delete default types
    }
    const result = await db.delete(incomeTypes).where(eq(incomeTypes.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Bill Types methods
  async createBillType(typeData: InsertBillType): Promise<BillType> {
    const [type] = await db.insert(billTypes).values(typeData).returning();
    return type;
  }

  async getBillTypes(): Promise<BillType[]> {
    await this.initializeDefaultBillTypes();
    return await db.select().from(billTypes).orderBy(billTypes.name);
  }

  async updateBillType(id: number, typeData: Partial<InsertBillType>): Promise<BillType | undefined> {
    const [type] = await db.update(billTypes)
      .set(typeData)
      .where(eq(billTypes.id, id))
      .returning();
    return type || undefined;
  }

  async deleteBillType(id: number): Promise<boolean> {
    const [type] = await db.select().from(billTypes).where(eq(billTypes.id, id));
    if (!type || type.isDefault === "true") {
      return false; // Cannot delete default types
    }
    const result = await db.delete(billTypes).where(eq(billTypes.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  private async initializeDefaultBillTypes() {
    const existingTypes = await db.select().from(billTypes);
    
    if (existingTypes.length === 0) {
      const defaultTypes = [
        { name: 'electricite', isDefault: 'true' },
        { name: 'gaz', isDefault: 'true' },
        { name: 'eau', isDefault: 'true' },
        { name: 'internet', isDefault: 'true' },
        { name: 'telephone', isDefault: 'true' },
        { name: 'assurance', isDefault: 'true' },
        { name: 'abonnement', isDefault: 'true' },
        { name: 'loyer', isDefault: 'true' },
        { name: 'autre', isDefault: 'true' },
      ];
      
      for (const type of defaultTypes) {
        await db.insert(billTypes).values(type).onConflictDoNothing();
      }
    }
  }

  // Expense Forecasts methods
  async createExpenseForecast(forecastData: InsertExpenseForecast): Promise<ExpenseForecast> {
    const [forecast] = await db.insert(expenseForecasts).values(forecastData).returning();
    return forecast;
  }

  async getExpenseForecasts(): Promise<ExpenseForecast[]> {
    return await db.select().from(expenseForecasts).orderBy(sql`${expenseForecasts.date} DESC`);
  }

  async getExpenseForecastsByMonth(year: number, month: number): Promise<ExpenseForecast[]> {
    return await db.select().from(expenseForecasts)
      .where(and(
        sql`EXTRACT(YEAR FROM ${expenseForecasts.date}) = ${year}`,
        sql`EXTRACT(MONTH FROM ${expenseForecasts.date}) = ${month}`
      ))
      .orderBy(expenseForecasts.date);
  }

  async updateExpenseForecast(id: number, forecastData: Partial<InsertExpenseForecast>): Promise<ExpenseForecast | undefined> {
    const [forecast] = await db.update(expenseForecasts)
      .set(forecastData)
      .where(eq(expenseForecasts.id, id))
      .returning();
    return forecast || undefined;
  }

  async deleteExpenseForecast(id: number): Promise<boolean> {
    const result = await db.delete(expenseForecasts).where(eq(expenseForecasts.id, id));
    return (result.rowCount ?? 0) > 0;
  }
}