/**
 * Supabase Connector
 * Database, Auth, Storage, Realtime, Edge Functions
 */
const BaseConnector = require('./base-connector');

class SupabaseConnector extends BaseConnector {
  constructor(config) {
    super({
      ...config,
      name: 'Supabase',
      description: 'Open source Firebase alternative - PostgreSQL database, auth, storage, and realtime',
      category: 'database',
      icon: 'supabase',
      baseUrl: '', // Set dynamically based on project ref
      authType: 'api_key',
      rateLimits: { requestsPerMinute: 1000 }
    });
    
    this.projectRef = config.projectRef;
    this.serviceKey = config.serviceKey;
    this.baseUrl = `https://${this.projectRef}.supabase.co`;
    
    this.actions = [
      { id: 'query', name: 'Query Database', description: 'Execute SQL queries' },
      { id: 'select', name: 'Select', description: 'Query table data' },
      { id: 'insert', name: 'Insert', description: 'Insert data' },
      { id: 'update', name: 'Update', description: 'Update records' },
      { id: 'delete', name: 'Delete', description: 'Delete records' },
      { id: 'rpc', name: 'RPC', description: 'Call stored procedures' },
      { id: 'auth', name: 'Auth', description: 'Authentication operations' },
      { id: 'storage', name: 'Storage', description: 'File storage operations' },
      { id: 'bucket', name: 'Buckets', description: 'Manage storage buckets' }
    ];
  }

  buildAuthHeader() {
    return {
      'apikey': this.credentials.apiKey,
      'Authorization': `Bearer ${this.serviceKey || this.credentials.apiKey}`
    };
  }

  async authenticate() {
    this.validateCredentials(['apiKey']);
    if (!this.projectRef) throw new Error('Project reference required');
    const result = await this.testConnection();
    this.status = result ? 'connected' : 'error';
    return result;
  }

  async testConnection() {
    try {
      await this.select({ table: 'information_schema.tables', columns: 'table_name', limit: 1 });
      return true;
    } catch (error) {
      return false;
    }
  }

  async performAction(action, params) {
    switch (action) {
      case 'query': return this.query(params);
      case 'select': return this.select(params);
      case 'insert': return this.insert(params);
      case 'update': return this.update(params);
      case 'delete': return this.delete(params);
      case 'rpc': return this.rpc(params);
      case 'auth': return this.auth(params);
      case 'storage': return this.storage(params);
      case 'bucket': return this.bucket(params);
      default: throw new Error(`Unknown action: ${action}`);
    }
  }

  async query({ sql }) {
    return this.request(`${this.baseUrl}/rest/v1/`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: sql })
    });
  }

  async select({ table, columns = '*', filters, order, limit, offset, single }) {
    let url = `${this.baseUrl}/rest/v1/${table}?select=${columns}`;
    if (filters) url += '&' + this.buildFilters(filters);
    if (order) url += `&order=${order}`;
    if (limit) url += `&limit=${limit}`;
    if (offset) url += `&offset=${offset}`;
    
    const headers = { ...this.buildAuthHeader() };
    if (single) headers['Accept'] = 'application/vnd.pgrst.object+json';
    
    return this.request(url, { headers });
  }

  async insert({ table, data, returning = 'minimal' }) {
    return this.request(`${this.baseUrl}/rest/v1/${table}`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json', 'Prefer': `return=${returning}` },
      body: JSON.stringify(data)
    });
  }

  async update({ table, data, filters, returning = 'minimal' }) {
    let url = `${this.baseUrl}/rest/v1/${table}`;
    if (filters) url += '?' + this.buildFilters(filters);
    
    return this.request(url, {
      method: 'PATCH',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json', 'Prefer': `return=${returning}` },
      body: JSON.stringify(data)
    });
  }

  async delete({ table, filters, returning = 'minimal' }) {
    let url = `${this.baseUrl}/rest/v1/${table}`;
    if (filters) url += '?' + this.buildFilters(filters);
    
    return this.request(url, {
      method: 'DELETE',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json', 'Prefer': `return=${returning}` }
    });
  }

  async rpc({ functionName, params }) {
    return this.request(`${this.baseUrl}/rest/v1/rpc/${functionName}`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(params || {})
    });
  }

  async auth({ operation, email, password, token, provider, data }) {
    const authUrl = `${this.baseUrl}/auth/v1`;
    
    switch (operation) {
      case 'signup':
        return this.request(`${authUrl}/signup`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, data })
        });
      case 'signin':
        return this.request(`${authUrl}/token?grant_type=password`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
      case 'signout':
        return this.request(`${authUrl}/logout`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
        });
      case 'user':
        return this.request(`${authUrl}/user`, {
          headers: { ...this.buildAuthHeader(), 'Authorization': `Bearer ${token}` }
        });
      case 'reset':
        return this.request(`${authUrl}/recover`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ email })
        });
      default:
        throw new Error(`Unknown auth operation: ${operation}`);
    }
  }

  async storage({ operation, bucket, path, file, fileData }) {
    const storageUrl = `${this.baseUrl}/storage/v1`;
    
    switch (operation) {
      case 'upload':
        return this.request(`${storageUrl}/object/${bucket}/${path}`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/octet-stream' },
          body: file
        });
      case 'download':
        return this.request(`${storageUrl}/object/${bucket}/${path}`, {
          headers: this.buildAuthHeader()
        });
      case 'delete':
        return this.request(`${storageUrl}/object/${bucket}/${path}`, {
          method: 'DELETE',
          headers: this.buildAuthHeader()
        });
      case 'list':
        return this.request(`${storageUrl}/object/list/${bucket}`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ prefix: path || '' })
        });
      case 'publicUrl':
        return { url: `${storageUrl}/object/public/${bucket}/${path}` };
      default:
        throw new Error(`Unknown storage operation: ${operation}`);
    }
  }

  async bucket({ operation, bucket, options }) {
    const storageUrl = `${this.baseUrl}/storage/v1`;
    
    switch (operation) {
      case 'list':
        return this.request(`${storageUrl}/bucket`, {
          headers: this.buildAuthHeader()
        });
      case 'create':
        return this.request(`${storageUrl}/bucket`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: bucket, ...options })
        });
      case 'delete':
        return this.request(`${storageUrl}/bucket/${bucket}`, {
          method: 'DELETE',
          headers: this.buildAuthHeader()
        });
      default:
        throw new Error(`Unknown bucket operation: ${operation}`);
    }
  }

  buildFilters(filters) {
    return Object.entries(filters)
      .map(([key, value]) => `${key}=eq.${encodeURIComponent(value)}`)
      .join('&');
  }
}

module.exports = SupabaseConnector;
