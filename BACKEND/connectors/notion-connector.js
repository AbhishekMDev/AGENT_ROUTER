/**
 * Notion Connector
 * Pages, Databases, Blocks, Users, Search
 */
const BaseConnector = require('./base-connector');

class NotionConnector extends BaseConnector {
  constructor(config) {
    super({
      ...config,
      name: 'Notion',
      description: 'Notion workspace integration - pages, databases, wikis, docs',
      category: 'project-management',
      icon: 'notion',
      baseUrl: 'https://api.notion.com/v1',
      authType: 'bearer',
      rateLimits: { requestsPerMinute: 180 }
    });
    
    this.actions = [
      { id: 'search', name: 'Search', description: 'Search pages and databases' },
      { id: 'pages', name: 'Pages', description: 'Manage pages' },
      { id: 'databases', name: 'Databases', description: 'Manage databases' },
      { id: 'blocks', name: 'Blocks', description: 'Manage content blocks' },
      { id: 'users', name: 'Users', description: 'Manage users' },
      { id: 'query', name: 'Query DB', description: 'Query database' },
      { id: 'comments', name: 'Comments', description: 'Manage comments' }
    ];
  }

  buildAuthHeader() {
    return {
      'Authorization': `Bearer ${this.credentials.token}`,
      'Notion-Version': '2022-06-28',
      'Content-Type': 'application/json'
    };
  }

  async authenticate() {
    this.validateCredentials(['token']);
    const result = await this.testConnection();
    this.status = result ? 'connected' : 'error';
    return result;
  }

  async testConnection() {
    try {
      await this.users({ operation: 'list' });
      return true;
    } catch (error) {
      return false;
    }
  }

  async performAction(action, params) {
    switch (action) {
      case 'search': return this.search(params);
      case 'pages': return this.managePages(params);
      case 'databases': return this.manageDatabases(params);
      case 'blocks': return this.manageBlocks(params);
      case 'users': return this.users(params);
      case 'query': return this.queryDatabase(params);
      case 'comments': return this.manageComments(params);
      default: throw new Error(`Unknown action: ${action}`);
    }
  }

  async search({ query, filter, sort, startCursor, pageSize = 100 }) {
    const body = { query, page_size: pageSize };
    if (filter) body.filter = filter;
    if (sort) body.sort = sort;
    if (startCursor) body.start_cursor = startCursor;
    
    return this.request(`${this.baseUrl}/search`, {
      method: 'POST',
      headers: this.buildAuthHeader(),
      body: JSON.stringify(body)
    });
  }

  async managePages({ operation, pageId, parent, properties, content, archived }) {
    switch (operation) {
      case 'create':
        return this.request(`${this.baseUrl}/pages`, {
          method: 'POST',
          headers: this.buildAuthHeader(),
          body: JSON.stringify({ parent, properties, children: content })
        });
      case 'get':
        return this.request(`${this.baseUrl}/pages/${pageId}`, {
          headers: this.buildAuthHeader()
        });
      case 'update':
        const body = { properties };
        if (archived !== undefined) body.archived = archived;
        return this.request(`${this.baseUrl}/pages/${pageId}`, {
          method: 'PATCH',
          headers: this.buildAuthHeader(),
          body: JSON.stringify(body)
        });
      case 'property':
        return this.request(`${this.baseUrl}/pages/${pageId}/properties/${properties.propertyId}`, {
          headers: this.buildAuthHeader()
        });
      default:
        throw new Error(`Unknown page operation: ${operation}`);
    }
  }

  async manageDatabases({ operation, databaseId, parent, title, properties, isInline }) {
    switch (operation) {
      case 'create':
        return this.request(`${this.baseUrl}/databases`, {
          method: 'POST',
          headers: this.buildAuthHeader(),
          body: JSON.stringify({ parent, title, properties, is_inline: isInline })
        });
      case 'get':
        return this.request(`${this.baseUrl}/databases/${databaseId}`, {
          headers: this.buildAuthHeader()
        });
      case 'update':
        return this.request(`${this.baseUrl}/databases/${databaseId}`, {
          method: 'PATCH',
          headers: this.buildAuthHeader(),
          body: JSON.stringify({ title, properties, description: properties?.description })
        });
      case 'query':
        return this.queryDatabase({ databaseId, ...properties });
      default:
        throw new Error(`Unknown database operation: ${operation}`);
    }
  }

  async queryDatabase({ databaseId, filter, sorts, startCursor, pageSize = 100 }) {
    const body = { page_size: pageSize };
    if (filter) body.filter = filter;
    if (sorts) body.sorts = sorts;
    if (startCursor) body.start_cursor = startCursor;
    
    return this.request(`${this.baseUrl}/databases/${databaseId}/query`, {
      method: 'POST',
      headers: this.buildAuthHeader(),
      body: JSON.stringify(body)
    });
  }

  async manageBlocks({ operation, blockId, children, after }) {
    switch (operation) {
      case 'get':
        return this.request(`${this.baseUrl}/blocks/${blockId}`, {
          headers: this.buildAuthHeader()
        });
      case 'children':
        return this.request(`${this.baseUrl}/blocks/${blockId}/children`, {
          headers: this.buildAuthHeader()
        });
      case 'append':
        return this.request(`${this.baseUrl}/blocks/${blockId}/children`, {
          method: 'PATCH',
          headers: this.buildAuthHeader(),
          body: JSON.stringify({ children, after })
        });
      case 'delete':
        return this.request(`${this.baseUrl}/blocks/${blockId}`, {
          method: 'DELETE',
          headers: this.buildAuthHeader()
        });
      case 'update':
        return this.request(`${this.baseUrl}/blocks/${blockId}`, {
          method: 'PATCH',
          headers: this.buildAuthHeader(),
          body: JSON.stringify(children)
        });
      default:
        throw new Error(`Unknown block operation: ${operation}`);
    }
  }

  async users({ operation, userId }) {
    switch (operation) {
      case 'list':
        return this.request(`${this.baseUrl}/users`, {
          headers: this.buildAuthHeader()
        });
      case 'get':
        return this.request(`${this.baseUrl}/users/${userId}`, {
          headers: this.buildAuthHeader()
        });
      case 'me':
        return this.request(`${this.baseUrl}/users/me`, {
          headers: this.buildAuthHeader()
        });
      default:
        throw new Error(`Unknown user operation: ${operation}`);
    }
  }

  async manageComments({ operation, pageId, discussionId, richText }) {
    switch (operation) {
      case 'list':
        return this.request(`${this.baseUrl}/comments?block_id=${pageId}`, {
          headers: this.buildAuthHeader()
        });
      case 'create':
        return this.request(`${this.baseUrl}/comments`, {
          method: 'POST',
          headers: this.buildAuthHeader(),
          body: JSON.stringify({ parent: { page_id: pageId }, rich_text: richText, discussion_id: discussionId })
        });
      default:
        throw new Error(`Unknown comment operation: ${operation}`);
    }
  }
}

module.exports = NotionConnector;
