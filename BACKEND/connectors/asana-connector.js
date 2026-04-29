const BaseConnector = require('./base-connector');
class AsanaConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'Asana', description: 'Project and task management', category: 'project-management', icon: 'asana', baseUrl: 'https://app.asana.com/api/1.0', authType: 'bearer', rateLimits: {requestsPerMinute: 150}});
    this.actions = [{id: 'tasks', name: 'Tasks', description: 'Manage tasks'}, {id: 'projects', name: 'Projects', description: 'Manage projects'}, {id: 'workspaces', name: 'Workspaces', description: 'Manage workspaces'}];
  }
  async authenticate() { this.validateCredentials(['token']); const r = await this.testConnection(); this.status = r?'connected':'error'; return r; }
  async testConnection() { try { await this.request(`${this.baseUrl}/users/me`, {headers: this.buildAuthHeader()}); return true; } catch { return false; } }
  async performAction(action, params) { 
    switch(action) { case 'tasks': return this.tasks(params); case 'projects': return this.projects(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async tasks({operation, taskId, name, workspace, project, assignee, dueOn, notes}) {
    switch(operation) {
      case 'create': return this.request(`${this.baseUrl}/tasks`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({data: {name, workspace, projects: project?[project]:undefined, assignee, due_on: dueOn, notes}})});
      case 'get': return this.request(`${this.baseUrl}/tasks/${taskId}`, {headers: this.buildAuthHeader()});
      case 'list': return this.request(`${this.baseUrl}/tasks?project=${project}`, {headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async projects({operation, projectId, workspace, name, color}) {
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/projects?workspace=${workspace}`, {headers: this.buildAuthHeader()});
      case 'create': return this.request(`${this.baseUrl}/projects`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({data: {name, workspace, color}})});
      case 'get': return this.request(`${this.baseUrl}/projects/${projectId}`, {headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
}
module.exports = AsanaConnector;
