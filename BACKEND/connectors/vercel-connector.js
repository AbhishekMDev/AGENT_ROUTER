/**
 * Vercel Connector
 * Deployments, Projects, Domains, Teams
 */
const BaseConnector = require('./base-connector');

class VercelConnector extends BaseConnector {
  constructor(config) {
    super({
      ...config,
      name: 'Vercel',
      description: 'Vercel deployment platform - deployments, domains, edge functions',
      category: 'dev-tools',
      icon: 'vercel',
      baseUrl: 'https://api.vercel.com',
      authType: 'bearer',
      rateLimits: { requestsPerMinute: 120 }
    });
    
    this.teamId = config.teamId;
    this.actions = [
      { id: 'deployments', name: 'Deployments', description: 'Manage deployments' },
      { id: 'projects', name: 'Projects', description: 'Manage projects' },
      { id: 'domains', name: 'Domains', description: 'Manage domains' },
      { id: 'teams', name: 'Teams', description: 'Manage teams' },
      { id: 'env', name: 'Environment', description: 'Environment variables' },
      { id: 'aliases', name: 'Aliases', description: 'Deployment aliases' }
    ];
  }

  buildTeamParam() {
    return this.teamId ? `?teamId=${this.teamId}` : '';
  }

  async authenticate() {
    this.validateCredentials(['token']);
    const result = await this.testConnection();
    this.status = result ? 'connected' : 'error';
    return result;
  }

  async testConnection() {
    try {
      await this.request(`${this.baseUrl}/v1/user`, { headers: this.buildAuthHeader() });
      return true;
    } catch (error) {
      return false;
    }
  }

  async performAction(action, params) {
    switch (action) {
      case 'deployments': return this.manageDeployments(params);
      case 'projects': return this.manageProjects(params);
      case 'domains': return this.manageDomains(params);
      case 'teams': return this.manageTeams(params);
      case 'env': return this.manageEnv(params);
      case 'aliases': return this.manageAliases(params);
      default: throw new Error(`Unknown action: ${action}`);
    }
  }

  async manageDeployments({ operation, deploymentId, projectId, limit = 20, since, until }) {
    const teamParam = this.buildTeamParam();
    switch (operation) {
      case 'list':
        let url = `${this.baseUrl}/v6/deployments${teamParam}${teamParam ? '&' : '?'}limit=${limit}`;
        if (projectId) url += `&projectId=${projectId}`;
        if (since) url += `&since=${since}`;
        if (until) url += `&until=${until}`;
        return this.request(url, { headers: this.buildAuthHeader() });
      case 'get':
        return this.request(`${this.baseUrl}/v13/deployments/${deploymentId}${teamParam}`, {
          headers: this.buildAuthHeader()
        });
      case 'delete':
        return this.request(`${this.baseUrl}/v13/deployments/${deploymentId}${teamParam}`, {
          method: 'DELETE',
          headers: this.buildAuthHeader()
        });
      case 'events':
        return this.request(`${this.baseUrl}/v2/deployments/${deploymentId}/events${teamParam}`, {
          headers: this.buildAuthHeader()
        });
      case 'files':
        return this.request(`${this.baseUrl}/v6/deployments/${deploymentId}/files${teamParam}`, {
          headers: this.buildAuthHeader()
        });
      default:
        throw new Error(`Unknown deployment operation: ${operation}`);
    }
  }

  async manageProjects({ operation, projectId, name, framework, gitProvider, repo, buildCommand, outputDirectory, rootDirectory }) {
    const teamParam = this.buildTeamParam();
    switch (operation) {
      case 'list':
        return this.request(`${this.baseUrl}/v9/projects${teamParam}`, { headers: this.buildAuthHeader() });
      case 'get':
        return this.request(`${this.baseUrl}/v9/projects/${projectId}${teamParam}`, { headers: this.buildAuthHeader() });
      case 'create':
        return this.request(`${this.baseUrl}/v9/projects${teamParam}`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, framework, gitRepository: { type: gitProvider, repo }, buildCommand, outputDirectory, rootDirectory })
        });
      case 'delete':
        return this.request(`${this.baseUrl}/v9/projects/${projectId}${teamParam}`, {
          method: 'DELETE',
          headers: this.buildAuthHeader()
        });
      default:
        throw new Error(`Unknown project operation: ${operation}`);
    }
  }

  async manageDomains({ operation, domain, projectId, redirect, redirectStatusCode }) {
    const teamParam = this.buildTeamParam();
    switch (operation) {
      case 'list':
        return this.request(`${this.baseUrl}/v5/domains${teamParam}`, { headers: this.buildAuthHeader() });
      case 'get':
        return this.request(`${this.baseUrl}/v4/domains/${domain}${teamParam}`, { headers: this.buildAuthHeader() });
      case 'add':
        return this.request(`${this.baseUrl}/v4/domains${teamParam}`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: domain, projectId })
        });
      case 'remove':
        return this.request(`${this.baseUrl}/v6/projects/${projectId}/domains/${domain}${teamParam}`, {
          method: 'DELETE',
          headers: this.buildAuthHeader()
        });
      case 'verify':
        return this.request(`${this.baseUrl}/v4/domains/${domain}/verify${teamParam}`, {
          method: 'POST',
          headers: this.buildAuthHeader()
        });
      default:
        throw new Error(`Unknown domain operation: ${operation}`);
    }
  }

  async manageTeams({ operation }) {
    switch (operation) {
      case 'list':
        return this.request(`${this.baseUrl}/v2/teams`, { headers: this.buildAuthHeader() });
      case 'get':
        return this.request(`${this.baseUrl}/v2/teams/${this.teamId || 'current'}`, { headers: this.buildAuthHeader() });
      default:
        throw new Error(`Unknown team operation: ${operation}`);
    }
  }

  async manageEnv({ operation, projectId, key, value, target, gitBranch, type = 'plain' }) {
    const teamParam = this.buildTeamParam();
    switch (operation) {
      case 'list':
        return this.request(`${this.baseUrl}/v9/projects/${projectId}/env${teamParam}`, { headers: this.buildAuthHeader() });
      case 'create':
        return this.request(`${this.baseUrl}/v9/projects/${projectId}/env${teamParam}`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ key, value, target: target || ['development', 'preview', 'production'], gitBranch, type })
        });
      case 'remove':
        return this.request(`${this.baseUrl}/v9/projects/${projectId}/env/${key}${teamParam}`, {
          method: 'DELETE',
          headers: this.buildAuthHeader()
        });
      default:
        throw new Error(`Unknown env operation: ${operation}`);
    }
  }

  async manageAliases({ operation, deploymentId, alias }) {
    const teamParam = this.buildTeamParam();
    switch (operation) {
      case 'list':
        return this.request(`${this.baseUrl}/v2/deployments/${deploymentId}/aliases${teamParam}`, { headers: this.buildAuthHeader() });
      case 'create':
        return this.request(`${this.baseUrl}/v2/deployments/${deploymentId}/aliases${teamParam}`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ alias })
        });
      case 'delete':
        return this.request(`${this.baseUrl}/v2/aliases/${alias}${teamParam}`, {
          method: 'DELETE',
          headers: this.buildAuthHeader()
        });
      default:
        throw new Error(`Unknown alias operation: ${operation}`);
    }
  }
}

module.exports = VercelConnector;
