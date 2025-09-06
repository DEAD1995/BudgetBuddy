import { db } from '../db';
import { walletConnections, walletTransactions, expenses, income } from '@shared/schema';
import { eq, and } from 'drizzle-orm';
import { WaveService } from './waveService';
import { OrangeMoneyService } from './orangeMoneyService';
import { encryptionService } from './encryptionService';
import type { 
  WalletConnection, 
  InsertWalletConnection, 
  WalletTransaction, 
  InsertWalletTransaction 
} from '@shared/schema';

export class WalletService {
  
  /**
   * Créer une nouvelle connexion de portefeuille
   */
  async createWalletConnection(connection: InsertWalletConnection): Promise<WalletConnection> {
    // Valider la clé API selon le provider
    if (!encryptionService.validateApiKeyForProvider(connection.provider, connection.apiKey)) {
      throw new Error(`Format de clé API invalide pour ${connection.provider}`);
    }

    // Chiffrer la clé API avant stockage
    const encryptedConnection = {
      ...connection,
      apiKey: encryptionService.encryptApiKey(connection.apiKey)
    };

    console.log(`Création connexion ${connection.provider} pour utilisateur ${connection.userId} avec clé ${encryptionService.maskApiKey(connection.apiKey)}`);

    const [newConnection] = await db
      .insert(walletConnections)
      .values(encryptedConnection)
      .returning();
    
    return newConnection;
  }

  /**
   * Récupérer toutes les connexions de portefeuille d'un utilisateur
   */
  async getUserWalletConnections(userId: string): Promise<WalletConnection[]> {
    return await db
      .select()
      .from(walletConnections)
      .where(eq(walletConnections.userId, userId));
  }

  /**
   * Récupérer une connexion de portefeuille spécifique
   */
  async getWalletConnection(connectionId: number): Promise<WalletConnection | null> {
    const [connection] = await db
      .select()
      .from(walletConnections)
      .where(eq(walletConnections.id, connectionId));
    
    return connection || null;
  }

  /**
   * Récupérer une transaction de portefeuille spécifique
   */
  async getWalletTransaction(transactionId: number): Promise<WalletTransaction | undefined> {
    const [transaction] = await db
      .select()
      .from(walletTransactions)
      .where(eq(walletTransactions.id, transactionId));
    
    return transaction;
  }

  /**
   * Mettre à jour le statut d'une connexion
   */
  async updateWalletConnectionStatus(connectionId: number, isActive: boolean): Promise<void> {
    await db
      .update(walletConnections)
      .set({ isActive, updatedAt: new Date() })
      .where(eq(walletConnections.id, connectionId));
  }

  /**
   * Supprimer une connexion de portefeuille
   */
  async deleteWalletConnection(connectionId: number): Promise<void> {
    // Supprimer d'abord les transactions liées
    await db
      .delete(walletTransactions)
      .where(eq(walletTransactions.walletConnectionId, connectionId));
    
    // Puis supprimer la connexion
    await db
      .delete(walletConnections)
      .where(eq(walletConnections.id, connectionId));
  }

