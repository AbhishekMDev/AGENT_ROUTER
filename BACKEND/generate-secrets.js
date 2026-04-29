#!/usr/bin/env node

const crypto = require('crypto');

console.log('🔐 Agent Router - Secret Generator\n');

// Generate cryptographically strong secrets
const jwtSecret = crypto.randomBytes(64).toString('hex');
const sessionSecret = crypto.randomBytes(64).toString('hex');

console.log('Generated Secrets:\n');
console.log('JWT_SECRET:');
console.log(jwtSecret);
console.log('\nSESSION_SECRET:');
console.log(sessionSecret);
console.log('\n');

console.log('📝 Add these to your .env file:\n');
console.log(`JWT_SECRET=${jwtSecret}`);
console.log(`SESSION_SECRET=${sessionSecret}`);
console.log('\n');

console.log('⚠️  Security Notes:');
console.log('- Keep these secrets secure and never commit them to version control');
console.log('- Use different secrets for development, staging, and production');
console.log('- Rotate secrets periodically (every 90 days recommended)');
console.log('- Store production secrets in a secure secret management system');
console.log('\n✅ Secrets are 128 characters (64 bytes) - exceeding the 32 character minimum requirement');
