/**
 * MongoDB Connector
 * Atlas, Documents, Aggregation, Indexes, Search
 */
const BaseConnector = require('./base-connector');

class MongoDBConnector extends BaseConnector {
  constructor(config) {
    super({
      ...config,
      name: 'MongoDB',
      description: 'MongoDB Atlas and MongoDB Data API - document database',
      category: 'database',
      icon: 'mongodb',
      baseUrl: '', // Data API URL
      authType: 'api_key',
      rateLimits: { requestsPerMinute: 600 }
    });
    
    this.dataSource = config.dataSource || 'Cluster0';
    this.database = config.database;
    this.actions = [
      { id: 'find', name: 'Find', description: 'Query documents' },
      { id: 'findOne', name: 'Find One', description: 'Query single document' },
      { id: 'insert', name: 'Insert', description: 'Insert documents' },
      { id: 'update', name: 'Update', description: 'Update documents' },
      { id: 'delete', name: 'Delete', description: 'Delete documents' },
      { id: 'aggregate', name: 'Aggregate', description: 'Aggregation pipeline' },
      { id: 'count', name: 'Count', description: 'Count documents' },
      { id: 'search', name: 'Search', description: 'Atlas Search' }
    ];
  }

  buildAuthHeader() {
    return {
      'Content-Type': 'application/json',
      'Access-Control-Request-Headers': '*'
    };
  }

  async authenticate() {
    this.validateCredentials(['apiKey', 'appId']);
    this.baseUrl = `https://data.mongodb-api.com/app/${this.credentials.appId}/endpoint/data/v1`;
    const result = await this.testConnection();
    this.status = result ? 'connected' : 'error';
    return result;
  }

  async testConnection() {
    try {
      await this.count({ collection: 'test', query: {} });
      return true;
    } catch (error) {
      return false;
    }
  }

  async performAction(action, params) {
    switch (action) {
      case 'find': return this.find(params);
      case 'findOne': return this.findOne(params);
      case 'insert': return this.insert(params);
      case 'update': return this.update(params);
      case 'delete': return this.delete(params);
      case 'aggregate': return this.aggregate(params);
      case 'count': return this.count(params);
      case 'search': return this.search(params);
      default: throw new Error(`Unknown action: ${action}`);
    }
  }

  buildRequestBody(action, params) {
    return {
      dataSource: this.dataSource,
      database: params.database || this.database,
      collection: params.collection,
      ...params
    };
  }

  async find({ collection, database, filter, projection, sort, limit, skip }) {
    const body = this.buildRequestBody('find', { collection, database, filter, projection, sort, limit, skip });
    return this.request(`${this.baseUrl}/action/find`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader() },
      body: JSON.stringify(body)
    });
  }

  async findOne({ collection, database, filter, projection }) {
    const body = this.buildRequestBody('findOne', { collection, database, filter, projection });
    return this.request(`${this.baseUrl}/action/findOne`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader() },
      body: JSON.stringify(body)
    });
  }

  async insert({ collection, database, document, documents }) {
    const action = documents ? 'insertMany' : 'insertOne';
    const body = this.buildRequestBody(action, { 
      collection, 
      database, 
      document,
      documents 
    });
    return this.request(`${this.baseUrl}/action/${action}`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader() },
      body: JSON.stringify(body)
    });
  }

  async update({ collection, database, filter, update, upsert, many }) {
    const action = many ? 'updateMany' : 'updateOne';
    const body = this.buildRequestBody(action, { collection, database, filter, update, upsert });
    return this.request(`${this.baseUrl}/action/${action}`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader() },
      body: JSON.stringify(body)
    });
  }

  async delete({ collection, database, filter, many }) {
    const action = many ? 'deleteMany' : 'deleteOne';
    const body = this.buildRequestBody(action, { collection, database, filter });
    return this.request(`${this.baseUrl}/action/${action}`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader() },
      body: JSON.stringify(body)
    });
  }

  async aggregate({ collection, database, pipeline }) {
    const body = this.buildRequestBody('aggregate', { collection, database, pipeline });
    return this.request(`${this.baseUrl}/action/aggregate`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader() },
      body: JSON.stringify(body)
    });
  }

  async count({ collection, database, query }) {
    const body = this.buildRequestBody('count', { collection, database, query });
    return this.request(`${this.baseUrl}/action/count`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader() },
      body: JSON.stringify(body)
    });
  }

  async search({ collection, database, search, index, highlight }) {
    const body = this.buildRequestBody('search', { 
      collection, 
      database, 
      index,
      search,
      highlight 
    });
    return this.request(`${this.baseUrl}/action/search`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader() },
      body: JSON.stringify(body)
    });
  }
}

module.exports = MongoDBConnector;
