import { createCipheriv, createDecipheriv, randomBytes, scryptSync, createHmac, timingSafeEqual } from 'crypto';

export class EncryptionService {
  private secretKey: string;
  private derivedKey: Buffer;
  private salt: Buffer;
  private readonly ALGORITHM = 'aes-256-cbc';
  private readonly IV_LENGTH = 16;
  private readonly KEY_LENGTH = 32;
  private readonly TAG_LENGTH = 32;
  private readonly VERSION = 'v1';

  constructor() {
    this.secretKey = process.env.WALLET_SECRET_KEY!;
    if (!this.secretKey) {
      throw new Error('WALLET_SECRET_KEY environment variable is required');
    }
    
    // Valider la force de la clé secrète
    this.validateSecretKey(this.secretKey);
    
    // Utiliser un salt fixe pour maintenir la compatibilité avec les données existantes
    // En production, chaque application devrait avoir un salt unique
    this.salt = Buffer.from('replit-wallet-salt-2024', 'utf8');
    
    // Dériver la clé de chiffrement avec scrypt
    this.derivedKey = scryptSync(this.secretKey, this.salt, this.KEY_LENGTH);
  }

  /**
   * Valide la force de la clé secrète
   * @param key Clé secrète à valider
   */
  private validateSecretKey(key: string): void {
    if (key.length < 32) {
      throw new Error('WALLET_SECRET_KEY doit contenir au moins 32 caractères');
    }
    
    // Vérifier la complexité : au moins 3 types de caractères différents
    const hasLower = /[a-z]/.test(key);
    const hasUpper = /[A-Z]/.test(key);
    const hasDigits = /\d/.test(key);
    const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(key);
    
    const complexity = [hasLower, hasUpper, hasDigits, hasSpecial].filter(Boolean).length;
    if (complexity < 3) {
      console.warn('WALLET_SECRET_KEY: Clé faible détectée. Utilisez une combinaison de majuscules, minuscules, chiffres et caractères spéciaux.');
    }
  }

  /**
   * Chiffre une chaîne de caractères sensible avec authentification
   * @param text Texte à chiffrer
   * @returns Texte chiffré avec IV et HMAC (format: v1:iv:encrypted:hmac)
   */
  encrypt(text: string): string {
    try {
      if (!text) {
        throw new Error('Texte à chiffrer vide ou invalide');
      }

      // Générer un IV aléatoire
      const iv = randomBytes(this.IV_LENGTH);
      
      // Chiffrer les données
      const cipher = createCipheriv(this.ALGORITHM, this.derivedKey, iv);
      let encrypted = cipher.update(text, 'utf8', 'hex');
      encrypted += cipher.final('hex');
      
      // Calculer HMAC pour l'authentification et l'intégrité
      const hmac = createHmac('sha256', this.derivedKey);
      hmac.update(this.VERSION);
      hmac.update(iv);
      hmac.update(Buffer.from(encrypted, 'hex'));
      const tag = hmac.digest('hex');
      
      // Format: version:iv:encrypted:hmac
      return `${this.VERSION}:${iv.toString('hex')}:${encrypted}:${tag}`;
    } catch (error) {
      console.error('Erreur de chiffrement:', error);
      throw new Error('Impossible de chiffrer les données sensibles');
    }
  }

  /**
   * Déchiffre une chaîne chiffrée avec vérification d'authentification
   * @param encryptedText Texte chiffré (formats supportés: "iv:encrypted" ou "v1:iv:encrypted:hmac")
   * @returns Texte déchiffré
   */
  decrypt(encryptedText: string): string {
    try {
      if (!encryptedText) {
        throw new Error('Données chiffrées vides ou invalides');
      }

      const parts = encryptedText.split(':');
      
      // Compatibilité descendante avec l'ancien format (iv:encrypted)
      if (parts.length === 2) {
        return this.decryptLegacyFormat(parts[0], parts[1]);
      }
      
      // Nouveau format avec authentification (v1:iv:encrypted:hmac)
      if (parts.length === 4) {
        return this.decryptSecureFormat(parts[0], parts[1], parts[2], parts[3]);
      }
      
      throw new Error('Format de données chiffrées non reconnu');
    } catch (error) {
      console.error('Erreur de déchiffrement:', error);
      throw new Error('Impossible de déchiffrer les données sensibles');
    }
  }

