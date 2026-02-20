/* ================================================ */
/* PASSWORD ENCRYPTION & DECRYPTION UTILITY        */
/* ================================================ */
 
// ⚠️ NOTE: For PRODUCTION, use environment variables for the encryption key
// Never hardcode secret keys in production code
const ENCRYPTION_KEY = "MySecretKey_2026"; // Change this to a strong secret key
 
// ================================================
// OPTION 1: USING CRYPTO-JS (Reversible Encryption)
// ================================================
// First, add this CDN link to your HTML file:
// <script src="https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.1.1/crypto-js.min.js"></script>
 
/**
 * Encrypt password using CryptoJS
 * @param {string} password - Plain text password
 * @returns {string} - Encrypted password
 */
function encryptPassword(password) {
  if (!password) return "";
  try {
    // CryptoJS.AES is available from the CDN script tag
    if (typeof CryptoJS !== 'undefined' && CryptoJS.AES) {
      return CryptoJS.AES.encrypt(password, ENCRYPTION_KEY).toString();
    } else {
      console.warn("CryptoJS not loaded. Add <script> tag for https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.1.1/crypto-js.min.js");
      return password;
    }
  } catch (error) {
    console.error("Encryption error:", error);
    return password;
  }
}
 
/**
 * Decrypt password using CryptoJS
 * @param {string} encryptedPassword - Encrypted password
 * @returns {string} - Decrypted plain text password
 */
function decryptPassword(encryptedPassword) {
  if (!encryptedPassword) return "";
  try {
    if (typeof CryptoJS !== 'undefined' && CryptoJS.AES) {
      const bytes = CryptoJS.AES.decrypt(encryptedPassword, ENCRYPTION_KEY);
      return bytes.toString(CryptoJS.enc.Utf8);
    } else {
      console.warn("CryptoJS not loaded.");
      return encryptedPassword;
    }
  } catch (error) {
    console.error("Decryption error:", error);
    return "";
  }
}
 
// ================================================
// OPTION 2: USING BCRYPTJS (Recommended for Passwords)
// ================================================
// For production, use bcryptjs - it's one-way hashing (more secure)
// Add this CDN to your HTML:
// <script src="https://cdnjs.cloudflare.com/ajax/libs/bcryptjs/2.4.3/bcrypt.min.js"></script>
 
/**
 * Hash password using bcryptjs (RECOMMENDED)
 * @param {string} password - Plain text password
 * @returns {Promise<string>} - Hashed password
 */
async function hashPassword(password) {
  if (!password) return "";
  try {
    if (typeof bcrypt !== 'undefined') {
      const saltRounds = 10;
      return await bcrypt.hash(password, saltRounds);
    } else {
      console.warn("bcryptjs not loaded. Add <script> tag for bcryptjs CDN");
      return password;
    }
  } catch (error) {
    console.error("Hashing error:", error);
    return "";
  }
}
 
/**
 * Compare plain password with hashed password using bcryptjs (RECOMMENDED)
 * @param {string} plainPassword - Plain text password from login form
 * @param {string} hashedPassword - Hashed password from database
 * @returns {Promise<boolean>} - True if passwords match
 */
async function verifyPassword(plainPassword, hashedPassword) {
  try {
    if (typeof bcrypt !== 'undefined') {
      return await bcrypt.compare(plainPassword, hashedPassword);
    } else {
      console.warn("bcryptjs not loaded. Falling back to simple comparison");
      return plainPassword === hashedPassword;
    }
  } catch (error) {
    console.error("Verification error:", error);
    return false;
  }
}
 
/**
 * Hash for comparison without revealing original (useful for OTP, tokens, etc.)
 * @param {string} text - Text to hash
 * @returns {string} - Simple hash (NOT for passwords - use bcryptjs instead)
 */
function simpleHash(text) {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    const char = text.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash).toString(16);
}
 
// ================================================
// HELPER FUNCTIONS
// ================================================
 
/**
 * Generate a random encryption key (for reference)
 * @returns {string} - Random key
 */
function generateRandomKey() {
  return Math.random().toString(36).substring(2, 15) +
         Math.random().toString(36).substring(2, 15);
}
 
/**
 * Check if password has been encrypted (basic check)
 * @param {string} password - Password to check
 * @returns {boolean} - True if looks encrypted
 */
function isEncrypted(password) {
  return password.length > 50 &&
         (password.includes("U2FsdGVkX1") || password.includes("===")); // CryptoJS pattern
}
 
 