// Utilisation du fetch natif de Node.js (disponible depuis Node 18)
import type { WalletTransaction, InsertWalletTransaction } from '@shared/schema';

export interface OrangeMoneyTransaction {
  id: string;
  amount: string;
  currency: string;
  status: string;
  type: 'debit' | 'credit';
  description?: string;
  phone_number?: string;
  reference?: string;
  created_at: string;
  updated_at: string;
}

export interface OrangeMoneyApiResponse {
  status: string;
  data: OrangeMoneyTransaction[];
  message?: string;
}

export class OrangeMoneyService {
  private baseUrl = 'https://api.orange.com/orange-money-webpay';
  private apiKey: string;
  private clientId: string;

  constructor(apiKey: string, clientId: string) {
    this.apiKey = apiKey;
    this.clientId = clientId;
  }

  private async getAccessToken(): Promise<string> {
    try {
      const response = await fetch(`${this.baseUrl}/oauth/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'client_credentials',
          client_id: this.clientId,
          client_secret: this.apiKey,
        }),
      });

      if (!response.ok) {
        throw new Error(`Orange Money Auth Error: ${response.status}`);
      }

      const data = await response.json() as { access_token: string };
      return data.access_token;
    } catch (error) {
      console.error('Erreur d\'authentification Orange Money:', error);
      throw error;
    }
  }

  private async makeRequest<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const accessToken = await this.getAccessToken();
    const url = `${this.baseUrl}${endpoint}`;
    
    const headers = {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      'X-API-Version': '1',
      ...options?.headers,
    };

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      throw new Error(`Orange Money API Error: ${response.status} - ${response.statusText}`);
    }

    return response.json() as T;
  }

  /**
   * Récupère les transactions depuis Orange Money API
   * @param phoneNumber Numéro de téléphone associé au compte
   * @param limit Nombre maximum de transactions à récupérer
   * @param startDate Date de début (ISO string)
   * @param endDate Date de fin (ISO string)
   */
  async getTransactions(
    phoneNumber: string,
    limit = 100,
    startDate?: string,
    endDate?: string
  ): Promise<OrangeMoneyTransaction[]> {
    try {
      const params = new URLSearchParams();
      params.append('phone_number', phoneNumber);
      params.append('limit', limit.toString());
      
      if (startDate) {
        params.append('start_date', startDate);
      }
      
      if (endDate) {
        params.append('end_date', endDate);
      }

      // Note: L'endpoint exact peut varier selon la documentation Orange Money
      // Il faut vérifier avec la documentation officielle d'Orange Money
      const response = await this.makeRequest<OrangeMoneyApiResponse>(`/v1/transactions?${params.toString()}`);
      
      if (response.status === 'success') {
        return response.data;
      } else {
        throw new Error(response.message || 'Erreur lors de la récupération des transactions Orange Money');
      }
    } catch (error) {
      console.error('Erreur Orange Money Service:', error);
      throw error;
    }
  }

  /**
   * Vérifie la validité des identifiants API
   */
  async validateCredentials(): Promise<boolean> {
    try {
      // Tenter de récupérer un token d'accès pour valider les identifiants
      await this.getAccessToken();
      return true;
    } catch (error) {
      console.error('Identifiants Orange Money invalides:', error);
      return false;
    }
  }

  /**
   * Récupère le solde d'un compte Orange Money
   */
  async getAccountBalance(phoneNumber: string): Promise<{ balance: string; currency: string }> {
    try {
      const response = await this.makeRequest<{
        balance: string;
        currency: string;
      }>(`/v1/account/balance?phone_number=${phoneNumber}`);
      
      return response;
    } catch (error) {
      console.error('Erreur récupération solde Orange Money:', error);
      throw error;
    }
  }

  /**
   * Convertit une transaction Orange Money en format interne
   */
  static convertToWalletTransaction(
    orangeTransaction: OrangeMoneyTransaction,
    walletConnectionId: number
  ): InsertWalletTransaction {
    return {
      walletConnectionId,
      externalId: orangeTransaction.id,
      amount: orangeTransaction.amount,
      currency: orangeTransaction.currency,
      transactionType: orangeTransaction.type,
      description: orangeTransaction.description || orangeTransaction.reference || null,
      counterparty: orangeTransaction.phone_number || null,
      transactionDate: new Date(orangeTransaction.created_at),
      isImported: false,
      importedAsType: null,
      importedId: undefined,
    };
  }
}