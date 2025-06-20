import { expenses, bills, income, expenseCategories, type Expense, type Bill, type Income, type ExpenseCategory, type InsertExpense, type InsertBill, type InsertIncome, type InsertExpenseCategory, type Transaction, type MonthlyStats, type CategoryBreakdown } from "@shared/schema";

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
}

export class MemStorage implements IStorage {
  private expenses: Map<number, Expense>;
  private bills: Map<number, Bill>;
  private income: Map<number, Income>;
  private expenseCategories: Map<number, ExpenseCategory>;
  private currentExpenseId: number;
  private currentBillId: number;
  private currentIncomeId: number;
  private currentCategoryId: number;

  constructor() {
    this.expenses = new Map();
    this.bills = new Map();
    this.income = new Map();
    this.expenseCategories = new Map();
    this.currentExpenseId = 1;
    this.currentBillId = 1;
    this.currentIncomeId = 1;
    this.currentCategoryId = 1;

    // Initialize default categories
    this.initializeDefaultCategories();
  }

  private initializeDefaultCategories() {
    const defaultCategories = [
      { name: "alimentation", isDefault: "true" },
      { name: "transport", isDefault: "true" },
      { name: "logement", isDefault: "true" },
      { name: "loisirs", isDefault: "true" },
      { name: "sante", isDefault: "true" },
      { name: "vetements", isDefault: "true" },
      { name: "autres", isDefault: "true" },
    ];

    defaultCategories.forEach(category => {
      const id = this.currentCategoryId++;
      const expenseCategory: ExpenseCategory = {
        ...category,
        id,
        createdAt: new Date(),
      };
      this.expenseCategories.set(id, expenseCategory);
    });
  }

  // Expenses
  async createExpense(expenseData: InsertExpense): Promise<Expense> {
    const id = this.currentExpenseId++;
    const expense: Expense = {
      ...expenseData,
      id,
      createdAt: new Date(),
    };
    this.expenses.set(id, expense);
    return expense;
  }

