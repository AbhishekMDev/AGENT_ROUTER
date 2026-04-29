const BaseConnector = require('./base-connector');
class LinearConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'Linear', description: 'Issue tracking for software teams', category: 'project-management', icon: 'linear', baseUrl: 'https://api.linear.app/graphql', authType: 'bearer', rateLimits: {requestsPerMinute: 200}});
    this.actions = [{id: 'issues', name: 'Issues', description: 'Manage issues'}, {id: 'teams', name: 'Teams', description: 'Manage teams'}];
  }
  async authenticate() { this.validateCredentials(['apiKey']); this.credentials.token = this.credentials.apiKey; const r = await this.testConnection(); this.status = r?'connected':'error'; return r; }
  async testConnection() { try { await this.graphQL({query: '{ viewer { id name } }'}); return true; } catch { return false; } }
  async graphQL({query, variables}) {
    return this.request(this.baseUrl, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({query, variables})});
  }
  async performAction(action, params) { 
    switch(action) { case 'issues': return this.issues(params); case 'teams': return this.teams(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async issues({operation, title, description, teamId, assigneeId, stateId}) {
    switch(operation) {
      case 'create': return this.graphQL({query: `mutation { issueCreate(input: {title: "${title}" ${description?`description: "${description}"`:''} teamId: "${teamId}" ${assigneeId?`assigneeId: "${assigneeId}"`:''}}) { issue { id identifier title } } }`});
      case 'list': return this.graphQL({query: '{ issues { nodes { id identifier title state { name } } } }'});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async teams({operation}) {
    switch(operation) {
      case 'list': return this.graphQL({query: '{ teams { nodes { id name key } } }'});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
}
module.exports = LinearConnector;
