const BaseConnector = require('./base-connector');
class TwilioConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'Twilio', description: 'SMS, voice, and messaging', category: 'communication', icon: 'twilio', baseUrl: 'https://api.twilio.com/2010-04-01', authType: 'basic', rateLimits: {requestsPerMinute: 100}});
    this.accountSid = config.accountSid; this.actions = [{id: 'sms', name: 'SMS', description: 'Send SMS'}, {id: 'calls', name: 'Calls', description: 'Make calls'}, {id: 'verify', name: 'Verify', description: 'Verification service'}];
  }
  async authenticate() { this.validateCredentials(['accountSid', 'authToken']); this.credentials.username = this.accountSid; this.credentials.password = this.credentials.authToken; return true; }
  async performAction(action, params) { 
    switch(action) { case 'sms': return this.sms(params); case 'calls': return this.calls(params); case 'verify': return this.verify(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async sms({to, from, body, mediaUrl}) {
    const params = new URLSearchParams({To: to, From: from, Body: body}); if(mediaUrl) params.append('MediaUrl', mediaUrl);
    return this.request(`${this.baseUrl}/Accounts/${this.accountSid}/Messages.json`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/x-www-form-urlencoded'}, body: params.toString()});
  }
  async calls({to, from, url, method='POST'}) {
    const params = new URLSearchParams({To: to, From: from, Url: url, Method: method});
    return this.request(`${this.baseUrl}/Accounts/${this.accountSid}/Calls.json`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/x-www-form-urlencoded'}, body: params.toString()});
  }
  async verify({serviceSid, to, channel='sms'}) {
    const params = new URLSearchParams({To: to, Channel: channel});
    return this.request(`https://verify.twilio.com/v2/Services/${serviceSid}/Verifications`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/x-www-form-urlencoded'}, body: params.toString()});
  }
}
module.exports = TwilioConnector;
