/**
 * Todoist Connector
 * Tasks, Projects, Labels, Comments, Sync
 */
const BaseConnector = require('./base-connector');

class TodoistConnector extends BaseConnector {
  constructor(config) {
    super({
      ...config,
      name: 'Todoist',
      description: 'Todoist task management - tasks, projects, collaboration',
      category: 'productivity',
      icon: 'todoist',
      baseUrl: 'https://api.todoist.com/rest/v2',
      syncUrl: 'https://api.todoist.com/sync/v9',
      authType: 'bearer',
      rateLimits: { requestsPerMinute: 450 }
    });
    
    this.actions = [
      { id: 'tasks', name: 'Tasks', description: 'Manage tasks' },
      { id: 'projects', name: 'Projects', description: 'Manage projects' },
      { id: 'sections', name: 'Sections', description: 'Manage sections' },
      { id: 'labels', name: 'Labels', description: 'Manage labels' },
      { id: 'comments', name: 'Comments', description: 'Manage comments' },
      { id: 'collaborators', name: 'Collaborators', description: 'Manage collaborators' },
      { id: 'sync', name: 'Sync', description: 'Sync API operations' }
    ];
  }

  async authenticate() {
    this.validateCredentials(['token']);
    this.credentials.token = this.credentials.token;
    const result = await this.testConnection();
    this.status = result ? 'connected' : 'error';
    return result;
  }

  async testConnection() {
    try {
      await this.projects({ operation: 'list' });
      return true;
    } catch (error) {
      return false;
    }
  }

  async performAction(action, params) {
    switch (action) {
      case 'tasks': return this.tasks(params);
      case 'projects': return this.projects(params);
      case 'sections': return this.sections(params);
      case 'labels': return this.labels(params);
      case 'comments': return this.comments(params);
      case 'collaborators': return this.collaborators(params);
      case 'sync': return this.sync(params);
      default: throw new Error(`Unknown action: ${action}`);
    }
  }

