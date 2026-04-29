const BaseConnector = require('./base-connector');
class GitLabConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'GitLab', description: 'Git repository and CI/CD', category: 'dev-tools', icon: 'gitlab', baseUrl: 'https://gitlab.com/api/v4', authType: 'bearer', rateLimits: {requestsPerMinute: 600}});
    this.actions = [{id: 'projects', name: 'Projects', description: 'Manage projects'}, {id: 'issues', name: 'Issues', description: 'Manage issues'}, {id: 'pipelines', name: 'Pipelines', description: 'CI/CD pipelines'}];
  }
  async authenticate() { this.validateCredentials(['token']); const r = await this.testConnection(); this.status = r?'connected':'error'; return r; }
  async testConnection() { try { await this.request(`${this.baseUrl}/user`, {headers: this.buildAuthHeader()}); return true; } catch { return false; } }
  async performAction(action, params) { 
    switch(action) { case 'projects': return this.projects(params); case 'issues': return this.issues(params); case 'pipelines': return this.pipelines(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async projects({operation, projectId, name, path, visibility='private', page=1, perPage=20}) {
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/projects?page=${page}&per_page=${perPage}`, {headers: this.buildAuthHeader()});
      case 'get': return this.request(`${this.baseUrl}/projects/${encodeURIComponent(projectId)}`, {headers: this.buildAuthHeader()});
      case 'create': return this.request(`${this.baseUrl}/projects`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({name, path, visibility})});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async issues({operation, projectId, issueIid, title, description, labels, state='opened'}) {
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/projects/${encodeURIComponent(projectId)}/issues?state=${state}`, {headers: this.buildAuthHeader()});
      case 'get': return this.request(`${this.baseUrl}/projects/${encodeURIComponent(projectId)}/issues/${issueIid}`, {headers: this.buildAuthHeader()});
      case 'create': return this.request(`${this.baseUrl}/projects/${encodeURIComponent(projectId)}/issues`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({title, description, labels})});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async pipelines({operation, projectId, pipelineId, ref='main'}) {
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/projects/${encodeURIComponent(projectId)}/pipelines`, {headers: this.buildAuthHeader()});
      case 'get': return this.request(`${this.baseUrl}/projects/${encodeURIComponent(projectId)}/pipelines/${pipelineId}`, {headers: this.buildAuthHeader()});
      case 'create': return this.request(`${this.baseUrl}/projects/${encodeURIComponent(projectId)}/pipeline`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({ref})});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
}
module.exports = GitLabConnector;
