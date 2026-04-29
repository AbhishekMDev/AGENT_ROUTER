/**
 * Google Cloud Platform Connector
 * Cloud Storage, Cloud Functions, BigQuery, Pub/Sub, Cloud Run
 */
const BaseConnector = require('./base-connector');

class GCPConnector extends BaseConnector {
  constructor(config) {
    super({
      ...config,
      name: 'Google Cloud Platform',
      description: 'GCP services - Storage, Functions, BigQuery, Pub/Sub',
      category: 'cloud',
      icon: 'gcp',
      baseUrl: '', // Service-specific
      authType: 'bearer',
      rateLimits: { requestsPerMinute: 600 }
    });
    
    this.projectId = config.projectId;
    this.actions = [
      { id: 'storage', name: 'Cloud Storage', description: 'Object storage' },
      { id: 'functions', name: 'Cloud Functions', description: 'Serverless functions' },
      { id: 'bigquery', name: 'BigQuery', description: 'Data warehouse' },
      { id: 'pubsub', name: 'Pub/Sub', description: 'Messaging' },
      { id: 'run', name: 'Cloud Run', description: 'Container platform' },
      { id: 'compute', name: 'Compute Engine', description: 'VM instances' }
    ];
  }

  async authenticate() {
    this.validateCredentials(['credentials']);
    // Load service account credentials
    const creds = typeof this.credentials.credentials === 'string' 
      ? JSON.parse(this.credentials.credentials) 
      : this.credentials.credentials;
    this.projectId = this.projectId || creds.project_id;
    
    // Get access token
    const token = await this.getAccessToken(creds);
    this.credentials.token = token;
    
    const result = await this.testConnection();
    this.status = result ? 'connected' : 'error';
    return result;
  }

