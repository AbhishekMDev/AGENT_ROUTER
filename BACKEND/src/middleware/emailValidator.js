const validator = require('validator');
const tempEmailDomains = require('../config/tempEmailDomains');

// Check if email is from a temporary email domain
const isTempEmail = (email) => {
  const domain = email.split('@')[1].toLowerCase();
  return tempEmailDomains.includes(domain);
};

// Validate email and check if it's a temporary email
const validateEmail = (email) => {
  // Basic email validation
  if (!validator.isEmail(email)) {
    return {
      valid: false,
      message: 'Please provide a valid email address'
    };
  }
  
  // Check for temporary email
  if (isTempEmail(email)) {
    return {
      valid: false,
      message: 'Temporary email addresses are not allowed. Please use a permanent email address.'
    };
  }
  
  // Check for disposable email patterns
  const disposablePatterns = [
    /temp/i,
    /disposable/i,
    /throwaway/i,
    /fake/i,
    /trash/i,
    /spam/i,
    /junk/i,
    /test/i,
    /dummy/i,
    /random/i,
    /anon/i,
    /guerrilla/i,
    /mailinator/i,
    /10minutemail/i,
    /yopmail/i,
    /sharklasers/i
  ];
  
  const emailLower = email.toLowerCase();
  for (const pattern of disposablePatterns) {
    if (pattern.test(emailLower)) {
      return {
        valid: false,
        message: 'Disposable email addresses are not allowed. Please use a permanent email address.'
      };
    }
  }
  
  return {
    valid: true
  };
};

module.exports = {
  isTempEmail,
  validateEmail
};
