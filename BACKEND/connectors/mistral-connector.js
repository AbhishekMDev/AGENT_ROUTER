/**
 * Mistral AI Connector
 * Mistral Large, Medium, Small, Tiny, Embeddings
 */
const BaseConnector = require('./base-connector');

class MistralConnector extends BaseConnector {
  constructor(config) {
    super({
      ...config,
      name: 'Mistral AI',
      description: 'Mistral AI models - efficient and powerful language models',
      category: 'ai',
      icon: 'mistral',
      baseUrl: 'https://api.mistral.ai/v1',
      authType: 'bearer',
      rateLimits: { requestsPerMinute: 60 }
    });
    
    this.actions = [
      { id: 'chat', name: 'Chat', description: 'Chat completions' },
      { id: 'complete', name: 'Complete', description: 'Text completions' },
      { id: 'embed', name: 'Embeddings', description: 'Generate embeddings' },
      { id: 'fim', name: 'Fill in Middle', description: 'Code completion' }
    ];
    
    this.models = [
      'mistral-large-latest',
      'mistral-medium-latest',
      'mistral-small-latest',
      'codestral-latest',
      'mistral-embed'
    ];
  }

  async authenticate() {
    this.validateCredentials(['apiKey']);
    this.credentials.token = this.credentials.apiKey;
    const result = await this.testConnection();
    this.status = result ? 'connected' : 'error';
    return result;
  }

  async testConnection() {
    try {
      await this.listModels();
      return true;
    } catch (error) {
      return false;
    }
  }

  async performAction(action, params) {
    switch (action) {
      case 'chat': return this.chat(params);
      case 'complete': return this.complete(params);
      case 'embed': return this.embed(params);
      case 'fim': return this.fillInMiddle(params);
      default: throw new Error(`Unknown action: ${action}`);
    }
  }

  async chat({ messages, model = 'mistral-large-latest', temperature = 0.7, maxTokens, tools, responseFormat }) {
    const body = {
      model,
      messages,
      temperature
    };
    if (maxTokens) body.max_tokens = maxTokens;
    if (tools) body.tools = tools;
    if (responseFormat) body.response_format = responseFormat;
    
    return this.request(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  }

  async complete({ prompt, model = 'mistral-medium-latest', temperature = 0.7, maxTokens }) {
    return this.request(`${this.baseUrl}/completions`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, prompt, temperature, max_tokens: maxTokens })
    });
  }

  async embed({ input, model = 'mistral-embed' }) {
    return this.request(`${this.baseUrl}/embeddings`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, input })
    });
  }

  async fillInMiddle({ prompt, suffix, model = 'codestral-latest', temperature = 0.7 }) {
    return this.request(`${this.baseUrl}/fim/completions`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, prompt, suffix, temperature })
    });
  }

  async listModels() {
    return this.request(`${this.baseUrl}/models`, {
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' }
    });
  }
}

module.exports = MistralConnector;
