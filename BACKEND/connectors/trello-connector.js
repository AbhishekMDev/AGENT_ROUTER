const BaseConnector = require('./base-connector');
class TrelloConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'Trello', description: 'Kanban boards and cards', category: 'project-management', icon: 'trello', baseUrl: 'https://api.trello.com/1', authType: 'api_key', rateLimits: {requestsPerMinute: 300}});
    this.actions = [{id: 'cards', name: 'Cards', description: 'Manage cards'}, {id: 'boards', name: 'Boards', description: 'Manage boards'}, {id: 'lists', name: 'Lists', description: 'Manage lists'}];
  }
  getAuthParams() { return `key=${this.credentials.apiKey}&token=${this.credentials.token}`; }
  async authenticate() { this.validateCredentials(['apiKey', 'token']); const r = await this.testConnection(); this.status = r?'connected':'error'; return r; }
  async testConnection() { try { await this.request(`${this.baseUrl}/members/me?${this.getAuthParams()}`); return true; } catch { return false; } }
  async performAction(action, params) { 
    switch(action) { case 'cards': return this.cards(params); case 'boards': return this.boards(params); case 'lists': return this.lists(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async cards({operation, cardId, name, desc, idList, due, idLabels}) {
    switch(operation) {
      case 'create': return this.request(`${this.baseUrl}/cards?${this.getAuthParams()}&name=${encodeURIComponent(name)}&idList=${idList}${desc?`&desc=${encodeURIComponent(desc)}`:''}${due?`&due=${due}`:''}`, {method: 'POST'});
      case 'get': return this.request(`${this.baseUrl}/cards/${cardId}?${this.getAuthParams()}`);
      case 'update': return this.request(`${this.baseUrl}/cards/${cardId}?${this.getAuthParams()}`, {method: 'PUT', body: JSON.stringify({name, desc, due})});
      case 'delete': return this.request(`${this.baseUrl}/cards/${cardId}?${this.getAuthParams()}`, {method: 'DELETE'});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async boards({operation, boardId}) {
    switch(operation) {
      case 'get': return this.request(`${this.baseUrl}/boards/${boardId}?${this.getAuthParams()}`);
      case 'lists': return this.request(`${this.baseUrl}/boards/${boardId}/lists?${this.getAuthParams()}`);
      case 'cards': return this.request(`${this.baseUrl}/boards/${boardId}/cards?${this.getAuthParams()}`);
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async lists({operation, boardId, name}) {
    switch(operation) {
      case 'create': return this.request(`${this.baseUrl}/lists?${this.getAuthParams()}&name=${encodeURIComponent(name)}&idBoard=${boardId}`, {method: 'POST'});
      case 'get': return this.request(`${this.baseUrl}/boards/${boardId}/lists?${this.getAuthParams()}`);
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
}
module.exports = TrelloConnector;