  /**
   * Déchiffre les données au format legacy (compatibilité descendante)
   * @param ivHex IV en hexadécimal
   * @param encryptedHex Données chiffrées en hexadécimal
   * @returns Texte déchiffré
   */
  private decryptLegacyFormat(ivHex: string, encryptedHex: string): string {
    console.warn('Déchiffrement d\'un format legacy détecté - migration recommandée');
    
    const iv = Buffer.from(ivHex, 'hex');
    
    // Utiliser createDecipher pour la compatibilité avec les anciennes données
    const decipher = createDecipheriv(this.ALGORITHM, this.derivedKey, iv);
    
    let decrypted = decipher.update(encryptedHex, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  }

  /**
   * Déchiffre les données au format sécurisé avec vérification HMAC
   * @param version Version du format
   * @param ivHex IV en hexadécimal
   * @param encryptedHex Données chiffrées en hexadécimal
   * @param providedTag HMAC fourni
   * @returns Texte déchiffré
   */
  private decryptSecureFormat(version: string, ivHex: string, encryptedHex: string, providedTag: string): string {
    if (version !== this.VERSION) {
      throw new Error(`Version de chiffrement non supportée: ${version}`);
    }

    const iv = Buffer.from(ivHex, 'hex');
    const encrypted = Buffer.from(encryptedHex, 'hex');
    
    // Vérifier l'authentification HMAC
    const hmac = createHmac('sha256', this.derivedKey);
    hmac.update(version);
    hmac.update(iv);
    hmac.update(encrypted);
    const computedTag = hmac.digest('hex');
    
    // Comparaison sécurisée contre les attaques temporelles
    if (!timingSafeEqual(Buffer.from(providedTag, 'hex'), Buffer.from(computedTag, 'hex'))) {
      throw new Error('Échec de la vérification d\'authenticité des données');
    }
    
    // Déchiffrer les données
    const decipher = createDecipheriv(this.ALGORITHM, this.derivedKey, iv);
    let decrypted = decipher.update(encrypted, null, 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  }

  /**
   * Vérifie si une chaîne semble être chiffrée
   * @param text Texte à vérifier
   * @returns true si le texte semble chiffré
   */
  isEncrypted(text: string): boolean {
    if (!text) return false;
    
    const parts = text.split(':');
    const hexRegex = /^[a-fA-F0-9]+$/;
    
    // Format legacy: iv:encrypted (hex:hex)
    if (parts.length === 2) {
      return hexRegex.test(parts[0]) && hexRegex.test(parts[1]) && parts[0].length === 32;
    }
    
    // Nouveau format: v1:iv:encrypted:hmac
    if (parts.length === 4) {
      return parts[0] === this.VERSION &&
             hexRegex.test(parts[1]) && parts[1].length === 32 && // IV = 16 bytes = 32 hex chars
             hexRegex.test(parts[2]) && // Données chiffrées
             hexRegex.test(parts[3]) && parts[3].length === 64;   // HMAC = 32 bytes = 64 hex chars
    }
    
    return false;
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
    if (!apiKey || typeof apiKey !== 'string') return false;
    
    // Vérifications de sécurité de base
    if (apiKey.length < 20 || apiKey.length > 200) return false;
    
    // Les clés Wave ont des patterns spécifiques
    const wavePatterns = [
      /^wave_[a-zA-Z0-9]{20,}$/, // Format wave_xxxxx
      /^sk_[a-zA-Z0-9]{20,}$/,   // Format sk_xxxxx (secret key)
      /^pk_[a-zA-Z0-9]{20,}$/,   // Format pk_xxxxx (public key)
      /^[a-zA-Z0-9_-]{32,64}$/   // Format générique sécurisé
    ];
    
    return wavePatterns.some(pattern => pattern.test(apiKey)) && 
           !/[\s<>"'&]/.test(apiKey); // Pas de caractères dangereux
  }

  /**
   * Valide le format d'une clé API Orange Money
   * @param apiKey Clé API à valider
   * @returns true si le format semble valide
   */
  validateOrangeMoneyApiKey(apiKey: string): boolean {
    if (!apiKey || typeof apiKey !== 'string') return false;
    
    // Vérifications de sécurité de base
    if (apiKey.length < 16 || apiKey.length > 200) return false;
    
    // Les clés Orange Money ont des formats variés
    const orangePatterns = [
      /^[a-fA-F0-9]{32}$/,                    // Format UUID sans tirets
      /^[a-fA-F0-9-]{36}$/,                   // Format UUID avec tirets
      /^om_[a-zA-Z0-9]{20,}$/,                // Format om_xxxxx
      /^orange_[a-zA-Z0-9]{16,}$/,            // Format orange_xxxxx
      /^[a-zA-Z0-9_-]{24,64}$/,               // Format générique
      /^[A-Z0-9]{20,40}$/                     // Format majuscules + chiffres
    ];
    
    return orangePatterns.some(pattern => pattern.test(apiKey)) && 
           !/[\s<>"'&]/.test(apiKey); // Pas de caractères dangereux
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