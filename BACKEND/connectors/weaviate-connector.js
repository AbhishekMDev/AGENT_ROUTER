const BaseConnector = require('./base-connector');
class WeaviateConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'Weaviate', description: 'AI-native vector database', category: 'database', icon: 'weaviate', baseUrl: '', authType: 'bearer', rateLimits: {requestsPerMinute: 100}});
    this.actions = [{id: 'query', name: 'Query', description: 'Search objects'}, {id: 'create', name: 'Create', description: 'Create object'}, {id: 'schema', name: 'Schema', description: 'Manage schema'}];
  }
  async authenticate() { this.validateCredentials(['apiKey']); this.credentials.token = this.credentials.apiKey; return true; }
  async performAction(action, params) { 
    switch(action) { case 'query': return this.query(params); case 'create': return this.create(params); case 'schema': return this.schema(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async query({className, fields, nearText, limit=10}) {
    const gql = {query: `{Get {${className}(${nearText?`nearText:{concepts:["${nearText}"]}`:''} limit:${limit}) {${fields.join(' ')}}}}`};
    return this.request(`${this.baseUrl}/v1/graphql`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify(gql)});
  }
  async create({className, properties}) {
    return this.request(`${this.baseUrl}/v1/objects`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({class: className, properties})});
  }
  async schema({operation}) {
    if(operation==='get') return this.request(`${this.baseUrl}/v1/schema`, {headers: this.buildAuthHeader()});
    throw new Error(`Unknown: ${operation}`);
  }
}
module.exports = WeaviateConnector;
