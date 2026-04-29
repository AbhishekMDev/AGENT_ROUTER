/**
 * Jira Connector
 * Issues, Projects, Boards, Sprints, Users
 */
const BaseConnector = require('./base-connector');

class JiraConnector extends BaseConnector {
  constructor(config) {
    super({
      ...config,
      name: 'Jira',
      description: 'Atlassian Jira - issue tracking and project management',
      category: 'project-management',
      icon: 'jira',
      baseUrl: '', // Set to your Jira instance
      authType: 'basic',
      rateLimits: { requestsPerMinute: 300 }
    });
    
    this.instanceUrl = config.instanceUrl; // https://your-domain.atlassian.net
    this.actions = [
      { id: 'issues', name: 'Issues', description: 'Manage issues' },
      { id: 'projects', name: 'Projects', description: 'Manage projects' },
      { id: 'boards', name: 'Boards', description: 'Manage boards' },
      { id: 'sprints', name: 'Sprints', description: 'Manage sprints' },
      { id: 'users', name: 'Users', description: 'Manage users' },
      { id: 'search', name: 'JQL Search', description: 'Search with JQL' },
      { id: 'transitions', name: 'Transitions', description: 'Workflow transitions' },
      { id: 'comments', name: 'Comments', description: 'Manage comments' }
    ];
  }

  async authenticate() {
    this.validateCredentials(['email', 'apiToken']);
    this.credentials.username = this.credentials.email;
    this.credentials.password = this.credentials.apiToken;
    if (!this.instanceUrl) throw new Error('Jira instance URL required');
    const result = await this.testConnection();
    this.status = result ? 'connected' : 'error';
    return result;
  }

  async testConnection() {
    try {
      await this.myself();
      return true;
    } catch (error) {
      return false;
    }
  }

  async performAction(action, params) {
    switch (action) {
      case 'issues': return this.manageIssues(params);
      case 'projects': return this.manageProjects(params);
      case 'boards': return this.manageBoards(params);
      case 'sprints': return this.manageSprints(params);
      case 'users': return this.manageUsers(params);
      case 'search': return this.jqlSearch(params);
      case 'transitions': return this.manageTransitions(params);
      case 'comments': return this.manageComments(params);
      default: throw new Error(`Unknown action: ${action}`);
    }
  }

  async myself() {
    return this.request(`${this.instanceUrl}/rest/api/3/myself`, {
      headers: { ...this.buildAuthHeader(), 'Accept': 'application/json' }
    });
  }

