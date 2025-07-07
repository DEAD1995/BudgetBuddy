import { type Expense, type Bill, type Income, type ExpenseCategory, type InsertExpense, type InsertBill, type InsertIncome, type InsertExpenseCategory, type Transaction, type MonthlyStats, type CategoryBreakdown, type User, type UpsertUser, type InsertUser } from "@shared/schema";
import { DatabaseStorage } from "./database-storage";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  upsertUser(user: UpsertUser): Promise<User>;
  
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

export const storage = new DatabaseStorage();