/**
 * Cohere Connector
 * Command, Generate, Embed, Classify, Summarize
 */
const BaseConnector = require('./base-connector');

class CohereConnector extends BaseConnector {
  constructor(config) {
    super({
      ...config,
      name: 'Cohere',
      description: 'Cohere AI - text generation, embeddings, classification, and summarization',
      category: 'ai',
      icon: 'cohere',
      baseUrl: 'https://api.cohere.com/v1',
      authType: 'bearer',
      rateLimits: { requestsPerMinute: 100 }
    });
    
    this.actions = [
      { id: 'chat', name: 'Chat', description: 'Conversational AI with Command models' },
      { id: 'generate', name: 'Generate', description: 'Text generation' },
      { id: 'embed', name: 'Embeddings', description: 'Generate embeddings' },
      { id: 'classify', name: 'Classify', description: 'Text classification' },
      { id: 'summarize', name: 'Summarize', description: 'Summarize text' },
      { id: 'rerank', name: 'Rerank', description: 'Rerank documents' }
    ];
    
    this.models = [
      'command-r-plus',
      'command-r',
      'command',
      'command-nightly',
      'command-light',
      'command-light-nightly'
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
      case 'generate': return this.generate(params);
      case 'embed': return this.embed(params);
      case 'classify': return this.classify(params);
      case 'summarize': return this.summarize(params);
      case 'rerank': return this.rerank(params);
      default: throw new Error(`Unknown action: ${action}`);
    }
  }

  async chat({ message, history, model = 'command-r', temperature = 0.7, maxTokens, tools, documents }) {
    const body = {
      message,
      model,
      temperature
    };
    if (history) body.chat_history = history;
    if (maxTokens) body.max_tokens = maxTokens;
    if (tools) body.tools = tools;
    if (documents) body.documents = documents;
    
    return this.request(`${this.baseUrl}/chat`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  }

  async generate({ prompt, model = 'command', temperature = 0.7, maxTokens, numGenerations = 1 }) {
    return this.request(`${this.baseUrl}/generate`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, model, temperature, max_tokens: maxTokens, num_generations: numGenerations })
    });
  }

  async embed({ texts, model = 'embed-english-v3.0', inputType = 'search_document' }) {
    return this.request(`${this.baseUrl}/embed`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ texts, model, input_type: inputType })
    });
  }

  async classify({ inputs, examples, model = 'embed-english-v3.0' }) {
    return this.request(`${this.baseUrl}/classify`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ inputs, examples, model })
    });
  }

  async summarize({ text, length = 'short', format = 'paragraph', model = 'command' }) {
    return this.request(`${this.baseUrl}/summarize`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, length, format, model })
    });
  }

  async rerank({ query, documents, model = 'rerank-english-v3.0', topN }) {
    const body = { query, documents, model };
    if (topN) body.top_n = topN;
    return this.request(`${this.baseUrl}/rerank`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  }

  async listModels() {
    return this.request(`${this.baseUrl}/models`, {
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' }
    });
  }
}

module.exports = CohereConnector;
