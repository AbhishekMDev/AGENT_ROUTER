const { validateEmail } = require('../middleware/emailValidator');
const { ValidationError } = require('../utils/errorHandler');

const VALID_ROLES = ['user', 'admin', 'ceo', 'cto', 'cfo', 'coo', 'manager', 'developer', 'hr', 'sales', 'marketing'];

// Common passwords to reject
const COMMON_PASSWORDS = [
  'password', '123456', '12345678', 'qwerty', 'abc123', 'monkey', '1234567',
  'letmein', 'trustno1', 'dragon', 'baseball', 'iloveyou', 'master', 'sunshine',
  'ashley', 'michael', 'shadow', '123123', '654321', 'superman', 'qazwsx',
  'password1', 'password123', 'admin', 'welcome', 'login', 'princess', 'football'
];

const validatePasswordStrength = (password) => {
  const errors = [];

  if (password.length < 12) {
    errors.push('Password must be at least 12 characters long');
  }

  if (!/(?=.*[a-z])/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }

  if (!/(?=.*[A-Z])/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }

  if (!/(?=.*\d)/.test(password)) {
    errors.push('Password must contain at least one number');
  }

  if (!/(?=.*[!@#$%^&*(),.?":{}|<>_\-+=\[\]\\;'/`~])/.test(password)) {
    errors.push('Password must contain at least one special character (!@#$%^&* etc.)');
  }

  const uniqueChars = new Set(password);
  if (uniqueChars.size < 6) {
    errors.push('Password must contain at least 6 different characters');
  }

  if (COMMON_PASSWORDS.includes(password.toLowerCase())) {
    errors.push('Password is too common and easily guessable');
  }

  // Check for sequential characters (123, abc, etc.)
  if (/(012|123|234|345|456|567|678|789|abc|bcd|cde|def|efg|fgh|ghi|hij|ijk|jkl|klm|lmn|mno|nop|opq|pqr|qrs|rst|stu|tuv|uvw|vwx|wxyz)/i.test(password)) {
    errors.push('Password cannot contain sequential characters');
  }

  return errors;
};

const authValidator = {
  validateRegister(req, res, next) {
    const { firstName, lastName, email, password, confirmPassword } = req.body;

    if (!firstName || !lastName || !email || !password || !confirmPassword) {
      throw new ValidationError('Please provide all required fields');
    }

    const emailValidation = validateEmail(email);
    if (!emailValidation.valid) {
      throw new ValidationError(emailValidation.message);
    }

    // Enhanced password validation
    const passwordErrors = validatePasswordStrength(password);
    if (passwordErrors.length > 0) {
      throw new ValidationError(passwordErrors.join(', '));
    }

    if (password !== confirmPassword) {
      throw new ValidationError('Passwords do not match');
    }

    next();
  },

  validateLogin(req, res, next) {
    const { email, password } = req.body;

    if (!email || !password) {
      throw new ValidationError('Please provide email and password');
    }

    const emailValidation = validateEmail(email);
    if (!emailValidation.valid) {
      throw new ValidationError(emailValidation.message);
    }

    next();
  },

  validateOTP(req, res, next) {
    const { email, otp } = req.body;

    if (!email || !otp) {
      throw new ValidationError('Please provide email and OTP');
    }

    next();
  },

  validateResendOTP(req, res, next) {
    const { email } = req.body;

    if (!email) {
      throw new ValidationError('Please provide email');
    }

    next();
  },

  validateUpdateRole(req, res, next) {
    const { userId, role } = req.body;

    if (!userId || !role) {
      throw new ValidationError('Please provide userId and role');
    }

    if (!VALID_ROLES.includes(role)) {
      throw new ValidationError('Invalid role');
    }

    next();
  },

  validateUpdatePermissions(req, res, next) {
    const { userId, permissions } = req.body;

    if (!userId || !permissions || !Array.isArray(permissions)) {
      throw new ValidationError('Please provide userId and permissions array');
    }

    next();
  }
};

module.exports = authValidator;
