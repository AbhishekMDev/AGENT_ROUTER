const BaseConnector = require('./base-connector');
class DiscordConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'Discord', description: 'Discord messaging and guild management', category: 'communication', icon: 'discord', baseUrl: 'https://discord.com/api/v10', authType: 'bearer', rateLimits: {requestsPerMinute: 120}});
    this.actions = [{id: 'message', name: 'Send Message', description: 'Send messages'}, {id: 'channels', name: 'Channels', description: 'Manage channels'}, {id: 'guilds', name: 'Guilds', description: 'Manage guilds'}];
  }
  async authenticate() { this.validateCredentials(['token']); const r = await this.testConnection(); this.status = r?'connected':'error'; return r; }
  async testConnection() { try { await this.request(`${this.baseUrl}/users/@me`, {headers: this.buildAuthHeader()}); return true; } catch { return false; } }
  async performAction(action, params) { 
    switch(action) { case 'message': return this.sendMessage(params); case 'channels': return this.channels(params); case 'guilds': return this.guilds(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async sendMessage({channelId, content, embeds, username, avatar_url}) {
    const headers = this.buildAuthHeader();
    if (this.credentials.webhookUrl) {
      return this.request(this.credentials.webhookUrl, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({content, username, avatar_url, embeds})});
    }
    return this.request(`${this.baseUrl}/channels/${channelId}/messages`, {method: 'POST', headers: {...headers, 'Content-Type': 'application/json'}, body: JSON.stringify({content, embeds})});
  }
  async channels({operation, channelId, guildId, name, type}) {
    switch(operation) {
      case 'get': return this.request(`${this.baseUrl}/channels/${channelId}`, {headers: this.buildAuthHeader()});
      case 'create': return this.request(`${this.baseUrl}/guilds/${guildId}/channels`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({name, type})});
      case 'list': return this.request(`${this.baseUrl}/guilds/${guildId}/channels`, {headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async guilds({operation}) {
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/users/@me/guilds`, {headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
}
module.exports = DiscordConnector;
