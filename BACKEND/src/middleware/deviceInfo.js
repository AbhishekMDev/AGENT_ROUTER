const useragent = require('useragent');
const geoip = require('geoip-lite');

// Parse user agent
const parseUserAgent = (userAgentString) => {
  if (!userAgentString) {
    return {
      device: 'Unknown',
      browser: 'Unknown',
      os: 'Unknown',
      userAgent: 'Unknown'
    };
  }
  const ua = useragent.parse(userAgentString);
  return {
    device: ua.device.toString() || 'Unknown',
    browser: ua.browser.toString() || 'Unknown',
    os: ua.os.toString() || 'Unknown',
    userAgent: userAgentString
  };
};

// Get location from IP
const getLocationFromIP = (ip) => {
  // Skip localhost
  if (ip === '::1' || ip === '127.0.0.1' || ip === 'localhost') {
    return {
      country: 'Local',
      city: 'Localhost',
      latitude: 0,
      longitude: 0
    };
  }
  
  const geo = geoip.lookup(ip);
  if (geo) {
    return {
      country: geo.country,
      city: geo.city || 'Unknown',
      latitude: geo.ll[0],
      longitude: geo.ll[1]
    };
  }
  
  return {
    country: 'Unknown',
    city: 'Unknown',
    latitude: 0,
    longitude: 0
  };
};

// Generate device fingerprint
const generateDeviceFingerprint = (req) => {
  const ua = useragent.parse(req.headers['user-agent'] || '');
  const acceptLanguage = req.headers['accept-language'] || '';
  const acceptEncoding = req.headers['accept-encoding'] || '';
  
  // Simple fingerprint based on user agent and headers
  const fingerprintString = `${ua.toString()}-${acceptLanguage}-${acceptEncoding}`;
  
  // Create a simple hash (in production, use a proper hashing library)
  let hash = 0;
  for (let i = 0; i < fingerprintString.length; i++) {
    const char = fingerprintString.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  
  return Math.abs(hash).toString(36);
};

// Get client IP address
const getClientIP = (req) => {
  return req.headers['x-forwarded-for']?.split(',')[0] || 
         req.headers['x-real-ip'] || 
         req.connection.remoteAddress || 
         req.socket.remoteAddress ||
         req.ip;
};

module.exports = {
  parseUserAgent,
  getLocationFromIP,
  generateDeviceFingerprint,
  getClientIP
};
