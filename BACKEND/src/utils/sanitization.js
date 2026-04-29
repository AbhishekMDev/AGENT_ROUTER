const xss = require('xss');

/**
 * Input Sanitization Utility
 * Protects against XSS and injection attacks
 */

const sanitization = {
  /**
   * Sanitize a string input
   * @param {string} input - The input to sanitize
   * @returns {string} - Sanitized string
   */
  sanitizeString(input) {
    if (typeof input !== 'string') return input;
    return xss(input.trim());
  },

  /**
   * Sanitize all string fields in an object
   * @param {Object} obj - The object to sanitize
   * @param {Array<string>} fields - Specific fields to sanitize (optional)
   * @returns {Object} - Sanitized object
   */
  sanitizeObject(obj, fields = null) {
    if (!obj || typeof obj !== 'object') return obj;

    const sanitized = { ...obj };

    if (fields) {
      // Sanitize only specified fields
      fields.forEach(field => {
        if (sanitized[field] && typeof sanitized[field] === 'string') {
          sanitized[field] = this.sanitizeString(sanitized[field]);
        }
      });
    } else {
      // Sanitize all string fields
      Object.keys(sanitized).forEach(key => {
        if (typeof sanitized[key] === 'string') {
          sanitized[key] = this.sanitizeString(sanitized[key]);
        }
      });
    }

    return sanitized;
  },

  /**
   * Sanitize HTML content (allows safe HTML)
   * @param {string} html - HTML content to sanitize
   * @returns {string} - Safe HTML
   */
  sanitizeHTML(html) {
    if (typeof html !== 'string') return html;
    return xss(html, {
      whiteList: {
        a: ['href', 'title', 'target'],
        b: [],
        i: [],
        em: [],
        strong: [],
        p: [],
        br: [],
        ul: [],
        ol: [],
        li: [],
        h1: [],
        h2: [],
        h3: [],
        h4: [],
        h5: [],
        h6: [],
        code: [],
        pre: [],
        blockquote: [],
        img: ['src', 'alt', 'title'],
        table: [],
        thead: [],
        tbody: [],
        tr: [],
        th: [],
        td: []
      }
    });
  },

  /**
   * Validate and sanitize email
   * @param {string} email - Email to validate
   * @returns {string} - Sanitized email
   */
  sanitizeEmail(email) {
    if (typeof email !== 'string') return email;
    return email.toLowerCase().trim();
  },

  /**
   * Sanitize array of strings
   * @param {Array} arr - Array to sanitize
   * @returns {Array} - Sanitized array
   */
  sanitizeArray(arr) {
    if (!Array.isArray(arr)) return arr;
    return arr.map(item => 
      typeof item === 'string' ? this.sanitizeString(item) : item
    );
  },

  /**
   * Deep sanitize nested objects
   * @param {Object} obj - Object to deep sanitize
   * @returns {Object} - Deep sanitized object
   */
  deepSanitize(obj) {
    if (!obj || typeof obj !== 'object') return obj;

    const sanitized = {};

    Object.keys(obj).forEach(key => {
      const value = obj[key];

      if (typeof value === 'string') {
        sanitized[key] = this.sanitizeString(value);
      } else if (Array.isArray(value)) {
        sanitized[key] = value.map(item => 
          typeof item === 'object' ? this.deepSanitize(item) : 
          typeof item === 'string' ? this.sanitizeString(item) : item
        );
      } else if (typeof value === 'object' && value !== null) {
        sanitized[key] = this.deepSanitize(value);
      } else {
        sanitized[key] = value;
      }
    });

    return sanitized;
  }
};

module.exports = sanitization;
