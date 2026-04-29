/**
 * OpenAI Connector
 * Supports GPT-4, GPT-4o, GPT-3.5, DALL-E, Whisper, Embeddings
 */
const BaseConnector = require('./base-connector');

class OpenAIConnector extends BaseConnector {
  constructor(config) {
    super({
      ...config,
      name: 'OpenAI',
      description: 'ChatGPT and OpenAI API integration for GPT models, DALL-E, Whisper, and embeddings',
      category: 'ai',
      icon: 'openai',
      baseUrl: 'https://api.openai.com/v1',
      authType: 'bearer',
      rateLimits: { requestsPerMinute: 100 }
    });
    
    this.actions = [
      { id: 'chat', name: 'Chat Completion', description: 'Send a chat message to GPT models' },
      { id: 'completion', name: 'Text Completion', description: 'Generate text completions' },
      { id: 'image', name: 'Generate Image', description: 'Create images with DALL-E' },
      { id: 'embeddings', name: 'Create Embeddings', description: 'Generate text embeddings' },
      { id: 'transcribe', name: 'Transcribe Audio', description: 'Transcribe audio with Whisper' },
      { id: 'moderation', name: 'Content Moderation', description: 'Check content for policy violations' },
      { id: 'models', name: 'List Models', description: 'Get available models' },
      { id: 'files', name: 'Manage Files', description: 'Upload and manage files' },
      { id: 'assistants', name: 'Assistants API', description: 'Create and manage AI assistants' },
      { id: 'threads', name: 'Thread Management', description: 'Manage conversation threads' }
    ];
    
    this.models = [
      'gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-4', 'gpt-3.5-turbo',
      'dall-e-3', 'dall-e-2', 'whisper-1', 'text-embedding-3-large', 'text-embedding-3-small'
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
      const response = await this.request(`${this.baseUrl}/models`, {
        headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' }
      });
      return !!response.data;
    } catch (error) {
      return false;
    }
  }

  async performAction(action, params) {
    switch (action) {
      case 'chat':
        return this.chat(params);
      case 'completion':
        return this.completion(params);
      case 'image':
        return this.generateImage(params);
      case 'embeddings':
        return this.createEmbeddings(params);
      case 'transcribe':
        return this.transcribe(params);
      case 'moderation':
        return this.moderate(params);
      case 'models':
        return this.listModels();
      case 'files':
        return this.manageFiles(params);
      case 'assistants':
        return this.manageAssistants(params);
      case 'threads':
        return this.manageThreads(params);
      default:
        throw new Error(`Unknown action: ${action}`);
    }
  }

  async chat({ messages, model = 'gpt-4o', temperature = 0.7, maxTokens, stream = false, tools, responseFormat }) {
    const body = {
      model,
      messages,
      temperature,
      stream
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

  async completion({ prompt, model = 'gpt-3.5-turbo-instruct', temperature = 0.7, maxTokens }) {
    return this.request(`${this.baseUrl}/completions`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, prompt, temperature, max_tokens: maxTokens })
    });
  }

  async generateImage({ prompt, model = 'dall-e-3', size = '1024x1024', quality = 'standard', n = 1, style }) {
    const body = { model, prompt, size, quality, n };
    if (style) body.style = style;
    
    return this.request(`${this.baseUrl}/images/generations`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  }

  async createEmbeddings({ input, model = 'text-embedding-3-small' }) {
    return this.request(`${this.baseUrl}/embeddings`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, input })
    });
  }

  async transcribe({ file, model = 'whisper-1', language, prompt, responseFormat = 'json' }) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('model', model);
    if (language) formData.append('language', language);
    if (prompt) formData.append('prompt', prompt);
    if (responseFormat) formData.append('response_format', responseFormat);
    
    return this.request(`${this.baseUrl}/audio/transcriptions`, {
      method: 'POST',
      headers: this.buildAuthHeader(),
      body: formData
    });
  }

  async moderate({ input, model = 'text-moderation-latest' }) {
    return this.request(`${this.baseUrl}/moderations`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, input })
    });
  }

  async listModels() {
    return this.request(`${this.baseUrl}/models`, {
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' }
    });
  }

  async manageFiles({ operation, fileId, file, purpose = 'assistants' }) {
    switch (operation) {
      case 'list':
        return this.request(`${this.baseUrl}/files`, {
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' }
        });
      case 'upload':
        const formData = new FormData();
        formData.append('file', file);
        formData.append('purpose', purpose);
        return this.request(`${this.baseUrl}/files`, {
          method: 'POST',
          headers: this.buildAuthHeader(),
          body: formData
        });
      case 'delete':
        return this.request(`${this.baseUrl}/files/${fileId}`, {
          method: 'DELETE',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' }
        });
      case 'retrieve':
        return this.request(`${this.baseUrl}/files/${fileId}`, {
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' }
        });
      default:
        throw new Error(`Unknown file operation: ${operation}`);
    }
  }

  async manageAssistants({ operation, assistantId, name, instructions, model = 'gpt-4o', tools = [] }) {
    switch (operation) {
      case 'create':
        return this.request(`${this.baseUrl}/assistants`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, instructions, model, tools })
        });
      case 'list':
        return this.request(`${this.baseUrl}/assistants`, {
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' }
        });
      case 'retrieve':
        return this.request(`${this.baseUrl}/assistants/${assistantId}`, {
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' }
        });
      case 'update':
        return this.request(`${this.baseUrl}/assistants/${assistantId}`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, instructions, model, tools })
        });
      case 'delete':
        return this.request(`${this.baseUrl}/assistants/${assistantId}`, {
          method: 'DELETE',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' }
        });
      default:
        throw new Error(`Unknown assistant operation: ${operation}`);
    }
  }

  async manageThreads({ operation, threadId, messages }) {
    switch (operation) {
      case 'create':
        return this.request(`${this.baseUrl}/threads`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages })
        });
      case 'retrieve':
        return this.request(`${this.baseUrl}/threads/${threadId}`, {
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' }
        });
      case 'delete':
        return this.request(`${this.baseUrl}/threads/${threadId}`, {
          method: 'DELETE',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' }
        });
      default:
        throw new Error(`Unknown thread operation: ${operation}`);
    }
  }
}

module.exports = OpenAIConnector;
