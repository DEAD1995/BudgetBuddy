import { createCipher, createDecipher, randomBytes } from 'crypto';

export class EncryptionService {
  private secretKey: string;

  constructor() {
    this.secretKey = process.env.WALLET_SECRET_KEY!;
    if (!this.secretKey) {
      throw new Error('WALLET_SECRET_KEY environment variable is required');
    }
  }

  /**
   * Chiffre une chaîne de caractères sensible
   * @param text Texte à chiffrer
   * @returns Texte chiffré avec IV (format: iv:encrypted)
   */
  encrypt(text: string): string {
    try {
      // Générer un vecteur d'initialisation aléatoire
      const iv = randomBytes(16);
      const cipher = createCipher('aes-256-cbc', this.secretKey);
      
      let encrypted = cipher.update(text, 'utf8', 'hex');
      encrypted += cipher.final('hex');
      
      // Retourner IV + données chiffrées (séparés par :)
      return iv.toString('hex') + ':' + encrypted;
    } catch (error) {
      console.error('Erreur de chiffrement:', error);
      throw new Error('Impossible de chiffrer les données sensibles');
    }
  }

  /**
   * Déchiffre une chaîne chiffrée
   * @param encryptedText Texte chiffré (format: iv:encrypted)
   * @returns Texte déchiffré
   */
  decrypt(encryptedText: string): string {
    try {
      // Séparer IV et données chiffrées
      const parts = encryptedText.split(':');
      if (parts.length !== 2) {
        throw new Error('Format de données chiffrées invalide');
      }

      const iv = Buffer.from(parts[0], 'hex');
      const encrypted = parts[1];
      
      const decipher = createDecipher('aes-256-cbc', this.secretKey);
      
      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      
      return decrypted;
    } catch (error) {
      console.error('Erreur de déchiffrement:', error);
      throw new Error('Impossible de déchiffrer les données sensibles');
    }
  }

  /**
   * Vérifie si une chaîne semble être chiffrée
   * @param text Texte à vérifier
   * @returns true si le texte semble chiffré
   */
  isEncrypted(text: string): boolean {
    // Un texte chiffré a le format iv:encrypted (hex:hex)
    const parts = text.split(':');
    if (parts.length !== 2) return false;
    
    // Vérifier que les deux parties sont en hexadécimal
    const hexRegex = /^[a-fA-F0-9]+$/;
    return hexRegex.test(parts[0]) && hexRegex.test(parts[1]) && parts[0].length === 32; // IV = 16 bytes = 32 hex chars
  }

  /**
   * Chiffre les clés API dans un objet de connexion
   * @param apiKey Clé API en clair
   * @returns Clé API chiffrée
   */
  encryptApiKey(apiKey: string): string {
    if (!apiKey || apiKey.trim() === '') {
      throw new Error('Clé API vide ou invalide');
    }
    return this.encrypt(apiKey.trim());
  }

  /**
   * Déchiffre une clé API pour utilisation
   * @param encryptedApiKey Clé API chiffrée
   * @returns Clé API en clair
   */
  decryptApiKey(encryptedApiKey: string): string {
    if (!encryptedApiKey || encryptedApiKey.trim() === '') {
      throw new Error('Clé API chiffrée vide ou invalide');
    }
    
    // Si la clé n'est pas chiffrée (données existantes), la retourner telle quelle
    if (!this.isEncrypted(encryptedApiKey)) {
      console.warn('Clé API non chiffrée détectée - migration nécessaire');
      return encryptedApiKey;
    }
    
    return this.decrypt(encryptedApiKey);
  }

  /**
   * Nettoie les traces de données sensibles des logs
   * @param apiKey Clé API à nettoyer
   * @returns Clé partiellement masquée pour les logs
   */
  maskApiKey(apiKey: string): string {
    if (!apiKey || apiKey.length <= 8) {
      return '***';
    }
    
    // Afficher seulement les 4 premiers et 4 derniers caractères
    return `${apiKey.substring(0, 4)}...${apiKey.substring(apiKey.length - 4)}`;
  }

  /**
   * Valide le format d'une clé API Wave
   * @param apiKey Clé API à valider
   * @returns true si le format semble valide
   */
  validateWaveApiKey(apiKey: string): boolean {
    // Les clés Wave commencent généralement par "wave_" ou ont un format spécifique
    return apiKey.length >= 20 && (
      apiKey.startsWith('wave_') || 
      apiKey.startsWith('sk_') ||
      /^[a-zA-Z0-9_-]{20,}$/.test(apiKey)
    );
  }

  /**
   * Valide le format d'une clé API Orange Money
   * @param apiKey Clé API à valider
   * @returns true si le format semble valide
   */
  validateOrangeMoneyApiKey(apiKey: string): boolean {
    // Les clés Orange Money ont généralement un format UUID ou similaire
    return apiKey.length >= 16 && /^[a-zA-Z0-9_-]{16,}$/.test(apiKey);
  }

  /**
   * Valide une clé API selon le provider
   * @param provider Provider ('wave' ou 'orange_money')
   * @param apiKey Clé API à valider
   * @returns true si la clé semble valide pour ce provider
   */
  validateApiKeyForProvider(provider: string, apiKey: string): boolean {
    switch (provider) {
      case 'wave':
        return this.validateWaveApiKey(apiKey);
      case 'orange_money':
        return this.validateOrangeMoneyApiKey(apiKey);
      default:
        return apiKey.length >= 16; // Validation générique
    }
  }
}

// Instance singleton du service de chiffrement
export const encryptionService = new EncryptionService();