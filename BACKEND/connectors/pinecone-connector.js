const BaseConnector = require('./base-connector');
class PineconeConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'Pinecone', description: 'Vector database for AI', category: 'database', icon: 'pinecone', baseUrl: '', authType: 'bearer', rateLimits: {requestsPerMinute: 100}});
    this.environment = config.environment; this.projectId = config.projectId;
    this.actions = [{id: 'query', name: 'Query', description: 'Vector search'}, {id: 'upsert', name: 'Upsert', description: 'Add vectors'}, {id: 'delete', name: 'Delete', description: 'Delete vectors'}];
  }
  buildBaseUrl(indexName) { return `https://${indexName}-${this.projectId}.svc.${this.environment}.pinecone.io`; }
  async authenticate() { this.validateCredentials(['apiKey']); this.credentials.token = this.credentials.apiKey; return true; }
  async performAction(action, params) { 
    switch(action) { case 'query': return this.query(params); case 'upsert': return this.upsert(params); case 'delete': return this.delete(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async query({indexName, vector, topK=10, filter, namespace}) {
    const body = {vector, topK}; if(filter) body.filter = filter; if(namespace) body.namespace = namespace;
    return this.request(`${this.buildBaseUrl(indexName)}/query`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify(body)});
  }
  async upsert({indexName, vectors, namespace}) {
    const body = {vectors}; if(namespace) body.namespace = namespace;
    return this.request(`${this.buildBaseUrl(indexName)}/vectors/upsert`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify(body)});
  }
  async delete({indexName, ids, deleteAll, namespace}) {
    const body = {}; if(ids) body.ids = ids; if(deleteAll) body.deleteAll = true; if(namespace) body.namespace = namespace;
    return this.request(`${this.buildBaseUrl(indexName)}/vectors/delete`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify(body)});
  }
}
module.exports = PineconeConnector;
