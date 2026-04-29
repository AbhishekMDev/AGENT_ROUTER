const BaseConnector = require('./base-connector');
class GrokConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'Grok', description: 'xAI Grok models', category: 'ai', icon: 'grok', baseUrl: 'https://api.x.ai/v1', authType: 'bearer', rateLimits: {requestsPerMinute: 60}});
    this.actions = [{id: 'chat', name: 'Chat', description: 'Chat with Grok'}];
    this.models = ['grok-beta', 'grok-vision-beta'];
  }
  async authenticate() { this.validateCredentials(['apiKey']); this.credentials.token = this.credentials.apiKey; const r = await this.testConnection(); this.status = r?'connected':'error'; return r; }
  async testConnection() { try { await this.request(`${this.baseUrl}/models`, {headers: this.buildAuthHeader()}); return true; } catch { return false; } }
  async performAction(action, params) { if(action==='chat') return this.chat(params); throw new Error(`Unknown: ${action}`); }
  async chat({messages, model='grok-beta', temperature=0.7, maxTokens}) {
    const body = {model, messages, temperature}; if(maxTokens) body.max_tokens = maxTokens;
    return this.request(`${this.baseUrl}/chat/completions`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify(body)});
  }
}
module.exports = GrokConnector;
