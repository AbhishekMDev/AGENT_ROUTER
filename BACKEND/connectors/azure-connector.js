/**
 * Azure Connector
 * Blob Storage, Functions, VMs, Cosmos DB, Service Bus
 */
const BaseConnector = require('./base-connector');

class AzureConnector extends BaseConnector {
  constructor(config) {
    super({
      ...config,
      name: 'Azure',
      description: 'Microsoft Azure cloud services',
      category: 'cloud',
      icon: 'azure',
      baseUrl: '', // Service-specific
      authType: 'bearer',
      rateLimits: { requestsPerMinute: 600 }
    });
    
    this.subscriptionId = config.subscriptionId;
    this.tenantId = config.tenantId;
    this.clientId = config.clientId;
    this.clientSecret = config.clientSecret;
    this.resourceGroup = config.resourceGroup;
    
    this.actions = [
      { id: 'storage', name: 'Blob Storage', description: 'Object storage' },
      { id: 'functions', name: 'Functions', description: 'Serverless functions' },
      { id: 'compute', name: 'Compute', description: 'Virtual machines' },
      { id: 'cosmos', name: 'Cosmos DB', description: 'NoSQL database' },
      { id: 'servicebus', name: 'Service Bus', description: 'Messaging' },
      { id: 'resources', name: 'Resources', description: 'Resource management' }
    ];
  }

  async authenticate() {
    this.validateCredentials(['tenantId', 'clientId', 'clientSecret']);
    const token = await this.getAccessToken();
    this.credentials.token = token;
    const result = await this.testConnection();
    this.status = result ? 'connected' : 'error';
    return result;
  }

