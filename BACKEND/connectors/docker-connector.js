const BaseConnector = require('./base-connector');
class DockerConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'Docker', description: 'Container management', category: 'dev-tools', icon: 'docker', baseUrl: '', authType: 'bearer', rateLimits: {requestsPerMinute: 200}});
    this.host = config.host || 'localhost'; this.port = config.port || 2375; this.baseUrl = `http://${this.host}:${this.port}/v1.41`;
    this.actions = [{id: 'containers', name: 'Containers', description: 'Manage containers'}, {id: 'images', name: 'Images', description: 'Manage images'}, {id: 'volumes', name: 'Volumes', description: 'Manage volumes'}];
  }
  async authenticate() { return true; }
  async performAction(action, params) { 
    switch(action) { case 'containers': return this.containers(params); case 'images': return this.images(params); case 'volumes': return this.volumes(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async containers({operation, containerId, image, name, cmd, ports, env}) {
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/containers/json`, {headers: this.buildAuthHeader()});
      case 'create': return this.request(`${this.baseUrl}/containers/create?name=${name}`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({Image: image, Cmd: cmd, HostConfig: {PortBindings: ports}, Env: env})});
      case 'start': return this.request(`${this.baseUrl}/containers/${containerId}/start`, {method: 'POST', headers: this.buildAuthHeader()});
      case 'stop': return this.request(`${this.baseUrl}/containers/${containerId}/stop`, {method: 'POST', headers: this.buildAuthHeader()});
      case 'remove': return this.request(`${this.baseUrl}/containers/${containerId}`, {method: 'DELETE', headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async images({operation, imageName}) {
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/images/json`, {headers: this.buildAuthHeader()});
      case 'pull': return this.request(`${this.baseUrl}/images/create?fromImage=${encodeURIComponent(imageName)}`, {method: 'POST', headers: this.buildAuthHeader()});
      case 'remove': return this.request(`${this.baseUrl}/images/${imageName}`, {method: 'DELETE', headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async volumes({operation, name}) {
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/volumes`, {headers: this.buildAuthHeader()});
      case 'create': return this.request(`${this.baseUrl}/volumes/create`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({Name: name})});
      case 'remove': return this.request(`${this.baseUrl}/volumes/${name}`, {method: 'DELETE', headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
}
module.exports = DockerConnector;
