const BaseConnector = require('./base-connector');
class DropboxConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'Dropbox', description: 'File storage', category: 'storage', icon: 'dropbox', baseUrl: 'https://api.dropboxapi.com/2', authType: 'bearer', rateLimits: {requestsPerMinute: 200}});
    this.actions = [{id: 'files', name: 'Files', description: 'File operations'}, {id: 'folders', name: 'Folders', description: 'Folder operations'}];
  }
  async authenticate() { this.validateCredentials(['token']); const r = await this.testConnection(); this.status = r?'connected':'error'; return r; }
  async testConnection() { try { await this.request(`${this.baseUrl}/users/get_current_account`, {method: 'POST', headers: this.buildAuthHeader()}); return true; } catch { return false; } }
  async performAction(action, params) { 
    switch(action) { case 'files': return this.files(params); case 'folders': return this.folders(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async files({operation, path, contentUrl}) {
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/files/list_folder`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({path})});
      case 'download': return this.request(`${this.baseUrl}/files/download`, {headers: {...this.buildAuthHeader(), 'Dropbox-API-Arg': JSON.stringify({path})}});
      case 'upload': return this.request(`https://content.dropboxapi.com/2/files/upload`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/octet-stream', 'Dropbox-API-Arg': JSON.stringify({path, mode: 'add'})}});
      case 'delete': return this.request(`${this.baseUrl}/files/delete_v2`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({path})});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async folders({operation, path}) {
    if(operation==='create') {
      return this.request(`${this.baseUrl}/files/create_folder_v2`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({path})});
    }
    throw new Error(`Unknown: ${operation}`);
  }
}
module.exports = DropboxConnector;
