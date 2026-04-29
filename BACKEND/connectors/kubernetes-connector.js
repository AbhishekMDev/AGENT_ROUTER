const BaseConnector = require('./base-connector');
class KubernetesConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'Kubernetes', description: 'K8s cluster management', category: 'dev-tools', icon: 'kubernetes', baseUrl: '', authType: 'bearer', rateLimits: {requestsPerMinute: 300}});
    this.server = config.server; this.namespace = config.namespace || 'default'; this.baseUrl = `${this.server}/api/v1`;
    this.actions = [{id: 'pods', name: 'Pods', description: 'Manage pods'}, {id: 'services', name: 'Services', description: 'Manage services'}, {id: 'deployments', name: 'Deployments', description: 'Manage deployments'}];
  }
  async authenticate() { this.validateCredentials(['token']); return true; }
  async performAction(action, params) { 
    switch(action) { case 'pods': return this.pods(params); case 'services': return this.services(params); case 'deployments': return this.deployments(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async pods({operation, name, namespace=this.namespace, image, labels}) {
    const ns = encodeURIComponent(namespace);
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/namespaces/${ns}/pods`, {headers: this.buildAuthHeader()});
      case 'get': return this.request(`${this.baseUrl}/namespaces/${ns}/pods/${name}`, {headers: this.buildAuthHeader()});
      case 'create': return this.request(`${this.baseUrl}/namespaces/${ns}/pods`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({apiVersion: 'v1', kind: 'Pod', metadata: {name, labels}, spec: {containers: [{name, image}]}})});
      case 'delete': return this.request(`${this.baseUrl}/namespaces/${ns}/pods/${name}`, {method: 'DELETE', headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async services({operation, namespace=this.namespace}) {
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/namespaces/${encodeURIComponent(namespace)}/services`, {headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async deployments({operation, namespace=this.namespace, name}) {
    const extUrl = `${this.server}/apis/apps/v1/namespaces/${encodeURIComponent(namespace)}/deployments`;
    switch(operation) {
      case 'list': return this.request(extUrl, {headers: this.buildAuthHeader()});
      case 'get': return this.request(`${extUrl}/${name}`, {headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
}
module.exports = KubernetesConnector;
