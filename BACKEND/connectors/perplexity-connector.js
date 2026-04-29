const BaseConnector = require('./base-connector');
class PerplexityConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'Perplexity', description: 'Perplexity AI search API', category: 'ai', icon: 'perplexity', baseUrl: 'https://api.perplexity.ai', authType: 'bearer', rateLimits: {requestsPerMinute: 50}});
    this.actions = [{id: 'chat', name: 'Chat', description: 'Search with citations'}];
    this.models = ['llama-3.1-sonar-small-128k-online', 'llama-3.1-sonar-large-128k-online'];
  }
  async authenticate() { this.validateCredentials(['apiKey']); this.credentials.token = this.credentials.apiKey; const r = await this.testConnection(); this.status = r?'connected':'error'; return r; }
  async testConnection() { try { await this.request(`${this.baseUrl}/models`, {headers: this.buildAuthHeader()}); return true; } catch { return false; } }
  async performAction(action, params) { if(action==='chat') return this.chat(params); throw new Error(`Unknown: ${action}`); }
  async chat({messages, model='llama-3.1-sonar-large-128k-online', temperature=0.2, maxTokens}) {
    const body = {model, messages, temperature}; if(maxTokens) body.max_tokens = maxTokens;
    return this.request(`${this.baseUrl}/chat/completions`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify(body)});
  }
}
module.exports = PerplexityConnector;