  async getAccessToken(creds) {
    const now = Math.floor(Date.now() / 1000);
    const claim = {
      iss: creds.client_email,
      scope: 'https://www.googleapis.com/auth/cloud-platform',
      aud: 'https://oauth2.googleapis.com/token',
      exp: now + 3600,
      iat: now
    };
    
    // JWT signing would happen here - simplified
    const response = await this.request('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${JSON.stringify(claim)}`
    });
    return response.access_token;
  }

  async testConnection() {
    try {
      await this.storage({ operation: 'listBuckets' });
      return true;
    } catch (error) {
      return false;
    }
  }

  async performAction(action, params) {
    switch (action) {
      case 'storage': return this.storage(params);
      case 'functions': return this.functions(params);
      case 'bigquery': return this.bigquery(params);
      case 'pubsub': return this.pubsub(params);
      case 'run': return this.run(params);
      case 'compute': return this.compute(params);
      default: throw new Error(`Unknown action: ${action}`);
    }
  }

  getBaseHeaders() {
    return {
      'Authorization': `Bearer ${this.credentials.token}`,
      'Content-Type': 'application/json'
    };
  }

  async storage({ operation, bucket, object, content, contentType, sourceBucket, destinationBucket, destinationObject, prefix }) {
    const baseUrl = 'https://storage.googleapis.com/storage/v1';
    const uploadUrl = 'https://storage.googleapis.com/upload/storage/v1';
    
    switch (operation) {
      case 'listBuckets':
        return this.request(`${baseUrl}/b?project=${this.projectId}`, { headers: this.getBaseHeaders() });
      case 'getBucket':
        return this.request(`${baseUrl}/b/${bucket}`, { headers: this.getBaseHeaders() });
      case 'createBucket':
        return this.request(`${baseUrl}/b?project=${this.projectId}`, {
          method: 'POST',
          headers: this.getBaseHeaders(),
          body: JSON.stringify({ name: bucket })
        });
      case 'listObjects':
        let url = `${baseUrl}/b/${bucket}/o`;
        if (prefix) url += `?prefix=${encodeURIComponent(prefix)}`;
        return this.request(url, { headers: this.getBaseHeaders() });
      case 'getObject':
        return this.request(`${baseUrl}/b/${bucket}/o/${encodeURIComponent(object)}`, { headers: this.getBaseHeaders() });
      case 'upload':
        return this.request(`${uploadUrl}/b/${bucket}/o?uploadType=media&name=${encodeURIComponent(object)}`, {
          method: 'POST',
          headers: { ...this.getBaseHeaders(), 'Content-Type': contentType || 'application/octet-stream' },
          body: content
        });
      case 'delete':
        return this.request(`${baseUrl}/b/${bucket}/o/${encodeURIComponent(object)}`, {
          method: 'DELETE',
          headers: this.getBaseHeaders()
        });
      default:
        throw new Error(`Unknown storage operation: ${operation}`);
    }
  }

  async functions({ operation, location, functionName, runtime, entryPoint, sourceArchiveUrl, httpsTrigger, eventTrigger }) {
    const baseUrl = `https://cloudfunctions.googleapis.com/v2/projects/${this.projectId}/locations/${location || 'us-central1'}`;
    
    switch (operation) {
      case 'list':
        return this.request(`${baseUrl}/functions`, { headers: this.getBaseHeaders() });
      case 'get':
        return this.request(`${baseUrl}/functions/${functionName}`, { headers: this.getBaseHeaders() });
      case 'create':
        const body = {
          name: `${baseUrl}/functions/${functionName}`,
          buildConfig: { runtime, entryPoint, source: { storageSource: { bucket: 'source-bucket', object: sourceArchiveUrl } } }
        };
        if (httpsTrigger) body.serviceConfig = { ...body.serviceConfig, allTrafficOnLatestRevision: true };
        if (eventTrigger) body.eventTrigger = eventTrigger;
        return this.request(`${baseUrl}/functions`, {
          method: 'POST',
          headers: this.getBaseHeaders(),
          body: JSON.stringify(body)
        });
      case 'delete':
        return this.request(`${baseUrl}/functions/${functionName}`, {
          method: 'DELETE',
          headers: this.getBaseHeaders()
        });
      case 'call':
        return this.request(`${baseUrl}/functions/${functionName}:call`, {
          method: 'POST',
          headers: this.getBaseHeaders(),
          body: JSON.stringify({})
        });
      default:
        throw new Error(`Unknown function operation: ${operation}`);
    }
  }

  async bigquery({ operation, datasetId, tableId, query, jobId, configuration, maxResults = 100 }) {
    const baseUrl = `https://bigquery.googleapis.com/bigquery/v2/projects/${this.projectId}`;
    
    switch (operation) {
      case 'query':
        return this.request(`${baseUrl}/queries`, {
          method: 'POST',
          headers: this.getBaseHeaders(),
          body: JSON.stringify({ query, maxResults, useLegacySql: false })
        });
      case 'jobs':
        return this.request(`${baseUrl}/jobs`, {
          method: 'POST',
          headers: this.getBaseHeaders(),
          body: JSON.stringify({ configuration })
        });
      case 'getJob':
        return this.request(`${baseUrl}/jobs/${jobId}`, { headers: this.getBaseHeaders() });
      case 'listDatasets':
        return this.request(`${baseUrl}/datasets`, { headers: this.getBaseHeaders() });
      case 'getDataset':
        return this.request(`${baseUrl}/datasets/${datasetId}`, { headers: this.getBaseHeaders() });
      case 'listTables':
        return this.request(`${baseUrl}/datasets/${datasetId}/tables`, { headers: this.getBaseHeaders() });
      case 'getTable':
        return this.request(`${baseUrl}/datasets/${datasetId}/tables/${tableId}`, { headers: this.getBaseHeaders() });
      default:
        throw new Error(`Unknown BigQuery operation: ${operation}`);
    }
  }

  async pubsub({ operation, topic, subscription, message, attributes, ackDeadlineSeconds = 10 }) {
    const baseUrl = `https://pubsub.googleapis.com/v1/projects/${this.projectId}`;
    
    switch (operation) {
      case 'listTopics':
        return this.request(`${baseUrl}/topics`, { headers: this.getBaseHeaders() });
      case 'createTopic':
        return this.request(`${baseUrl}/topics/${topic}`, {
          method: 'PUT',
          headers: this.getBaseHeaders()
        });
      case 'deleteTopic':
        return this.request(`${baseUrl}/topics/${topic}`, {
          method: 'DELETE',
          headers: this.getBaseHeaders()
        });
      case 'publish':
        return this.request(`${baseUrl}/topics/${topic}:publish`, {
          method: 'POST',
          headers: this.getBaseHeaders(),
          body: JSON.stringify({ messages: [{ data: Buffer.from(message).toString('base64'), attributes }] })
        });
      case 'listSubscriptions':
        return this.request(`${baseUrl}/subscriptions`, { headers: this.getBaseHeaders() });
      case 'createSubscription':
        return this.request(`${baseUrl}/subscriptions/${subscription}`, {
          method: 'PUT',
          headers: this.getBaseHeaders(),
          body: JSON.stringify({ topic: `${baseUrl}/topics/${topic}`, ackDeadlineSeconds })
        });
      case 'pull':
        return this.request(`${baseUrl}/subscriptions/${subscription}:pull`, {
          method: 'POST',
          headers: this.getBaseHeaders(),
          body: JSON.stringify({ maxMessages: 100 })
        });
      default:
        throw new Error(`Unknown Pub/Sub operation: ${operation}`);
    }
  }

  async run({ operation, location, serviceName, image, port, env }) {
    const baseUrl = `https://run.googleapis.com/v2/projects/${this.projectId}/locations/${location || 'us-central1'}`;
    
    switch (operation) {
      case 'list':
        return this.request(`${baseUrl}/services`, { headers: this.getBaseHeaders() });
      case 'get':
        return this.request(`${baseUrl}/services/${serviceName}`, { headers: this.getBaseHeaders() });
      case 'create':
        return this.request(`${baseUrl}/services`, {
          method: 'POST',
          headers: this.getBaseHeaders(),
          body: JSON.stringify({
            template: {
              containers: [{ image, ports: [{ containerPort: port || 8080 }], env: env || [] }]
            }
          })
        });
      case 'delete':
        return this.request(`${baseUrl}/services/${serviceName}`, {
          method: 'DELETE',
          headers: this.getBaseHeaders()
        });
      default:
        throw new Error(`Unknown Cloud Run operation: ${operation}`);
    }
  }

  async compute({ operation, zone, instanceName, machineType, diskImage, network }) {
    const baseUrl = `https://compute.googleapis.com/compute/v1/projects/${this.projectId}/zones/${zone || 'us-central1-a'}`;
    
    switch (operation) {
      case 'list':
        return this.request(`${baseUrl}/instances`, { headers: this.getBaseHeaders() });
      case 'get':
        return this.request(`${baseUrl}/instances/${instanceName}`, { headers: this.getBaseHeaders() });
      case 'create':
        return this.request(`${baseUrl}/instances`, {
          method: 'POST',
          headers: this.getBaseHeaders(),
          body: JSON.stringify({
            name: instanceName,
            machineType: `zones/${zone}/machineTypes/${machineType || 'n1-standard-1'}`,
            disks: [{ boot: true, initializeParams: { sourceImage: diskImage || 'projects/debian-cloud/global/images/family/debian-11' } }],
            networkInterfaces: [{ network: network || 'global/networks/default' }]
          })
        });
      case 'start':
        return this.request(`${baseUrl}/instances/${instanceName}/start`, {
          method: 'POST',
          headers: this.getBaseHeaders()
        });
      case 'stop':
        return this.request(`${baseUrl}/instances/${instanceName}/stop`, {
          method: 'POST',
          headers: this.getBaseHeaders()
        });
      case 'delete':
        return this.request(`${baseUrl}/instances/${instanceName}`, {
          method: 'DELETE',
          headers: this.getBaseHeaders()
        });
      default:
        throw new Error(`Unknown compute operation: ${operation}`);
    }
  }
}

module.exports = GCPConnector;
