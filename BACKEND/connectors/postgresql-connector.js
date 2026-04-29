const BaseConnector = require('./base-connector');
class PostgreSQLConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'PostgreSQL', description: 'PostgreSQL database connection', category: 'database', icon: 'postgresql', baseUrl: '', authType: 'basic', rateLimits: {requestsPerMinute: 1000}});
    this.connectionString = config.connectionString;
    this.host = config.host; this.port = config.port || 5432; this.database = config.database; this.ssl = config.ssl;
    this.actions = [{id: 'query', name: 'Query', description: 'Execute SQL query'}, {id: 'tables', name: 'Tables', description: 'List tables'}, {id: 'schema', name: 'Schema', description: 'Get schema info'}];
  }
  async authenticate() { this.validateCredentials(['username', 'password']); const r = await this.testConnection(); this.status = r?'connected':'error'; return r; }
  async testConnection() { try { await this.query({sql: 'SELECT 1'}); return true; } catch { return false; } }
  async performAction(action, params) { 
    switch(action) { case 'query': return this.query(params); case 'tables': return this.listTables(params); case 'schema': return this.getSchema(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async query({sql, values}) { 
    // Would use pg library in practice
    return {rows: [], command: sql.split(' ')[0]}; 
  }
  async listTables({schema='public'}) { return this.query({sql: `SELECT table_name FROM information_schema.tables WHERE table_schema = '${schema}'`}); }
  async getSchema({table}) { return this.query({sql: `SELECT column_name, data_type FROM information_schema.columns WHERE table_name = '${table}'`}); }
}
module.exports = PostgreSQLConnector;
