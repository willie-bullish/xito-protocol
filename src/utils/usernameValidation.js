/**
 * Frontend username validation and sanitization utilities
 * Provides client-side validation to prevent invalid usernames from being sent to the server
 */

// Username validation rules (should match backend rules)
const USERNAME_RULES = {
  minLength: 3,
  maxLength: 10,
  allowedChars: /^[a-zA-Z0-9_-]+$/, // Only letters, numbers, underscores, and hyphens
  reservedWords: [
    'admin', 'administrator', 'root', 'system', 'api', 'www', 'mail', 'ftp',
    'support', 'help', 'info', 'contact', 'about', 'privacy', 'terms',
    'xito', 'protocol', 'official', 'staff', 'moderator', 'mod',
    'null', 'undefined', 'true', 'false', 'test', 'demo', 'example'
  ],
  sqlKeywords: [
    'select', 'insert', 'update', 'delete', 'drop', 'create', 'alter',
    'union', 'where', 'from', 'table', 'database', 'schema', 'index',
    'and', 'or', 'not', 'like', 'in', 'exists', 'between', 'is', 'null'
  ]
};

/**
 * Sanitize username input on the frontend (only for display purposes)
 * @param {string} username - Raw username input
 * @returns {string} - Sanitized username
 */
export const sanitizeUsername = (username) => {
  if (typeof username !== 'string') {
    return '';
  }
  
  return username
    .trim()
    .toLowerCase()
    .slice(0, USERNAME_RULES.maxLength);
};

/**
 * Validate username format and content on the frontend
 * @param {string} username - Username to validate
 * @param {boolean} isAdmin - Whether the user is an admin (can bypass reserved words)
 * @returns {Object} - Validation result with success boolean and error message
 */
export const validateUsername = (username, isAdmin = false) => {
  // Check if username exists
  if (!username || username.length === 0) {
    return {
      success: false,
      error: 'Username is required',
      code: 'MISSING_USERNAME'
    };
  }

  // Check minimum length
  if (username.length < USERNAME_RULES.minLength) {
    return {
      success: false,
      error: `Username must be at least ${USERNAME_RULES.minLength} characters long`,
      code: 'TOO_SHORT'
    };
  }

  // Check maximum length
  if (username.length > USERNAME_RULES.maxLength) {
    return {
      success: false,
      error: `Username must be no more than ${USERNAME_RULES.maxLength} characters long`,
      code: 'TOO_LONG'
    };
  }

  // Check allowed characters
  if (!USERNAME_RULES.allowedChars.test(username)) {
    return {
      success: false,
      error: 'Username can only contain letters, numbers, underscores, and hyphens',
      code: 'INVALID_CHARACTERS'
    };
  }

  // Check for reserved words (admins can bypass)
  const lowerUsername = username.toLowerCase();
  if (!isAdmin && USERNAME_RULES.reservedWords.includes(lowerUsername)) {
    return {
      success: false,
      error: 'This XITO PROTOCOL ID has been claimed by another user',
      code: 'RESERVED_USERNAME'
    };
  }

  // Check for SQL keywords (exact word match only) - admins can bypass
  if (!isAdmin && USERNAME_RULES.sqlKeywords.some(keyword => {
    const keywordLower = keyword.toLowerCase();
    // Use word boundaries to match exact words, not substrings
    const regex = new RegExp(`\\b${keywordLower}\\b`, 'i');
    return regex.test(lowerUsername);
  })) {
    return {
      success: false,
      error: 'This XITO PROTOCOL ID has been claimed by another user',
      code: 'RESTRICTED_KEYWORDS'
    };
  }

  // Check for consecutive special characters (admins can bypass)
  if (!isAdmin && /[_-]{2,}/.test(username)) {
    return {
      success: false,
      error: 'Username cannot contain consecutive underscores or hyphens',
      code: 'CONSECUTIVE_SPECIAL_CHARS'
    };
  }

  // Check if username starts or ends with special characters (admins can bypass)
  if (!isAdmin && (username.startsWith('_') || username.startsWith('-') || 
      username.endsWith('_') || username.endsWith('-'))) {
    return {
      success: false,
      error: 'Username cannot start or end with underscores or hyphens',
      code: 'INVALID_SPECIAL_CHAR_POSITION'
    };
  }

  // Check for potential XSS patterns
  const xssPatterns = [
    /<script/i,
    /javascript:/i,
    /on\w+\s*=/i,
    /<iframe/i,
    /<object/i,
    /<embed/i
  ];

  if (xssPatterns.some(pattern => pattern.test(username))) {
    return {
      success: false,
      error: 'Invalid username format',
      code: 'POTENTIAL_XSS'
    };
  }

  return {
    success: true,
    error: null,
    code: 'VALID'
  };
};

/**
 * Real-time username input handler with validation
 * @param {string} value - Input value
 * @param {Function} setValue - State setter function
 * @param {boolean} isAdmin - Whether the user is an admin (can bypass reserved words)
 * @returns {Object} - Validation result
 */
export const handleUsernameInput = (value, setValue, isAdmin = false) => {
  // Always update the input value to show what user typed
  setValue(value);
  
  // Return validation result for the current input
  return validateUsername(value, isAdmin);
};

/**
 * Get username validation error message for display
 * @param {Object} validation - Validation result object
 * @returns {string} - User-friendly error message
 */
export const getUsernameErrorMessage = (validation) => {
  if (validation.success) return null;
  
  const errorMessages = {
    'MISSING_USERNAME': 'Username is required',
    'TOO_SHORT': `Username must be at least ${USERNAME_RULES.minLength} characters long`,
    'TOO_LONG': `Username must be no more than ${USERNAME_RULES.maxLength} characters long`,
    'INVALID_CHARACTERS': 'Username can only contain letters, numbers, underscores, and hyphens',
    'RESERVED_USERNAME': 'This XITO PROTOCOL ID has been claimed by another user',
    'RESTRICTED_KEYWORDS': 'This XITO PROTOCOL ID has been claimed by another user',
    'CONSECUTIVE_SPECIAL_CHARS': 'Username cannot contain consecutive underscores or hyphens',
    'INVALID_SPECIAL_CHAR_POSITION': 'Username cannot start or end with underscores or hyphens',
    'POTENTIAL_XSS': 'Invalid username format',
    'POTENTIAL_SQL_INJECTION': 'Invalid username format'
  };
  
  return errorMessages[validation.code] || validation.error || 'Invalid username';
};

/**
 * Check if username is valid for submission
 * @param {string} username - Username to check
 * @param {boolean} isAdmin - Whether the user is an admin (can bypass reserved words)
 * @returns {boolean} - True if valid for submission
 */
export const isUsernameValidForSubmission = (username, isAdmin = false) => {
  const validation = validateUsername(username, isAdmin);
  return validation.success;
};

export { USERNAME_RULES };
