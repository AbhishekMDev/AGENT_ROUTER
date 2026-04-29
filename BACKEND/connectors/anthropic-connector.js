/**
 * Anthropic Connector
 * Supports Claude 3.5 Sonnet, Claude 3 Opus, Claude 3 Sonnet, Claude 3 Haiku
 */
const BaseConnector = require('./base-connector');

class AnthropicConnector extends BaseConnector {
  constructor(config) {
    super({
      ...config,
      name: 'Anthropic Claude',
      description: 'Claude AI models by Anthropic - advanced reasoning, coding, and analysis',
      category: 'ai',
      icon: 'anthropic',
      baseUrl: 'https://api.anthropic.com/v1',
      authType: 'api_key',
      rateLimits: { requestsPerMinute: 50 }
    });
    
    this.actions = [
      { id: 'chat', name: 'Chat Completion', description: 'Send messages to Claude' },
      { id: 'stream', name: 'Stream Response', description: 'Stream Claude responses in real-time' },
      { id: 'tools', name: 'Tool Use', description: 'Use tools with Claude' },
      { id: 'vision', name: 'Vision Analysis', description: 'Analyze images with Claude' },
      { id: 'batch', name: 'Batch Processing', description: 'Process multiple requests' }
    ];
    
    this.models = [
      'claude-3-5-sonnet-20241022',
      'claude-3-5-sonnet-20240620',
      'claude-3-opus-20240229',
      'claude-3-sonnet-20240229',
      'claude-3-haiku-20240307'
    ];
  }

  buildAuthHeader() {
    return { 'x-api-key': this.credentials.apiKey, 'anthropic-version': '2023-06-01' };
  }

  async authenticate() {
    this.validateCredentials(['apiKey']);
    const result = await this.testConnection();
    this.status = result ? 'connected' : 'error';
    return result;
  }

  async testConnection() {
    try {
      await this.chat({ messages: [{ role: 'user', content: 'Hi' }], model: 'claude-3-haiku-20240307', maxTokens: 1 });
      return true;
    } catch (error) {
      return false;
    }
  }

  async performAction(action, params) {
    switch (action) {
      case 'chat':
        return this.chat(params);
      case 'stream':
        return this.stream(params);
      case 'tools':
        return this.toolUse(params);
      case 'vision':
        return this.vision(params);
      default:
        throw new Error(`Unknown action: ${action}`);
    }
  }

  async chat({ messages, model = 'claude-3-5-sonnet-20241022', maxTokens = 4096, temperature = 0.7, system, tools, metadata }) {
    const body = {
      model,
      messages,
      max_tokens: maxTokens,
      temperature
    };
    if (system) body.system = system;
    if (tools) body.tools = tools;
    if (metadata) body.metadata = metadata;
    
    return this.request(`${this.baseUrl}/messages`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  }

  async stream({ messages, model = 'claude-3-5-sonnet-20241022', maxTokens = 4096, temperature = 0.7, system }) {
    const body = {
      model,
      messages,
      max_tokens: maxTokens,
      temperature,
      stream: true
    };
    if (system) body.system = system;
    
    const fetch = globalThis.fetch;
    const response = await fetch(`${this.baseUrl}/messages`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    
    return response.body; // Return stream for processing
  }

  async toolUse({ messages, tools, model = 'claude-3-5-sonnet-20241022', maxTokens = 4096 }) {
    return this.chat({ messages, model, maxTokens, tools });
  }

  async vision({ imageUrl, imageBase64, mediaType, prompt, model = 'claude-3-5-sonnet-20241022' }) {
    const content = [];
    
    if (imageUrl) {
      content.push({ type: 'image', source: { type: 'url', url: imageUrl } });
    } else if (imageBase64 && mediaType) {
      content.push({ type: 'image', source: { type: 'base64', media_type: mediaType, data: imageBase64 } });
    }
    
    content.push({ type: 'text', text: prompt || 'What is in this image?' });
    
    return this.chat({
      messages: [{ role: 'user', content }],
      model,
      maxTokens: 4096
    });
  }

  async countTokens({ messages, model = 'claude-3-5-sonnet-20241022' }) {
    return this.request(`${this.baseUrl}/messages/count_tokens`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages })
    });
  }
}

module.exports = AnthropicConnector;
