import { pgTable, text, serial, decimal, date, timestamp, varchar, jsonb, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { relations } from "drizzle-orm";
import { z } from "zod";

// Session storage table for authentication
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table for authentication
export const users = pgTable("users", {
  id: varchar("id").primaryKey().notNull(),
  email: varchar("email").unique().notNull(),
  password: varchar("password").notNull(),
  firstName: varchar("first_name").notNull(),
  lastName: varchar("last_name").notNull(),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const expenses = pgTable("expenses", {
  id: serial("id").primaryKey(),
  date: date("date").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  description: text("description"),
  category: text("category").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const bills = pgTable("bills", {
  id: serial("id").primaryKey(),
  date: date("date").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  description: text("description").notNull(),
  type: text("type").notNull(), // 'recurrente' or 'ponctuelle'
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const income = pgTable("income", {
  id: serial("id").primaryKey(),
  date: date("date").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  description: text("description"),
  type: text("type").notNull(), // 'salaire', 'freelance', 'investissement', etc.
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const expenseCategories = pgTable("expense_categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  isDefault: text("is_default").notNull().default("false"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const incomeTypes = pgTable("income_types", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  isDefault: text("is_default").notNull().default("false"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const billTypes = pgTable("bill_types", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  isDefault: text("is_default").notNull().default("false"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertExpenseSchema = createInsertSchema(expenses).omit({
  id: true,
  createdAt: true,
});

export const insertBillSchema = createInsertSchema(bills).omit({
  id: true,
  createdAt: true,
});

export const insertIncomeSchema = createInsertSchema(income).omit({
  id: true,
  createdAt: true,
});

export const insertExpenseCategorySchema = createInsertSchema(expenseCategories).omit({
  id: true,
  createdAt: true,
});

export const insertIncomeTypeSchema = createInsertSchema(incomeTypes).omit({
  id: true,
  createdAt: true,
}).extend({
  isDefault: z.string().default("false"),
});

export const insertBillTypeSchema = createInsertSchema(billTypes).omit({
  id: true,
  createdAt: true,
}).extend({
  isDefault: z.string().default("false"),
});

// Relations
export const expensesRelations = relations(expenses, ({ one }) => ({
  category: one(expenseCategories, {
    fields: [expenses.category],
    references: [expenseCategories.name],
  }),
}));

export const expenseCategoriesRelations = relations(expenseCategories, ({ many }) => ({
  expenses: many(expenses),
}));

export type Expense = typeof expenses.$inferSelect;
export type InsertExpense = z.infer<typeof insertExpenseSchema>;
export type Bill = typeof bills.$inferSelect;
export type InsertBill = z.infer<typeof insertBillSchema>;
export type Income = typeof income.$inferSelect;
export type InsertIncome = z.infer<typeof insertIncomeSchema>;
export type ExpenseCategory = typeof expenseCategories.$inferSelect;
export type InsertExpenseCategory = z.infer<typeof insertExpenseCategorySchema>;
export type IncomeType = typeof incomeTypes.$inferSelect;
export type InsertIncomeType = z.infer<typeof insertIncomeTypeSchema>;
export type BillType = typeof billTypes.$inferSelect;
export type InsertBillType = z.infer<typeof insertBillTypeSchema>;

export type Transaction = {
  id: number;
  date: string;
  amount: string;
  description: string | null;
  category: string;
  type: 'expense' | 'bill' | 'income';
  createdAt: Date;
};

export type MonthlyStats = {
  totalIncome: number;
  totalExpenses: number;
  totalBills: number;
  balance: number;
  transactionCount: number;
};

export type CategoryBreakdown = {
  category: string;
  amount: number;
  percentage: number;
  color: string;
};

// Authentication types
// User types
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  profileImageUrl: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type UpsertUser = typeof users.$inferInsert;
