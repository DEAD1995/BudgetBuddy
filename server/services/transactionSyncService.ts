import { db } from '../db';
import { 
  walletTransactions, 
  expenses, 
  income, 
  categorizationRules, 
  walletConnections 
} from '@shared/schema';
import { eq, and, desc } from 'drizzle-orm';
import { WalletService } from './walletService';
import type { 
  InsertExpense, 
  InsertIncome, 
  CategorizationRule,
  WalletTransaction 
} from '@shared/schema';

export interface SyncResult {
  success: boolean;
  processedTransactions: number;
  createdExpenses: number;
  createdIncomes: number;
  errors: string[];
}

export interface TransactionMapping {
  transactionId: number;
  suggestedType: 'expense' | 'income';
  suggestedCategory: string;
  amount: number;
  description: string;
  date: Date;
  provider: string;
  confidence: number; // Score de confiance de 0 à 1
}

export class TransactionSyncService {
  private walletService: WalletService;

  constructor() {
    this.walletService = new WalletService();
  }

  /**
   * Synchronise automatiquement toutes les transactions non importées d'un utilisateur
   */
  async autoSyncUserTransactions(userId: string): Promise<SyncResult> {
    const result: SyncResult = {
      success: true,
      processedTransactions: 0,
      createdExpenses: 0,
      createdIncomes: 0,
      errors: []
    };

    try {
      // 1. D'abord synchroniser les nouvelles transactions depuis les APIs
      const syncResult = await this.walletService.syncAllUserTransactions(userId);
      if (!syncResult.success) {
        result.errors.push(...syncResult.errors);
      }

      // 2. Récupérer toutes les transactions non importées
      const unimportedTransactions = await this.walletService.getUnimportedTransactions(userId);
      result.processedTransactions = unimportedTransactions.length;

      // 3. Récupérer les règles de catégorisation de l'utilisateur
      const rules = await this.getCategorizationRules(userId);

      // 4. Traiter chaque transaction
      for (const transaction of unimportedTransactions) {
        try {
          const mapping = this.analyzeTransaction(transaction, rules);
          
          // Auto-import seulement si la confiance est élevée (>= 0.8)
          if (mapping.confidence >= 0.8) {
            await this.importTransaction(mapping, userId);
            
            if (mapping.suggestedType === 'expense') {
              result.createdExpenses++;
            } else {
              result.createdIncomes++;
            }
          }
        } catch (error) {
          result.errors.push(
            `Erreur traitement transaction ${transaction.id}: ${error instanceof Error ? error.message : String(error)}`
          );
        }
      }

    } catch (error) {
      result.success = false;
      result.errors.push(
        `Erreur générale: ${error instanceof Error ? error.message : String(error)}`
      );
    }

    return result;
  }

  /**
   * Analyse une transaction et suggère un mapping
   */
  analyzeTransaction(
    transaction: WalletTransaction & { providerName: string }, 
    rules: CategorizationRule[]
  ): TransactionMapping {
    const amount = parseFloat(transaction.amount);
    const description = transaction.description || transaction.counterparty || 'Transaction';
    
    // Déterminer le type de transaction basé sur le montant et le type
    let suggestedType: 'expense' | 'income';
    let baseConfidence = 0.6;

    if (transaction.transactionType === 'debit') {
      suggestedType = 'expense';
      baseConfidence = 0.7; // Plus sûr pour les débits
    } else {
      // Pour les crédits, analyser le contexte
      if (this.isLikelyIncome(description)) {
        suggestedType = 'income';
        baseConfidence = 0.7;
      } else {
        suggestedType = 'expense'; // Par défaut, considérer comme une dépense
        baseConfidence = 0.5;
      }
    }

    // Rechercher une règle applicable
    let suggestedCategory = this.getDefaultCategory(suggestedType);
    let ruleConfidence = 0;

    const applicableRules = rules.filter(rule => 
      rule.isActive && 
      rule.transactionType === suggestedType &&
      (rule.provider === transaction.providerName || rule.provider === 'all')
    );

    for (const rule of applicableRules.sort((a, b) => (b.priority || 1) - (a.priority || 1))) {
      if (description.toLowerCase().includes(rule.keyword.toLowerCase())) {
        suggestedCategory = rule.category;
        ruleConfidence = 0.3; // Bonus de confiance pour une règle correspondante
        break;
      }
    }

    // Analyse contextuelle pour améliorer la confiance
    const contextConfidence = this.analyzeContext(description, amount, suggestedType);
    const finalConfidence = Math.min(1.0, baseConfidence + ruleConfidence + contextConfidence);

    return {
      transactionId: transaction.id,
      suggestedType,
      suggestedCategory,
      amount: Math.abs(amount),
      description,
      date: new Date(transaction.transactionDate),
      provider: transaction.providerName,
      confidence: finalConfidence
    };
  }

