/**
 * Slack Connector
 * Messages, Channels, Users, Files, Reactions
 */
const BaseConnector = require('./base-connector');

class SlackConnector extends BaseConnector {
  constructor(config) {
    super({
      ...config,
      name: 'Slack',
      description: 'Slack workspace messaging and collaboration',
      category: 'communication',
      icon: 'slack',
      baseUrl: 'https://slack.com/api',
      authType: 'bearer',
      rateLimits: { requestsPerMinute: 200 }
    });
    
    this.actions = [
      { id: 'message', name: 'Send Message', description: 'Send messages' },
      { id: 'channels', name: 'Channels', description: 'Manage channels' },
      { id: 'users', name: 'Users', description: 'Manage users' },
      { id: 'files', name: 'Files', description: 'Share files' },
      { id: 'reactions', name: 'Reactions', description: 'Add reactions' },
      { id: 'threads', name: 'Threads', description: 'Thread replies' }
    ];
  }

  buildAuthHeader() {
    return { 'Authorization': `Bearer ${this.credentials.token}` };
  }

  async authenticate() {
    this.validateCredentials(['token']);
    const result = await this.testConnection();
    this.status = result ? 'connected' : 'error';
    return result;
  }

  async testConnection() {
    try {
      const response = await this.request(`${this.baseUrl}/auth.test`, {
        headers: this.buildAuthHeader()
      });
      return response.ok === true;
    } catch (error) {
      return false;
    }
  }

  async performAction(action, params) {
    switch (action) {
      case 'message': return this.sendMessage(params);
      case 'channels': return this.manageChannels(params);
      case 'users': return this.manageUsers(params);
      case 'files': return this.manageFiles(params);
      case 'reactions': return this.manageReactions(params);
      case 'threads': return this.manageThreads(params);
      default: throw new Error(`Unknown action: ${action}`);
    }
  }

  async sendMessage({ channel, text, blocks, threadTs, unfurlLinks, unfurlMedia, metadata }) {
    const body = new URLSearchParams({ channel, text });
    if (blocks) body.append('blocks', JSON.stringify(blocks));
    if (threadTs) body.append('thread_ts', threadTs);
    if (unfurlLinks !== undefined) body.append('unfurl_links', unfurlLinks);
    if (unfurlMedia !== undefined) body.append('unfurl_media', unfurlMedia);
    if (metadata) body.append('metadata', JSON.stringify(metadata));
    
    return this.request(`${this.baseUrl}/chat.postMessage`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString()
    });
  }

  async manageChannels({ operation, channel, name, isPrivate, validate, cursor, limit = 100 }) {
    switch (operation) {
      case 'list':
        return this.request(`${this.baseUrl}/conversations.list?limit=${limit}${cursor ? `&cursor=${cursor}` : ''}`, {
          headers: this.buildAuthHeader()
        });
      case 'create':
        const body = new URLSearchParams({ name });
        if (isPrivate) body.append('is_private', 'true');
        return this.request(`${this.baseUrl}/conversations.create`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/x-www-form-urlencoded' },
          body: body.toString()
        });
      case 'info':
        return this.request(`${this.baseUrl}/conversations.info?channel=${channel}`, {
          headers: this.buildAuthHeader()
        });
      case 'archive':
        return this.request(`${this.baseUrl}/conversations.archive`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/x-www-form-urlencoded' },
          body: `channel=${channel}`
        });
      case 'invite':
        return this.request(`${this.baseUrl}/conversations.invite`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/x-www-form-urlencoded' },
          body: `channel=${channel}&users=${params.users}`
        });
      case 'history':
        return this.request(`${this.baseUrl}/conversations.history?channel=${channel}&limit=${limit}`, {
          headers: this.buildAuthHeader()
        });
      default:
        throw new Error(`Unknown channel operation: ${operation}`);
    }
  }

  async manageUsers({ operation, user, cursor, limit = 100, email }) {
    switch (operation) {
      case 'list':
        return this.request(`${this.baseUrl}/users.list?limit=${limit}${cursor ? `&cursor=${cursor}` : ''}`, {
          headers: this.buildAuthHeader()
        });
      case 'info':
        return this.request(`${this.baseUrl}/users.info?user=${user}`, {
          headers: this.buildAuthHeader()
        });
      case 'lookupByEmail':
        return this.request(`${this.baseUrl}/users.lookupByEmail?email=${encodeURIComponent(email)}`, {
          headers: this.buildAuthHeader()
        });
      case 'profile':
        return this.request(`${this.baseUrl}/users.profile.get${user ? `?user=${user}` : ''}`, {
          headers: this.buildAuthHeader()
        });
      default:
        throw new Error(`Unknown user operation: ${operation}`);
    }
  }

  async manageFiles({ operation, channels, content, filename, filetype, initialComment, title, file, fileId }) {
    switch (operation) {
      case 'upload':
        const formData = new FormData();
        formData.append('file', file);
        formData.append('channels', channels);
        if (content) formData.append('content', content);
        if (filename) formData.append('filename', filename);
        if (filetype) formData.append('filetype', filetype);
        if (initialComment) formData.append('initial_comment', initialComment);
        if (title) formData.append('title', title);
        return this.request(`${this.baseUrl}/files.upload`, {
          method: 'POST',
          headers: this.buildAuthHeader(),
          body: formData
        });
      case 'info':
        return this.request(`${this.baseUrl}/files.info?file=${fileId}`, {
          headers: this.buildAuthHeader()
        });
      case 'list':
        return this.request(`${this.baseUrl}/files.list`, {
          headers: this.buildAuthHeader()
        });
      case 'delete':
        return this.request(`${this.baseUrl}/files.delete`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/x-www-form-urlencoded' },
          body: `file=${fileId}`
        });
      default:
        throw new Error(`Unknown file operation: ${operation}`);
    }
  }

  async manageReactions({ channel, timestamp, name }) {
    const body = new URLSearchParams({ channel, timestamp, name });
    return this.request(`${this.baseUrl}/reactions.add`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString()
    });
  }

  async manageThreads({ channel, threadTs, text }) {
    return this.sendMessage({ channel, text, threadTs });
  }
}

module.exports = SlackConnector;
