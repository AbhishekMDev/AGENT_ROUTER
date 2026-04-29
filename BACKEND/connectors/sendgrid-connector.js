const BaseConnector = require('./base-connector');
class SendGridConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'SendGrid', description: 'Email delivery service', category: 'communication', icon: 'sendgrid', baseUrl: 'https://api.sendgrid.com/v3', authType: 'bearer', rateLimits: {requestsPerMinute: 600}});
    this.actions = [{id: 'send', name: 'Send Email', description: 'Send emails'}, {id: 'templates', name: 'Templates', description: 'Manage templates'}];
  }
  async authenticate() { this.validateCredentials(['apiKey']); this.credentials.token = this.credentials.apiKey; const r = await this.testConnection(); this.status = r?'connected':'error'; return r; }
  async testConnection() { try { await this.request(`${this.baseUrl}/user/profile`, {headers: this.buildAuthHeader()}); return true; } catch { return false; } }
  async performAction(action, params) { 
    switch(action) { case 'send': return this.send(params); case 'templates': return this.templates(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async send({to, from, subject, text, html, templateId, dynamicTemplateData}) {
    const body = {personalizations: [{to: Array.isArray(to)?to.map(e=>({email:e})):[{email:to}]}], from: {email: from}, subject};
    if(text) body.content = [{type: 'text/plain', value: text}]; if(html) body.content = [{type: 'text/html', value: html}];
    if(templateId) { body.template_id = templateId; if(dynamicTemplateData) body.personalizations[0].dynamic_template_data = dynamicTemplateData; }
    return this.request(`${this.baseUrl}/mail/send`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify(body)});
  }
  async templates({operation, templateId}) {
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/templates`, {headers: this.buildAuthHeader()});
      case 'get': return this.request(`${this.baseUrl}/templates/${templateId}`, {headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
}
module.exports = SendGridConnector;