  /**
   * Importe une transaction mappée dans la base de données
   */
  private async importTransaction(mapping: TransactionMapping, userId: string): Promise<void> {
    const dateString = mapping.date.toISOString().split('T')[0];

    if (mapping.suggestedType === 'expense') {
      const expenseData: InsertExpense = {
        date: dateString,
        amount: mapping.amount.toFixed(2),
        description: `[${mapping.provider.toUpperCase()}] ${mapping.description}`,
        category: mapping.suggestedCategory
      };

      const [expense] = await db
        .insert(expenses)
        .values(expenseData)
        .returning();

      await this.walletService.markTransactionAsImported(
        mapping.transactionId, 
        'expense', 
        expense.id
      );

    } else {
      const incomeData: InsertIncome = {
        date: dateString,
        amount: mapping.amount.toFixed(2),
        description: `[${mapping.provider.toUpperCase()}] ${mapping.description}`,
        type: mapping.suggestedCategory
      };

      const [incomeRecord] = await db
        .insert(income)
        .values(incomeData)
        .returning();

      await this.walletService.markTransactionAsImported(
        mapping.transactionId, 
        'income', 
        incomeRecord.id
      );
    }
  }

  /**
   * Récupère les règles de catégorisation d'un utilisateur
   */
  private async getCategorizationRules(userId: string): Promise<CategorizationRule[]> {
    return await db
      .select()
      .from(categorizationRules)
      .where(and(
        eq(categorizationRules.userId, userId),
        eq(categorizationRules.isActive, true)
      ))
      .orderBy(desc(categorizationRules.priority));
  }

  /**
   * Détermine si une description suggère un revenu
   */
  private isLikelyIncome(description: string): boolean {
    const incomeKeywords = [
      'salaire', 'salary', 'paie', 'virement', 'transfer',
      'freelance', 'client', 'payment', 'paiement',
      'bonus', 'prime', 'remboursement', 'refund'
    ];

    const lowerDesc = description.toLowerCase();
    return incomeKeywords.some(keyword => lowerDesc.includes(keyword));
  }

  /**
   * Retourne la catégorie par défaut selon le type
   */
  private getDefaultCategory(type: 'expense' | 'income'): string {
    if (type === 'expense') {
      return 'Autres';
    } else {
      return 'Autres revenus';
    }
  }

  /**
   * Analyse le contexte pour améliorer la confiance
   */
  private analyzeContext(description: string, amount: number, type: 'expense' | 'income'): number {
    let contextBonus = 0;

    // Bonus pour descriptions détaillées
    if (description.length > 10) {
      contextBonus += 0.1;
    }

    // Bonus pour montants typiques
    if (type === 'expense') {
      if (amount < 10000) { // Montants raisonnables pour les dépenses courantes
        contextBonus += 0.1;
      }
    } else {
      if (amount > 50000) { // Montants plus élevés suggèrent des revenus
        contextBonus += 0.1;
      }
    }

    return Math.min(0.2, contextBonus); // Maximum 20% de bonus contextuel
  }

  /**
   * Obtient les suggestions de mapping pour un utilisateur (pour révision manuelle)
   */
  async getSuggestedMappings(userId: string): Promise<TransactionMapping[]> {
    const unimportedTransactions = await this.walletService.getUnimportedTransactions(userId);
    const rules = await this.getCategorizationRules(userId);

    return unimportedTransactions.map(transaction => 
      this.analyzeTransaction(transaction, rules)
    ).sort((a, b) => b.confidence - a.confidence); // Trier par confiance décroissante
  }

  /**
   * Importe manuellement une transaction avec les paramètres fournis
   */
  async manualImportTransaction(
    userId: string,
    transactionId: number,
    type: 'expense' | 'income',
    category: string,
    customDescription?: string
  ): Promise<void> {
    // Récupérer la transaction
    const [transaction] = await db
      .select()
      .from(walletTransactions)
      .leftJoin(walletConnections, eq(walletTransactions.walletConnectionId, walletConnections.id))
      .where(and(
        eq(walletTransactions.id, transactionId),
        eq(walletConnections.userId, userId)
      ));

    if (!transaction.wallet_transactions) {
      throw new Error('Transaction introuvable');
    }

    const amount = Math.abs(parseFloat(transaction.wallet_transactions.amount));
    const dateString = new Date(transaction.wallet_transactions.transactionDate).toISOString().split('T')[0];
    const description = customDescription || 
      `[${transaction.wallet_connections?.provider?.toUpperCase() || 'WALLET'}] ${
        transaction.wallet_transactions.description || transaction.wallet_transactions.counterparty || 'Transaction'
      }`;

    if (type === 'expense') {
      const expenseData: InsertExpense = {
        date: dateString,
        amount: amount.toFixed(2),
        description,
        category
      };

      const [expense] = await db
        .insert(expenses)
        .values(expenseData)
        .returning();

      await this.walletService.markTransactionAsImported(transactionId, 'expense', expense.id);

    } else {
      const incomeData: InsertIncome = {
        date: dateString,
        amount: amount.toFixed(2),
        description,
        type: category
      };

      const [incomeRecord] = await db
        .insert(income)
        .values(incomeData)
        .returning();

      await this.walletService.markTransactionAsImported(transactionId, 'income', incomeRecord.id);
    }
  }
}