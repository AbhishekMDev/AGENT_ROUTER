/**
 * Neon Connector
 * Serverless PostgreSQL with branching, scaling, and connection pooling
 */
const BaseConnector = require('./base-connector');

class NeonConnector extends BaseConnector {
  constructor(config) {
    super({
      ...config,
      name: 'Neon',
      description: 'Serverless PostgreSQL - fully managed with branching and autoscaling',
      category: 'database',
      icon: 'neon',
      baseUrl: 'https://console.neon.tech/api/v2',
      authType: 'bearer',
      rateLimits: { requestsPerMinute: 120 }
    });
    
    this.actions = [
      { id: 'query', name: 'Query', description: 'Execute SQL query' },
      { id: 'projects', name: 'Projects', description: 'Manage projects' },
      { id: 'branches', name: 'Branches', description: 'Manage branches' },
      { id: 'endpoints', name: 'Endpoints', description: 'Manage endpoints' },
      { id: 'databases', name: 'Databases', description: 'Manage databases' },
      { id: 'roles', name: 'Roles', description: 'Manage roles' },
      { id: 'operations', name: 'Operations', description: 'View operations' }
    ];
  }

  async authenticate() {
    this.validateCredentials(['apiKey']);
    this.credentials.token = this.credentials.apiKey;
    const result = await this.testConnection();
    this.status = result ? 'connected' : 'error';
    return result;
  }

  async testConnection() {
    try {
      await this.listProjects();
      return true;
    } catch (error) {
      return false;
    }
  }

  async performAction(action, params) {
    switch (action) {
      case 'query': return this.query(params);
      case 'projects': return this.manageProjects(params);
      case 'branches': return this.manageBranches(params);
      case 'endpoints': return this.manageEndpoints(params);
      case 'databases': return this.manageDatabases(params);
      case 'roles': return this.manageRoles(params);
      case 'operations': return this.listOperations(params);
      default: throw new Error(`Unknown action: ${action}`);
    }
  }

  async query({ connectionString, sql }) {
    // Direct PostgreSQL connection - would use pg library in practice
    return this.request(`${this.baseUrl}/query`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ connection_string: connectionString, query: sql })
    });
  }

  async manageProjects({ operation, projectId, name, region }) {
    switch (operation) {
      case 'list':
        return this.listProjects();
      case 'create':
        return this.request(`${this.baseUrl}/projects`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ project: { name, region_id: region } })
        });
      case 'get':
        return this.request(`${this.baseUrl}/projects/${projectId}`, {
          headers: this.buildAuthHeader()
        });
      case 'delete':
        return this.request(`${this.baseUrl}/projects/${projectId}`, {
          method: 'DELETE',
          headers: this.buildAuthHeader()
        });
      case 'update':
        return this.request(`${this.baseUrl}/projects/${projectId}`, {
          method: 'PATCH',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ project: { name } })
        });
      default:
        throw new Error(`Unknown project operation: ${operation}`);
    }
  }

  async listProjects() {
    return this.request(`${this.baseUrl}/projects`, {
      headers: this.buildAuthHeader()
    });
  }

  async manageBranches({ operation, projectId, branchId, name, parentId }) {
    const base = `${this.baseUrl}/projects/${projectId}/branches`;
    
    switch (operation) {
      case 'list':
        return this.request(base, { headers: this.buildAuthHeader() });
      case 'create':
        return this.request(base, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ branch: { name, parent_id: parentId } })
        });
      case 'get':
        return this.request(`${base}/${branchId}`, { headers: this.buildAuthHeader() });
      case 'delete':
        return this.request(`${base}/${branchId}`, {
          method: 'DELETE',
          headers: this.buildAuthHeader()
        });
      default:
        throw new Error(`Unknown branch operation: ${operation}`);
    }
  }

  async manageEndpoints({ operation, projectId, endpointId, branchId, type }) {
    const base = `${this.baseUrl}/projects/${projectId}/endpoints`;
    
    switch (operation) {
      case 'list':
        return this.request(base, { headers: this.buildAuthHeader() });
      case 'create':
        return this.request(base, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint: { branch_id: branchId, type } })
        });
      case 'get':
        return this.request(`${base}/${endpointId}`, { headers: this.buildAuthHeader() });
      case 'delete':
        return this.request(`${base}/${endpointId}`, {
          method: 'DELETE',
          headers: this.buildAuthHeader()
        });
      default:
        throw new Error(`Unknown endpoint operation: ${operation}`);
    }
  }

  async manageDatabases({ operation, projectId, branchId, databaseName, ownerName }) {
    const base = `${this.baseUrl}/projects/${projectId}/branches/${branchId}/databases`;
    
    switch (operation) {
      case 'list':
        return this.request(base, { headers: this.buildAuthHeader() });
      case 'create':
        return this.request(base, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ database: { name: databaseName, owner_name: ownerName } })
        });
      case 'get':
        return this.request(`${base}/${databaseName}`, { headers: this.buildAuthHeader() });
      case 'delete':
        return this.request(`${base}/${databaseName}`, {
          method: 'DELETE',
          headers: this.buildAuthHeader()
        });
      default:
        throw new Error(`Unknown database operation: ${operation}`);
    }
  }

  async manageRoles({ operation, projectId, branchId, roleName }) {
    const base = `${this.baseUrl}/projects/${projectId}/branches/${branchId}/roles`;
    
    switch (operation) {
      case 'list':
        return this.request(base, { headers: this.buildAuthHeader() });
      case 'create':
        return this.request(base, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ role: { name: roleName } })
        });
      case 'get':
        return this.request(`${base}/${roleName}`, { headers: this.buildAuthHeader() });
      case 'delete':
        return this.request(`${base}/${roleName}`, {
          method: 'DELETE',
          headers: this.buildAuthHeader()
        });
      case 'password':
        return this.request(`${base}/${roleName}/reveal_password`, {
          headers: this.buildAuthHeader()
        });
      default:
        throw new Error(`Unknown role operation: ${operation}`);
    }
  }

  async listOperations({ projectId }) {
    return this.request(`${this.baseUrl}/projects/${projectId}/operations`, {
      headers: this.buildAuthHeader()
    });
  }
}

module.exports = NeonConnector;
