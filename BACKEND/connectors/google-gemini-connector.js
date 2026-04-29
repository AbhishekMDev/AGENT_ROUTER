/**
 * Google Gemini Connector
 * Supports Gemini Pro, Gemini Pro Vision, Gemini Ultra, Gemini 1.5
 */
const BaseConnector = require('./base-connector');

class GoogleGeminiConnector extends BaseConnector {
  constructor(config) {
    super({
      ...config,
      name: 'Google Gemini',
      description: 'Google Gemini AI models with multimodal capabilities',
      category: 'ai',
      icon: 'google',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      authType: 'api_key',
      rateLimits: { requestsPerMinute: 60 }
    });
    
    this.actions = [
      { id: 'generate', name: 'Generate Content', description: 'Generate text responses' },
      { id: 'chat', name: 'Chat', description: 'Multi-turn conversations' },
      { id: 'vision', name: 'Vision', description: 'Analyze images and videos' },
      { id: 'embed', name: 'Embeddings', description: 'Generate embeddings' },
      { id: 'count', name: 'Count Tokens', description: 'Count tokens in content' }
    ];
    
    this.models = [
      'gemini-1.5-pro',
      'gemini-1.5-flash',
      'gemini-1.0-pro',
      'gemini-1.0-pro-vision',
      'gemini-1.0-ultra',
      'embedding-001',
      'aqa'
    ];
  }

  buildAuthHeader() {
    return {}; // Google uses API key in URL
  }

  getAuthUrl(endpoint) {
    return `${this.baseUrl}${endpoint}?key=${this.credentials.apiKey}`;
  }

  async authenticate() {
    this.validateCredentials(['apiKey']);
    const result = await this.testConnection();
    this.status = result ? 'connected' : 'error';
    return result;
  }

  async testConnection() {
    try {
      await this.generate({ prompt: 'Hi', model: 'gemini-1.5-flash' });
      return true;
    } catch (error) {
      return false;
    }
  }

  async performAction(action, params) {
    switch (action) {
      case 'generate':
        return this.generate(params);
      case 'chat':
        return this.chat(params);
      case 'vision':
        return this.vision(params);
      case 'embed':
        return this.embed(params);
      case 'count':
        return this.countTokens(params);
      default:
        throw new Error(`Unknown action: ${action}`);
    }
  }

  async generate({ prompt, model = 'gemini-1.5-pro', temperature = 0.7, maxTokens, safetySettings, generationConfig }) {
    const body = {
      contents: [{ parts: [{ text: prompt }] }]
    };
    
    const config = { temperature, ...generationConfig };
    if (maxTokens) config.maxOutputTokens = maxTokens;
    if (config) body.generationConfig = config;
    if (safetySettings) body.safetySettings = safetySettings;
    
    return this.request(this.getAuthUrl(`/models/${model}:generateContent`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  }

  async chat({ history, message, model = 'gemini-1.5-pro', temperature = 0.7 }) {
    const body = {
      contents: [
        ...history || [],
        { role: 'user', parts: [{ text: message }] }
      ],
      generationConfig: { temperature }
    };
    
    return this.request(this.getAuthUrl(`/models/${model}:generateContent`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  }

  async vision({ imageBase64, imageUrl, mimeType, prompt, model = 'gemini-1.5-pro' }) {
    const parts = [];
    
    if (imageBase64 && mimeType) {
      parts.push({ inlineData: { mimeType, data: imageBase64 } });
    } else if (imageUrl) {
      parts.push({ fileData: { mimeType: mimeType || 'image/jpeg', fileUri: imageUrl } });
    }
    
    parts.push({ text: prompt || 'Describe this image' });
    
    const body = {
      contents: [{ parts }]
    };
    
    return this.request(this.getAuthUrl(`/models/${model}:generateContent`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  }

  async embed({ content, model = 'embedding-001', taskType, title }) {
    const body = {
      model: `models/${model}`,
      content: { parts: [{ text: content }] }
    };
    if (taskType) body.taskType = taskType;
    if (title) body.title = title;
    
    return this.request(this.getAuthUrl(`/${body.model}:embedContent`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  }

  async countTokens({ content, model = 'gemini-1.5-pro' }) {
    const body = {
      contents: [{ parts: [{ text: content }] }]
    };
    
    return this.request(this.getAuthUrl(`/models/${model}:countTokens`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  }

  async listModels() {
    return this.request(this.getAuthUrl('/models'), {
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

module.exports = GoogleGeminiConnector;