  /**
   * Synchroniser les transactions pour toutes les connexions actives d'un utilisateur
   */
  async syncAllUserTransactions(userId: string): Promise<{
    success: boolean;
    syncedConnections: number;
    totalTransactions: number;
    errors: string[];
  }> {
    const connections = await db
      .select()
      .from(walletConnections)
      .where(and(
        eq(walletConnections.userId, userId),
        eq(walletConnections.isActive, true)
      ));

    let syncedConnections = 0;
    let totalTransactions = 0;
    const errors: string[] = [];

    for (const connection of connections) {
      try {
        const transactions = await this.syncConnectionTransactions(connection.id);
        syncedConnections++;
        totalTransactions += transactions.length;
        
        // Mettre à jour la date de dernière synchronisation
        await db
          .update(walletConnections)
          .set({ lastSyncAt: new Date() })
          .where(eq(walletConnections.id, connection.id));
          
      } catch (error) {
        errors.push(`Erreur sync ${connection.provider}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }

    return {
      success: errors.length === 0,
      syncedConnections,
      totalTransactions,
      errors
    };
  }

  /**
   * Synchroniser les transactions pour une connexion spécifique
   */
  async syncConnectionTransactions(connectionId: number): Promise<WalletTransaction[]> {
    const connection = await this.getWalletConnection(connectionId);
    if (!connection) {
      throw new Error('Connexion de portefeuille introuvable');
    }

    // Déchiffrer la clé API pour utilisation
    let decryptedApiKey: string;
    try {
      decryptedApiKey = encryptionService.decryptApiKey(connection.apiKey);
    } catch (error) {
      console.error(`Erreur déchiffrement clé API pour connexion ${connectionId}:`, error);
      throw new Error('Impossible de déchiffrer la clé API. Reconnexion nécessaire.');
    }

    let externalTransactions: any[] = [];

    console.log(`Synchronisation ${connection.provider} pour connexion ${connectionId} avec clé ${encryptionService.maskApiKey(decryptedApiKey)}`);

    if (connection.provider === 'wave') {
      const waveService = new WaveService(decryptedApiKey);
      externalTransactions = await waveService.getTransactions(100);
      
    } else if (connection.provider === 'orange_money') {
      // Pour Orange Money, on a besoin du client ID, on peut l'ajouter au schéma plus tard
      // ou le stocker dans un champ supplémentaire
      const orangeService = new OrangeMoneyService(decryptedApiKey, 'client_id_placeholder');
      externalTransactions = await orangeService.getTransactions(connection.phoneNumber, 100);
    }

    const newTransactions: WalletTransaction[] = [];

    for (const extTransaction of externalTransactions) {
      // Vérifier si la transaction existe déjà
      const [existing] = await db
        .select()
        .from(walletTransactions)
        .where(and(
          eq(walletTransactions.walletConnectionId, connectionId),
          eq(walletTransactions.externalId, extTransaction.id)
        ));

      if (!existing) {
        // Convertir la transaction selon le provider
        let walletTransaction: InsertWalletTransaction;
        
        if (connection.provider === 'wave') {
          walletTransaction = WaveService.convertToWalletTransaction(extTransaction, connectionId);
        } else {
          walletTransaction = OrangeMoneyService.convertToWalletTransaction(extTransaction, connectionId);
        }

        const [newTransaction] = await db
          .insert(walletTransactions)
          .values(walletTransaction)
          .returning();
          
        newTransactions.push(newTransaction);
      }
    }

    return newTransactions;
  }

  /**
   * Récupérer les transactions non importées d'un utilisateur
   */
  async getUnimportedTransactions(userId: string): Promise<(WalletTransaction & { providerName: string })[]> {
    const result = await db
      .select({
        id: walletTransactions.id,
        walletConnectionId: walletTransactions.walletConnectionId,
        externalId: walletTransactions.externalId,
        amount: walletTransactions.amount,
        currency: walletTransactions.currency,
        transactionType: walletTransactions.transactionType,
        description: walletTransactions.description,
        counterparty: walletTransactions.counterparty,
        transactionDate: walletTransactions.transactionDate,
        isImported: walletTransactions.isImported,
        importedAsType: walletTransactions.importedAsType,
        importedId: walletTransactions.importedId,
        createdAt: walletTransactions.createdAt,
        providerName: walletConnections.provider
      })
      .from(walletTransactions)
      .leftJoin(walletConnections, eq(walletTransactions.walletConnectionId, walletConnections.id))
      .where(and(
        eq(walletConnections.userId, userId),
        eq(walletTransactions.isImported, false)
      ))
      .orderBy(walletTransactions.transactionDate);

    // Filtrer les résultats avec provider null (ne devrait pas arriver mais sécurité TypeScript)
    return result.filter((item): item is typeof item & { providerName: string } => 
      item.providerName !== null
    );
  }

  /**
   * Marquer une transaction comme importée
   */
  async markTransactionAsImported(
    transactionId: number, 
    importedAsType: 'expense' | 'income', 
    importedId: number
  ): Promise<void> {
    await db
      .update(walletTransactions)
      .set({ 
        isImported: true, 
        importedAsType, 
        importedId 
      })
      .where(eq(walletTransactions.id, transactionId));
  }

  /**
   * Tester la connexion à un portefeuille
   */
  async testConnection(connectionId: number): Promise<{ success: boolean; message: string }> {
    const connection = await this.getWalletConnection(connectionId);
    if (!connection) {
      return { success: false, message: 'Connexion introuvable' };
    }

    // Déchiffrer la clé API pour le test
    let decryptedApiKey: string;
    try {
      decryptedApiKey = encryptionService.decryptApiKey(connection.apiKey);
    } catch (error) {
      console.error(`Erreur déchiffrement clé API pour test connexion ${connectionId}:`, error);
      return { 
        success: false, 
        message: 'Impossible de déchiffrer la clé API. Reconnexion nécessaire.' 
      };
    }

    console.log(`Test connexion ${connection.provider} pour connexion ${connectionId} avec clé ${encryptionService.maskApiKey(decryptedApiKey)}`);

    try {
      if (connection.provider === 'wave') {
        const waveService = new WaveService(decryptedApiKey);
        const isValid = await waveService.validateApiKey();
        return { 
          success: isValid, 
          message: isValid ? 'Connexion Wave réussie' : 'Clé API Wave invalide' 
        };
      } else if (connection.provider === 'orange_money') {
        const orangeService = new OrangeMoneyService(decryptedApiKey, 'client_id_placeholder');
        const isValid = await orangeService.validateCredentials();
        return { 
          success: isValid, 
          message: isValid ? 'Connexion Orange Money réussie' : 'Identifiants Orange Money invalides' 
        };
      }
      
      return { success: false, message: 'Provider non supporté' };
    } catch (error) {
      return { 
        success: false, 
        message: `Erreur de connexion: ${error instanceof Error ? error.message : String(error)}` 
      };
    }
  }
}