  async getExpenses(): Promise<Expense[]> {
    return Array.from(this.expenses.values()).sort((a, b) => 
      new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }

  async getExpensesByMonth(year: number, month: number): Promise<Expense[]> {
    return Array.from(this.expenses.values()).filter(expense => {
      const expenseDate = new Date(expense.date);
      return expenseDate.getFullYear() === year && expenseDate.getMonth() === month - 1;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  async updateExpense(id: number, expenseData: Partial<InsertExpense>): Promise<Expense | undefined> {
    const expense = this.expenses.get(id);
    if (!expense) return undefined;
    
    const updatedExpense = { ...expense, ...expenseData };
    this.expenses.set(id, updatedExpense);
    return updatedExpense;
  }

  async deleteExpense(id: number): Promise<boolean> {
    return this.expenses.delete(id);
  }

  // Bills
  async createBill(billData: InsertBill): Promise<Bill> {
    const id = this.currentBillId++;
    const bill: Bill = {
      ...billData,
      id,
      createdAt: new Date(),
    };
    this.bills.set(id, bill);
    return bill;
  }

  async getBills(): Promise<Bill[]> {
    return Array.from(this.bills.values()).sort((a, b) => 
      new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }

  async getBillsByMonth(year: number, month: number): Promise<Bill[]> {
    return Array.from(this.bills.values()).filter(bill => {
      const billDate = new Date(bill.date);
      return billDate.getFullYear() === year && billDate.getMonth() === month - 1;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  async updateBill(id: number, billData: Partial<InsertBill>): Promise<Bill | undefined> {
    const bill = this.bills.get(id);
    if (!bill) return undefined;
    
    const updatedBill = { ...bill, ...billData };
    this.bills.set(id, updatedBill);
    return updatedBill;
  }

  async deleteBill(id: number): Promise<boolean> {
    return this.bills.delete(id);
  }

  // Income
  async createIncome(incomeData: InsertIncome): Promise<Income> {
    const id = this.currentIncomeId++;
    const incomeEntry: Income = {
      ...incomeData,
      id,
      createdAt: new Date(),
    };
    this.income.set(id, incomeEntry);
    return incomeEntry;
  }

  async getIncome(): Promise<Income[]> {
    return Array.from(this.income.values()).sort((a, b) => 
      new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }

  async getIncomeByMonth(year: number, month: number): Promise<Income[]> {
    return Array.from(this.income.values()).filter(income => {
      const incomeDate = new Date(income.date);
      return incomeDate.getFullYear() === year && incomeDate.getMonth() === month - 1;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  async updateIncome(id: number, incomeData: Partial<InsertIncome>): Promise<Income | undefined> {
    const income = this.income.get(id);
    if (!income) return undefined;
    
    const updatedIncome = { ...income, ...incomeData };
    this.income.set(id, updatedIncome);
    return updatedIncome;
  }

  async deleteIncome(id: number): Promise<boolean> {
    return this.income.delete(id);
  }

  // Analytics
  async getMonthlyStats(year: number, month: number): Promise<MonthlyStats> {
    const monthlyExpenses = await this.getExpensesByMonth(year, month);
    const monthlyBills = await this.getBillsByMonth(year, month);
    const monthlyIncome = await this.getIncomeByMonth(year, month);

    const totalExpenses = monthlyExpenses.reduce((sum, expense) => sum + parseFloat(expense.amount), 0);
    const totalBills = monthlyBills.reduce((sum, bill) => sum + parseFloat(bill.amount), 0);
    const totalIncome = monthlyIncome.reduce((sum, income) => sum + parseFloat(income.amount), 0);

    return {
      totalIncome,
      totalExpenses,
      totalBills,
      balance: totalIncome - totalExpenses - totalBills,
      transactionCount: monthlyExpenses.length + monthlyBills.length + monthlyIncome.length,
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
        category: 'Logement',
        type: 'bill' as const,
        createdAt: bill.createdAt,
      })),
      ...allIncome.map(income => ({
        id: income.id,
        date: income.date,
        amount: income.amount,
        description: income.description,
        category: income.type,
        type: 'income' as const,
        createdAt: income.createdAt,
      })),
    ];

    return transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  async getTransactionsByMonth(year: number, month: number): Promise<Transaction[]> {
    const allTransactions = await this.getAllTransactions();
    return allTransactions.filter(transaction => {
      const transactionDate = new Date(transaction.date);
      return transactionDate.getFullYear() === year && transactionDate.getMonth() === month - 1;
    });
  }

  async getCategoryBreakdown(year: number, month: number): Promise<CategoryBreakdown[]> {
    const monthlyExpenses = await this.getExpensesByMonth(year, month);
    const categoryTotals = new Map<string, number>();

    monthlyExpenses.forEach(expense => {
      const current = categoryTotals.get(expense.category) || 0;
      categoryTotals.set(expense.category, current + parseFloat(expense.amount));
    });

    const totalExpenses = Array.from(categoryTotals.values()).reduce((sum, amount) => sum + amount, 0);
    
    const colors = ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#EF4444', '#06B6D4', '#84CC16'];
    
    return Array.from(categoryTotals.entries()).map(([category, amount], index) => ({
      category,
      amount,
      percentage: totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0,
      color: colors[index % colors.length],
    })).sort((a, b) => b.amount - a.amount);
  }

  // Expense Categories
  async createExpenseCategory(categoryData: InsertExpenseCategory): Promise<ExpenseCategory> {
    const id = this.currentCategoryId++;
    const category: ExpenseCategory = {
      ...categoryData,
      id,
      createdAt: new Date(),
    };
    this.expenseCategories.set(id, category);
    return category;
  }

  async getExpenseCategories(): Promise<ExpenseCategory[]> {
    return Array.from(this.expenseCategories.values()).sort((a, b) => 
      a.name.localeCompare(b.name)
    );
  }

  async updateExpenseCategory(id: number, categoryData: Partial<InsertExpenseCategory>): Promise<ExpenseCategory | undefined> {
    const category = this.expenseCategories.get(id);
    if (!category) return undefined;
    
    const updatedCategory = { ...category, ...categoryData };
    this.expenseCategories.set(id, updatedCategory);
    return updatedCategory;
  }

  async deleteExpenseCategory(id: number): Promise<boolean> {
    const category = this.expenseCategories.get(id);
    if (!category || category.isDefault === "true") {
      return false; // Cannot delete default categories
    }
    return this.expenseCategories.delete(id);
  }
}

export const storage = new MemStorage();