  async manageIssues({ operation, issueId, projectKey, summary, description, issueType, priority, assignee, fields }) {
    switch (operation) {
      case 'create':
        return this.request(`${this.instanceUrl}/rest/api/3/issue`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fields: {
              project: { key: projectKey },
              summary,
              description: this.buildDescription(description),
              issuetype: { name: issueType || 'Task' },
              priority: priority ? { name: priority } : undefined,
              assignee: assignee ? { accountId: assignee } : undefined,
              ...fields
            }
          })
        });
      case 'get':
        return this.request(`${this.instanceUrl}/rest/api/3/issue/${issueId}`, {
          headers: { ...this.buildAuthHeader(), 'Accept': 'application/json' }
        });
      case 'update':
        return this.request(`${this.instanceUrl}/rest/api/3/issue/${issueId}`, {
          method: 'PUT',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ fields })
        });
      case 'delete':
        return this.request(`${this.instanceUrl}/rest/api/3/issue/${issueId}`, {
          method: 'DELETE',
          headers: this.buildAuthHeader()
        });
      case 'transitions':
        return this.request(`${this.instanceUrl}/rest/api/3/issue/${issueId}/transitions`, {
          headers: { ...this.buildAuthHeader(), 'Accept': 'application/json' }
        });
      case 'doTransition':
        return this.request(`${this.instanceUrl}/rest/api/3/issue/${issueId}/transitions`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ transition: { id: fields.transitionId } })
        });
      default:
        throw new Error(`Unknown issue operation: ${operation}`);
    }
  }

  async manageProjects({ operation, projectIdOrKey, name, key, lead, projectType }) {
    switch (operation) {
      case 'list':
        return this.request(`${this.instanceUrl}/rest/api/3/project`, {
          headers: { ...this.buildAuthHeader(), 'Accept': 'application/json' }
        });
      case 'get':
        return this.request(`${this.instanceUrl}/rest/api/3/project/${projectIdOrKey}`, {
          headers: { ...this.buildAuthHeader(), 'Accept': 'application/json' }
        });
      case 'create':
        return this.request(`${this.instanceUrl}/rest/api/3/project`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, key, leadAccountId: lead, projectTypeKey: projectType || 'software' })
        });
      case 'delete':
        return this.request(`${this.instanceUrl}/rest/api/3/project/${projectIdOrKey}`, {
          method: 'DELETE',
          headers: this.buildAuthHeader()
        });
      default:
        throw new Error(`Unknown project operation: ${operation}`);
    }
  }

  async manageBoards({ operation, boardId, projectKey, name, type }) {
    switch (operation) {
      case 'list':
        let url = `${this.instanceUrl}/rest/agile/1.0/board`;
        if (projectKey) url += `?projectKeyOrId=${projectKey}`;
        return this.request(url, {
          headers: { ...this.buildAuthHeader(), 'Accept': 'application/json' }
        });
      case 'get':
        return this.request(`${this.instanceUrl}/rest/agile/1.0/board/${boardId}`, {
          headers: { ...this.buildAuthHeader(), 'Accept': 'application/json' }
        });
      case 'create':
        return this.request(`${this.instanceUrl}/rest/agile/1.0/board`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, type: type || 'scrum', filterId: projectKey }) // filterId simplified
        });
      case 'issues':
        return this.request(`${this.instanceUrl}/rest/agile/1.0/board/${boardId}/issue`, {
          headers: { ...this.buildAuthHeader(), 'Accept': 'application/json' }
        });
      default:
        throw new Error(`Unknown board operation: ${operation}`);
    }
  }

  async manageSprints({ operation, boardId, sprintId, name, goal, startDate, endDate }) {
    switch (operation) {
      case 'list':
        return this.request(`${this.instanceUrl}/rest/agile/1.0/board/${boardId}/sprint`, {
          headers: { ...this.buildAuthHeader(), 'Accept': 'application/json' }
        });
      case 'create':
        return this.request(`${this.instanceUrl}/rest/agile/1.0/sprint`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, originBoardId: boardId, goal, startDate, endDate })
        });
      case 'get':
        return this.request(`${this.instanceUrl}/rest/agile/1.0/sprint/${sprintId}`, {
          headers: { ...this.buildAuthHeader(), 'Accept': 'application/json' }
        });
      case 'update':
        return this.request(`${this.instanceUrl}/rest/agile/1.0/sprint/${sprintId}`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, goal, startDate, endDate })
        });
      case 'issues':
        return this.request(`${this.instanceUrl}/rest/agile/1.0/sprint/${sprintId}/issue`, {
          headers: { ...this.buildAuthHeader(), 'Accept': 'application/json' }
        });
      case 'move':
        return this.request(`${this.instanceUrl}/rest/agile/1.0/sprint/${sprintId}/issue`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ issues: params.issues })
        });
      default:
        throw new Error(`Unknown sprint operation: ${operation}`);
    }
  }

  async manageUsers({ operation, query, accountId }) {
    switch (operation) {
      case 'search':
        return this.request(`${this.instanceUrl}/rest/api/3/user/search?query=${encodeURIComponent(query)}`, {
          headers: { ...this.buildAuthHeader(), 'Accept': 'application/json' }
        });
      case 'get':
        return this.request(`${this.instanceUrl}/rest/api/3/user?accountId=${accountId}`, {
          headers: { ...this.buildAuthHeader(), 'Accept': 'application/json' }
        });
      default:
        throw new Error(`Unknown user operation: ${operation}`);
    }
  }

  async jqlSearch({ jql, startAt = 0, maxResults = 50, fields = ['summary', 'status', 'assignee'] }) {
    const body = { jql, startAt, maxResults, fields };
    return this.request(`${this.instanceUrl}/rest/api/3/search`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  }

  async manageTransitions({ issueId }) {
    return this.request(`${this.instanceUrl}/rest/api/3/issue/${issueId}/transitions`, {
      headers: { ...this.buildAuthHeader(), 'Accept': 'application/json' }
    });
  }

  async manageComments({ operation, issueId, commentId, body, visibility }) {
    switch (operation) {
      case 'list':
        return this.request(`${this.instanceUrl}/rest/api/3/issue/${issueId}/comment`, {
          headers: { ...this.buildAuthHeader(), 'Accept': 'application/json' }
        });
      case 'add':
        return this.request(`${this.instanceUrl}/rest/api/3/issue/${issueId}/comment`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ body: this.buildDescription(body), visibility })
        });
      case 'get':
        return this.request(`${this.instanceUrl}/rest/api/3/issue/${issueId}/comment/${commentId}`, {
          headers: { ...this.buildAuthHeader(), 'Accept': 'application/json' }
        });
      case 'update':
        return this.request(`${this.instanceUrl}/rest/api/3/issue/${issueId}/comment/${commentId}`, {
          method: 'PUT',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ body: this.buildDescription(body), visibility })
        });
      case 'delete':
        return this.request(`${this.instanceUrl}/rest/api/3/issue/${issueId}/comment/${commentId}`, {
          method: 'DELETE',
          headers: this.buildAuthHeader()
        });
      default:
        throw new Error(`Unknown comment operation: ${operation}`);
    }
  }

  buildDescription(text) {
    return {
      type: 'doc',
      version: 1,
      content: [{ type: 'paragraph', content: [{ type: 'text', text }] }]
    };
  }
}

module.exports = JiraConnector;