  async getAccessToken() {
    const response = await this.request(`https://login.microsoftonline.com/${this.tenantId}/oauth2/v2.0/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `client_id=${this.clientId}&client_secret=${this.clientSecret}&scope=https://management.azure.com/.default&grant_type=client_credentials`
    });
    return response.access_token;
  }

  async testConnection() {
    try {
      await this.request(`https://management.azure.com/subscriptions/${this.subscriptionId}?api-version=2020-01-01`, {
        headers: this.buildAuthHeader()
      });
      return true;
    } catch (error) {
      return false;
    }
  }

  buildAuthHeader() {
    return {
      'Authorization': `Bearer ${this.credentials.token}`,
      'Content-Type': 'application/json'
    };
  }

  async performAction(action, params) {
    switch (action) {
      case 'storage': return this.storage(params);
      case 'functions': return this.functions(params);
      case 'compute': return this.compute(params);
      case 'cosmos': return this.cosmos(params);
      case 'servicebus': return this.servicebus(params);
      case 'resources': return this.resources(params);
      default: throw new Error(`Unknown action: ${action}`);
    }
  }

  async storage({ operation, accountName, container, blob, content, contentType }) {
    const baseUrl = `https://${accountName}.blob.core.windows.net`;
    const apiVersion = '2023-11-03';
    
    switch (operation) {
      case 'listContainers':
        return this.request(`${baseUrl}/?comp=list&api-version=${apiVersion}`, { headers: this.buildAuthHeader() });
      case 'createContainer':
        return this.request(`${baseUrl}/${container}?restype=container&api-version=${apiVersion}`, {
          method: 'PUT',
          headers: this.buildAuthHeader()
        });
      case 'listBlobs':
        return this.request(`${baseUrl}/${container}?restype=container&comp=list&api-version=${apiVersion}`, {
          headers: this.buildAuthHeader()
        });
      case 'upload':
        return this.request(`${baseUrl}/${container}/${blob}?api-version=${apiVersion}`, {
          method: 'PUT',
          headers: { ...this.buildAuthHeader(), 'x-ms-blob-type': 'BlockBlob', 'Content-Type': contentType },
          body: content
        });
      case 'download':
        return this.request(`${baseUrl}/${container}/${blob}?api-version=${apiVersion}`, { headers: this.buildAuthHeader() });
      case 'deleteBlob':
        return this.request(`${baseUrl}/${container}/${blob}?api-version=${apiVersion}`, {
          method: 'DELETE',
          headers: this.buildAuthHeader()
        });
      default:
        throw new Error(`Unknown storage operation: ${operation}`);
    }
  }

  async functions({ operation, functionApp, functionName, resourceGroupName = this.resourceGroup }) {
    const baseUrl = `https://management.azure.com/subscriptions/${this.subscriptionId}/resourceGroups/${resourceGroupName}/providers/Microsoft.Web/sites/${functionApp}`;
    const apiVersion = '2022-03-01';
    
    switch (operation) {
      case 'list':
        return this.request(`${baseUrl}/functions?api-version=${apiVersion}`, { headers: this.buildAuthHeader() });
      case 'get':
        return this.request(`${baseUrl}/functions/${functionName}?api-version=${apiVersion}`, { headers: this.buildAuthHeader() });
      case 'run':
        return this.request(`https://${functionApp}.azurewebsites.net/api/${functionName}`, {
          method: 'POST',
          headers: this.buildAuthHeader()
        });
      default:
        throw new Error(`Unknown function operation: ${operation}`);
    }
  }

  async compute({ operation, vmName, location = 'eastus', vmSize = 'Standard_B1s', resourceGroupName = this.resourceGroup }) {
    const baseUrl = `https://management.azure.com/subscriptions/${this.subscriptionId}/resourceGroups/${resourceGroupName}/providers/Microsoft.Compute/virtualMachines`;
    const apiVersion = '2023-03-01';
    
    switch (operation) {
      case 'list':
        return this.request(`${baseUrl}?api-version=${apiVersion}`, { headers: this.buildAuthHeader() });
      case 'get':
        return this.request(`${baseUrl}/${vmName}?api-version=${apiVersion}`, { headers: this.buildAuthHeader() });
      case 'create':
        return this.request(`${baseUrl}/${vmName}?api-version=${apiVersion}`, {
          method: 'PUT',
          headers: this.buildAuthHeader(),
          body: JSON.stringify({
            location,
            properties: {
              hardwareProfile: { vmSize },
              storageProfile: {
                imageReference: { publisher: 'Canonical', offer: 'UbuntuServer', sku: '18.04-LTS', version: 'latest' },
                osDisk: { createOption: 'fromImage' }
              },
              osProfile: { computerName: vmName, adminUsername: 'azureuser' },
              networkProfile: { networkInterfaces: [] }
            }
          })
        });
      case 'start':
        return this.request(`${baseUrl}/${vmName}/start?api-version=${apiVersion}`, {
          method: 'POST',
          headers: this.buildAuthHeader()
        });
      case 'stop':
        return this.request(`${baseUrl}/${vmName}/deallocate?api-version=${apiVersion}`, {
          method: 'POST',
          headers: this.buildAuthHeader()
        });
      case 'restart':
        return this.request(`${baseUrl}/${vmName}/restart?api-version=${apiVersion}`, {
          method: 'POST',
          headers: this.buildAuthHeader()
        });
      case 'delete':
        return this.request(`${baseUrl}/${vmName}?api-version=${apiVersion}`, {
          method: 'DELETE',
          headers: this.buildAuthHeader()
        });
      default:
        throw new Error(`Unknown compute operation: ${operation}`);
    }
  }

  async cosmos({ operation, accountName, databaseId, containerId, resourceGroupName = this.resourceGroup }) {
    const baseUrl = `https://management.azure.com/subscriptions/${this.subscriptionId}/resourceGroups/${resourceGroupName}/providers/Microsoft.DocumentDB/databaseAccounts/${accountName}`;
    const apiVersion = '2023-04-15';
    const dataUrl = `https://${accountName}.documents.azure.com:443/dbs`;
    
    switch (operation) {
      case 'listDatabases':
        return this.request(`${baseUrl}/sqlDatabases?api-version=${apiVersion}`, { headers: this.buildAuthHeader() });
      case 'createDatabase':
        return this.request(`${baseUrl}/sqlDatabases/${databaseId}?api-version=${apiVersion}`, {
          method: 'PUT',
          headers: this.buildAuthHeader(),
          body: JSON.stringify({ properties: { resource: { id: databaseId } } })
        });
      case 'listContainers':
        return this.request(`${baseUrl}/sqlDatabases/${databaseId}/containers?api-version=${apiVersion}`, { headers: this.buildAuthHeader() });
      case 'createContainer':
        return this.request(`${baseUrl}/sqlDatabases/${databaseId}/containers/${containerId}?api-version=${apiVersion}`, {
          method: 'PUT',
          headers: this.buildAuthHeader(),
          body: JSON.stringify({ properties: { resource: { id: containerId } } })
        });
      case 'query':
        return this.request(`${dataUrl}/${databaseId}/colls/${containerId}/docs`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'x-ms-documentdb-isquery': 'True', 'Content-Type': 'application/query+json' },
          body: JSON.stringify({ query: params.query })
        });
      default:
        throw new Error(`Unknown cosmos operation: ${operation}`);
    }
  }

  async servicebus({ operation, namespaceName, topicName, subscriptionName, queueName, resourceGroupName = this.resourceGroup }) {
    const baseUrl = `https://management.azure.com/subscriptions/${this.subscriptionId}/resourceGroups/${resourceGroupName}/providers/Microsoft.ServiceBus/namespaces/${namespaceName}`;
    const apiVersion = '2022-10-01-preview';
    
    switch (operation) {
      case 'listTopics':
        return this.request(`${baseUrl}/topics?api-version=${apiVersion}`, { headers: this.buildAuthHeader() });
      case 'createTopic':
        return this.request(`${baseUrl}/topics/${topicName}?api-version=${apiVersion}`, {
          method: 'PUT',
          headers: this.buildAuthHeader(),
          body: JSON.stringify({ properties: {} })
        });
      case 'listQueues':
        return this.request(`${baseUrl}/queues?api-version=${apiVersion}`, { headers: this.buildAuthHeader() });
      case 'createQueue':
        return this.request(`${baseUrl}/queues/${queueName}?api-version=${apiVersion}`, {
          method: 'PUT',
          headers: this.buildAuthHeader(),
          body: JSON.stringify({ properties: {} })
        });
      default:
        throw new Error(`Unknown service bus operation: ${operation}`);
    }
  }

  async resources({ operation, resourceGroupName = this.resourceGroup }) {
    const baseUrl = `https://management.azure.com/subscriptions/${this.subscriptionId}`;
    const apiVersion = '2021-04-01';
    
    switch (operation) {
      case 'listResourceGroups':
        return this.request(`${baseUrl}/resourcegroups?api-version=${apiVersion}`, { headers: this.buildAuthHeader() });
      case 'createResourceGroup':
        return this.request(`${baseUrl}/resourcegroups/${resourceGroupName}?api-version=${apiVersion}`, {
          method: 'PUT',
          headers: this.buildAuthHeader(),
          body: JSON.stringify({ location: 'eastus' })
        });
      case 'listResources':
        return this.request(`${baseUrl}/resources?api-version=${apiVersion}`, { headers: this.buildAuthHeader() });
      case 'listByResourceGroup':
        return this.request(`${baseUrl}/resourceGroups/${resourceGroupName}/resources?api-version=${apiVersion}`, {
          headers: this.buildAuthHeader()
        });
      default:
        throw new Error(`Unknown resource operation: ${operation}`);
    }
  }
}

module.exports = AzureConnector;