  async tasks({ operation, taskId, content, description, projectId, sectionId, parentId, order, labels, priority, dueString, dueDate, dueDatetime, assigneeId, duration, durationUnit }) {
    switch (operation) {
      case 'list':
        let url = `${this.baseUrl}/tasks`;
        const params = [];
        if (projectId) params.push(`project_id=${projectId}`);
        if (sectionId) params.push(`section_id=${sectionId}`);
        if (label) params.push(`label=${encodeURIComponent(label)}`);
        if (filter) params.push(`filter=${encodeURIComponent(filter)}`);
        if (params.length) url += '?' + params.join('&');
        return this.request(url, { headers: this.buildAuthHeader() });
      case 'create':
        return this.request(`${this.baseUrl}/tasks`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json', 'X-Request-Id': crypto.randomUUID() },
          body: JSON.stringify({
            content, description, project_id: projectId, section_id: sectionId, parent_id: parentId,
            order, labels, priority, due_string: dueString, due_date: dueDate, due_datetime: dueDatetime,
            assignee_id: assigneeId, duration, duration_unit: durationUnit
          })
        });
      case 'get':
        return this.request(`${this.baseUrl}/tasks/${taskId}`, { headers: this.buildAuthHeader() });
      case 'update':
        return this.request(`${this.baseUrl}/tasks/${taskId}`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json', 'X-Request-Id': crypto.randomUUID() },
          body: JSON.stringify({
            content, description, labels, priority, due_string: dueString, due_date: dueDate,
            due_datetime: dueDatetime, assignee_id: assigneeId
          })
        });
      case 'close':
        return this.request(`${this.baseUrl}/tasks/${taskId}/close`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'X-Request-Id': crypto.randomUUID() }
        });
      case 'reopen':
        return this.request(`${this.baseUrl}/tasks/${taskId}/reopen`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'X-Request-Id': crypto.randomUUID() }
        });
      case 'delete':
        return this.request(`${this.baseUrl}/tasks/${taskId}`, {
          method: 'DELETE',
          headers: { ...this.buildAuthHeader(), 'X-Request-Id': crypto.randomUUID() }
        });
      default:
        throw new Error(`Unknown task operation: ${operation}`);
    }
  }

  async projects({ operation, projectId, name, parentId, color, isFavorite, viewStyle }) {
    switch (operation) {
      case 'list':
        return this.request(`${this.baseUrl}/projects`, { headers: this.buildAuthHeader() });
      case 'create':
        return this.request(`${this.baseUrl}/projects`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json', 'X-Request-Id': crypto.randomUUID() },
          body: JSON.stringify({ name, parent_id: parentId, color, is_favorite: isFavorite, view_style: viewStyle })
        });
      case 'get':
        return this.request(`${this.baseUrl}/projects/${projectId}`, { headers: this.buildAuthHeader() });
      case 'update':
        return this.request(`${this.baseUrl}/projects/${projectId}`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json', 'X-Request-Id': crypto.randomUUID() },
          body: JSON.stringify({ name, color, is_favorite: isFavorite, view_style: viewStyle })
        });
      case 'delete':
        return this.request(`${this.baseUrl}/projects/${projectId}`, {
          method: 'DELETE',
          headers: { ...this.buildAuthHeader(), 'X-Request-Id': crypto.randomUUID() }
        });
      default:
        throw new Error(`Unknown project operation: ${operation}`);
    }
  }

  async sections({ operation, sectionId, name, projectId, order }) {
    switch (operation) {
      case 'list':
        const url = projectId ? `${this.baseUrl}/sections?project_id=${projectId}` : `${this.baseUrl}/sections`;
        return this.request(url, { headers: this.buildAuthHeader() });
      case 'create':
        return this.request(`${this.baseUrl}/sections`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json', 'X-Request-Id': crypto.randomUUID() },
          body: JSON.stringify({ project_id: projectId, name, order })
        });
      case 'get':
        return this.request(`${this.baseUrl}/sections/${sectionId}`, { headers: this.buildAuthHeader() });
      case 'update':
        return this.request(`${this.baseUrl}/sections/${sectionId}`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json', 'X-Request-Id': crypto.randomUUID() },
          body: JSON.stringify({ name })
        });
      case 'delete':
        return this.request(`${this.baseUrl}/sections/${sectionId}`, {
          method: 'DELETE',
          headers: { ...this.buildAuthHeader(), 'X-Request-Id': crypto.randomUUID() }
        });
      default:
        throw new Error(`Unknown section operation: ${operation}`);
    }
  }

  async labels({ operation, labelId, name, color, order, isFavorite }) {
    switch (operation) {
      case 'list':
        return this.request(`${this.baseUrl}/labels`, { headers: this.buildAuthHeader() });
      case 'create':
        return this.request(`${this.baseUrl}/labels`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json', 'X-Request-Id': crypto.randomUUID() },
          body: JSON.stringify({ name, color, order, is_favorite: isFavorite })
        });
      case 'get':
        return this.request(`${this.baseUrl}/labels/${labelId}`, { headers: this.buildAuthHeader() });
      case 'update':
        return this.request(`${this.baseUrl}/labels/${labelId}`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json', 'X-Request-Id': crypto.randomUUID() },
          body: JSON.stringify({ name, color, order, is_favorite: isFavorite })
        });
      case 'delete':
        return this.request(`${this.baseUrl}/labels/${labelId}`, {
          method: 'DELETE',
          headers: { ...this.buildAuthHeader(), 'X-Request-Id': crypto.randomUUID() }
        });
      default:
        throw new Error(`Unknown label operation: ${operation}`);
    }
  }

  async comments({ operation, commentId, taskId, projectId, content, attachment }) {
    switch (operation) {
      case 'list':
        const param = taskId ? `task_id=${taskId}` : `project_id=${projectId}`;
        return this.request(`${this.baseUrl}/comments?${param}`, { headers: this.buildAuthHeader() });
      case 'create':
        const body = { content, attachment };
        if (taskId) body.task_id = taskId;
        if (projectId) body.project_id = projectId;
        return this.request(`${this.baseUrl}/comments`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json', 'X-Request-Id': crypto.randomUUID() },
          body: JSON.stringify(body)
        });
      case 'get':
        return this.request(`${this.baseUrl}/comments/${commentId}`, { headers: this.buildAuthHeader() });
      case 'update':
        return this.request(`${this.baseUrl}/comments/${commentId}`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json', 'X-Request-Id': crypto.randomUUID() },
          body: JSON.stringify({ content })
        });
      case 'delete':
        return this.request(`${this.baseUrl}/comments/${commentId}`, {
          method: 'DELETE',
          headers: { ...this.buildAuthHeader(), 'X-Request-Id': crypto.randomUUID() }
        });
      default:
        throw new Error(`Unknown comment operation: ${operation}`);
    }
  }

  async collaborators({ projectId }) {
    return this.request(`${this.baseUrl}/collaborators?project_id=${projectId}`, { headers: this.buildAuthHeader() });
  }

  async sync({ syncToken, resourceTypes, commands }) {
    const body = new URLSearchParams();
    if (syncToken) body.append('sync_token', syncToken);
    if (resourceTypes) body.append('resource_types', JSON.stringify(resourceTypes));
    if (commands) body.append('commands', JSON.stringify(commands));
    
    return this.request(`${this.syncUrl}/sync`, {
      method: 'POST',
      headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString()
    });
  }
}

module.exports = TodoistConnector;
