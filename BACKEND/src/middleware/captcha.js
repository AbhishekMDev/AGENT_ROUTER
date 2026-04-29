const svgCaptcha = require('svg-captcha');

// Store for CAPTCHA challenges (in production, use Redis)
const captchaStore = new Map();

// Generate CAPTCHA
const generateCaptcha = () => {
  const captcha = svgCaptcha.create({
    size: 6,
    noise: 2,
    color: true,
    background: '#f0f0f0'
  });
  
  const captchaId = Date.now().toString() + Math.random().toString(36).substr(2, 9);
  
  // Store CAPTCHA with 5-minute expiration
  captchaStore.set(captchaId, {
    text: captcha.text.toLowerCase(),
    expiresAt: Date.now() + 5 * 60 * 1000
  });
  
  // Clean expired CAPTCHAs
  cleanExpiredCaptchas();
  
  return {
    captchaId,
    svg: captcha.data
  };
};

// Verify CAPTCHA
const verifyCaptcha = (captchaId, userInput) => {
  const storedCaptcha = captchaStore.get(captchaId);
  
  if (!storedCaptcha) {
    return false;
  }
  
  if (Date.now() > storedCaptcha.expiresAt) {
    captchaStore.delete(captchaId);
    return false;
  }
  
  // Remove CAPTCHA after verification (one-time use)
  captchaStore.delete(captchaId);
  
  return storedCaptcha.text === userInput.toLowerCase();
};

// Clean expired CAPTCHAs
const cleanExpiredCaptchas = () => {
  const now = Date.now();
  for (const [id, captcha] of captchaStore.entries()) {
    if (now > captcha.expiresAt) {
      captchaStore.delete(id);
    }
  }
};

// Clean expired CAPTCHAs periodically (every 5 minutes)
setInterval(cleanExpiredCaptchas, 5 * 60 * 1000);

module.exports = {
  generateCaptcha,
  verifyCaptcha
};
