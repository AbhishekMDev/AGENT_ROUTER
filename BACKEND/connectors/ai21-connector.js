/**
 * AI21 Labs Connector
 * Jurassic-2 models, Contextual Answers, Summarize
 */
const BaseConnector = require('./base-connector');

class AI21Connector extends BaseConnector {
  constructor(config) {
    super({
      ...config,
      name: 'AI21 Labs',
      description: 'AI21 Jurassic-2 models and task-specific APIs',
      category: 'ai',
      icon: 'ai21',
      baseUrl: 'https://api.ai21.com/studio/v1',
      authType: 'bearer',
      rateLimits: { requestsPerMinute: 60 }
    });
    
    this.actions = [
      { id: 'complete', name: 'Completion', description: 'Text completion' },
      { id: 'chat', name: 'Chat', description: 'Chat completion' },
      { id: 'answer', name: 'Answer', description: 'Contextual answers' },
      { id: 'summarize', name: 'Summarize', description: 'Summarize text' },
      { id: 'paraphrase', name: 'Paraphrase', description: 'Paraphrase text' },
      { id: 'grammatical', name: 'Improve', description: 'Grammatical error corrections' }
    ];
    
    this.models = [
      'j2-ultra',
      'j2-mid',
      'j2-light',
      'jamba-instruct'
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
      await this.complete({ prompt: 'Hi', maxTokens: 1 });
      return true;
    } catch (error) {
      return false;
    }
  }

  async performAction(action, params) {
    switch (action) {
      case 'complete': return this.complete(params);
      case 'chat': return this.chat(params);
      case 'answer': return this.answer(params);
      case 'summarize': return this.summarize(params);
      case 'paraphrase': return this.paraphrase(params);
      case 'grammatical': return this.grammatical(params);
      default: throw new Error(`Unknown action: ${action}`);
    }
  }

  async complete({ prompt, model = 'j2-mid', temperature = 0.7, maxTokens = 256 }) {
    return this.request(`${this.baseUrl}/${model}/complete`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, temperature, maxTokens })
    });
  }

  async chat({ messages, model = 'jamba-instruct', temperature = 0.7, maxTokens = 1024 }) {
    return this.request(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages, temperature, max_tokens: maxTokens })
    });
  }

  async answer({ context, question }) {
    return this.request(`${this.baseUrl}/answer`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ context, question })
    });
  }

  async summarize({ source, sourceType = 'TEXT' }) {
    return this.request(`${this.baseUrl}/summarize`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ source, sourceType })
    });
  }

  async paraphrase({ text, style = 'general', startIndex = 0, endIndex }) {
    const body = { text, style, startIndex };
    if (endIndex) body.endIndex = endIndex;
    return this.request(`${this.baseUrl}/paraphrase`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  }

  async grammatical({ text }) {
    return this.request(`${this.baseUrl}/gec`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    });
  }
}

module.exports = AI21Connector;
