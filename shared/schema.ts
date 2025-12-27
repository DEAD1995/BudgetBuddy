import { pgTable, text, serial, decimal, date, timestamp, boolean, integer, unique, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { relations } from "drizzle-orm";
import { z } from "zod";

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

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  profileImageUrl: text("profile_image_url"),
  password: text("password").notNull(),
  createdAt: timestamp("created_at"),
  updatedAt: timestamp("updated_at"),
});

// Table pour gérer les connexions aux portefeuilles électroniques
export const walletConnections = pgTable("wallet_connections", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  provider: text("provider").notNull(), // 'wave' ou 'orange_money'
  apiKey: text("api_key").notNull(),
  phoneNumber: text("phone_number").notNull(), // Numéro associé au portefeuille
  isActive: boolean("is_active").default(true).notNull(),
  lastSyncAt: timestamp("last_sync_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  // Index pour améliorer les performances
  userIdIdx: index("wallet_connections_user_id_idx").on(table.userId),
  providerIdx: index("wallet_connections_provider_idx").on(table.provider),
}));

// Table pour stocker les transactions importées des portefeuilles
export const walletTransactions = pgTable("wallet_transactions", {
  id: serial("id").primaryKey(),
  walletConnectionId: integer("wallet_connection_id").notNull().references(() => walletConnections.id),
  externalId: text("external_id").notNull(), // ID de la transaction dans l'API du fournisseur
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  currency: text("currency").notNull().default("XOF"), // Franc CFA
  transactionType: text("transaction_type").notNull(), // 'debit', 'credit'
  description: text("description"),
  counterparty: text("counterparty"), // Nom/numéro de l'autre partie
  transactionDate: timestamp("transaction_date").notNull(),
  isImported: boolean("is_imported").default(false).notNull(), // Indique si importé dans expenses/income
  importedAsType: text("imported_as_type"), // 'expense', 'income', null si pas importé
  importedId: integer("imported_id"), // ID dans la table expense/income correspondante
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  // Contrainte d'unicité pour éviter les doublons de transactions
  uniqueExternalTransaction: unique("unique_external_transaction").on(table.walletConnectionId, table.externalId),
  // Index pour améliorer les performances
  walletConnectionIdx: index("wallet_connection_idx").on(table.walletConnectionId),
  externalIdIdx: index("external_id_idx").on(table.externalId),
  transactionDateIdx: index("transaction_date_idx").on(table.transactionDate),
}));

// Table pour les règles d'auto-catégorisation
export const categorizationRules = pgTable("categorization_rules", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  provider: text("provider").notNull(), // 'wave', 'orange_money', 'all'
  keyword: text("keyword").notNull(), // Mot-clé dans la description
  category: text("category").notNull(), // Catégorie à appliquer
  transactionType: text("transaction_type").notNull(), // 'expense', 'income'
  isActive: boolean("is_active").default(true).notNull(),
  priority: integer("priority").default(1), // Pour gérer l'ordre des règles
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  // Index pour améliorer les performances
  userIdIdx: index("categorization_rules_user_id_idx").on(table.userId),
  keywordIdx: index("categorization_rules_keyword_idx").on(table.keyword),
  categoryIdx: index("categorization_rules_category_idx").on(table.category),
}));

export const expenseForecasts = pgTable("expense_forecasts", {
  id: serial("id").primaryKey(),
  date: date("date").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  description: text("description"),
  category: text("category").notNull(),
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

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertWalletConnectionSchema = createInsertSchema(walletConnections).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertWalletTransactionSchema = createInsertSchema(walletTransactions).omit({
  id: true,
  createdAt: true,
});

export const insertCategorizationRuleSchema = createInsertSchema(categorizationRules).omit({
  id: true,
  createdAt: true,
});

export const insertExpenseForecastSchema = createInsertSchema(expenseForecasts).omit({
  id: true,
  createdAt: true,
});

export const loginSchema = z.object({
  email: z.string().email("Email invalide"),
  password: z.string().min(1, "Mot de passe requis"),
});

export const registerSchema = z.object({
  email: z.string().email("Email invalide"),
  password: z.string().min(6, "Le mot de passe doit contenir au moins 6 caractères"),
  firstName: z.string().min(1, "Le prénom est requis"),
  lastName: z.string().min(1, "Le nom est requis"),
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
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type LoginData = z.infer<typeof loginSchema>;
export type RegisterData = z.infer<typeof registerSchema>;
export type WalletConnection = typeof walletConnections.$inferSelect;
export type InsertWalletConnection = z.infer<typeof insertWalletConnectionSchema>;
export type WalletTransaction = typeof walletTransactions.$inferSelect;
export type InsertWalletTransaction = z.infer<typeof insertWalletTransactionSchema>;
export type CategorizationRule = typeof categorizationRules.$inferSelect;
export type InsertCategorizationRule = z.infer<typeof insertCategorizationRuleSchema>;
export type ExpenseForecast = typeof expenseForecasts.$inferSelect;
export type InsertExpenseForecast = z.infer<typeof insertExpenseForecastSchema>;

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
