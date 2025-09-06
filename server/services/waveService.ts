// Utilisation du fetch natif de Node.js (disponible depuis Node 18)
import type { WalletTransaction, InsertWalletTransaction } from '@shared/schema';

export interface WaveTransaction {
  id: string;
  amount: string;
  currency: string;
  status: string;
  type: 'debit' | 'credit';
  description?: string;
  counterparty?: string;
  created_at: string;
  updated_at: string;
}

export interface WaveApiResponse {
  success: boolean;
  data: WaveTransaction[];
  message?: string;
}

export class WaveService {
  private baseUrl = 'https://api.wave.com';
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  private async makeRequest<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    
    const headers = {
      'Authorization': `Bearer ${this.apiKey}`,
      'Content-Type': 'application/json',
      ...options?.headers,
    };

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      throw new Error(`Wave API Error: ${response.status} - ${response.statusText}`);
    }

    return response.json() as T;
  }

  /**
   * Récupère les transactions depuis Wave Money API
   * @param limit Nombre maximum de transactions à récupérer
   * @param startDate Date de début (ISO string)
   * @param endDate Date de fin (ISO string)
   */
  async getTransactions(limit = 100, startDate?: string, endDate?: string): Promise<WaveTransaction[]> {
    try {
      const params = new URLSearchParams();
      params.append('limit', limit.toString());
      
      if (startDate) {
        params.append('start_date', startDate);
      }
      
      if (endDate) {
        params.append('end_date', endDate);
      }

      // Note: L'endpoint exact peut varier selon la documentation Wave
      // Il faut vérifier avec la documentation officielle de Wave
      const response = await this.makeRequest<WaveApiResponse>(`/v1/transactions?${params.toString()}`);
      
      if (response.success) {
        return response.data;
      } else {
        throw new Error(response.message || 'Erreur lors de la récupération des transactions Wave');
      }
    } catch (error) {
      console.error('Erreur Wave Service:', error);
      throw error;
    }
  }

  /**
   * Vérifie la validité de la clé API
   */
  async validateApiKey(): Promise<boolean> {
    try {
      // Tenter une requête simple pour valider la clé API
      await this.makeRequest('/v1/account/balance');
      return true;
    } catch (error) {
      console.error('Clé API Wave invalide:', error);
      return false;
    }
  }

  /**
   * Récupère le solde du compte Wave
   */
  async getAccountBalance(): Promise<{ balance: string; currency: string }> {
    try {
      const response = await this.makeRequest<{
        balance: string;
        currency: string;
      }>('/v1/account/balance');
      
      return response;
    } catch (error) {
      console.error('Erreur récupération solde Wave:', error);
      throw error;
    }
  }

  /**
   * Convertit une transaction Wave en format interne
   */
  static convertToWalletTransaction(
    waveTransaction: WaveTransaction,
    walletConnectionId: number
  ): InsertWalletTransaction {
    return {
      walletConnectionId,
      externalId: waveTransaction.id,
      amount: waveTransaction.amount,
      currency: waveTransaction.currency,
      transactionType: waveTransaction.type,
      description: waveTransaction.description || null,
      counterparty: waveTransaction.counterparty || null,
      transactionDate: new Date(waveTransaction.created_at),
      isImported: false,
      importedAsType: null,
      importedId: undefined,
    };
  }
}