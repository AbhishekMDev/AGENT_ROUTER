const BaseConnector = require('./base-connector');
class GoogleDriveConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'Google Drive', description: 'Cloud file storage', category: 'storage', icon: 'gdrive', baseUrl: 'https://www.googleapis.com/drive/v3', uploadUrl: 'https://www.googleapis.com/upload/drive/v3', authType: 'bearer', rateLimits: {requestsPerMinute: 300}});
    this.actions = [{id: 'files', name: 'Files', description: 'File operations'}, {id: 'folders', name: 'Folders', description: 'Folder operations'}];
  }
  async authenticate() { this.validateCredentials(['credentials']); const token = await this.getAccessToken(); this.credentials.token = token; return true; }
  async getAccessToken() { return 'token'; }
  async performAction(action, params) { 
    switch(action) { case 'files': return this.files(params); case 'folders': return this.folders(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async files({operation, fileId, name, mimeType, parents, content}) {
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/files`, {headers: this.buildAuthHeader()});
      case 'get': return this.request(`${this.baseUrl}/files/${fileId}`, {headers: this.buildAuthHeader()});
      case 'create': return this.request(`${this.baseUrl}/files`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({name, mimeType, parents})});
      case 'upload': return this.request(`${this.uploadUrl}/files?uploadType=media`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': mimeType || 'application/octet-stream'}, body: content});
      case 'delete': return this.request(`${this.baseUrl}/files/${fileId}`, {method: 'DELETE', headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async folders({operation, name, parents}) {
    if(operation==='create') {
      return this.request(`${this.baseUrl}/files`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({name, mimeType: 'application/vnd.google-apps.folder', parents})});
    }
    throw new Error(`Unknown: ${operation}`);
  }
}
module.exports = GoogleDriveConnector;
