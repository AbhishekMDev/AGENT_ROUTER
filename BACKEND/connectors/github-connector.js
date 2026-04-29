/**
 * GitHub Connector
 * Repos, Issues, PRs, Actions, Commits
 */
const BaseConnector = require('./base-connector');

class GitHubConnector extends BaseConnector {
  constructor(config) {
    super({
      ...config,
      name: 'GitHub',
      description: 'GitHub repository management, issues, pull requests, actions',
      category: 'dev-tools',
      icon: 'github',
      baseUrl: 'https://api.github.com',
      authType: 'bearer',
      rateLimits: { requestsPerMinute: 500 }
    });
    
    this.actions = [
      { id: 'repos', name: 'Repositories', description: 'Manage repositories' },
      { id: 'issues', name: 'Issues', description: 'Manage issues' },
      { id: 'prs', name: 'Pull Requests', description: 'Manage PRs' },
      { id: 'commits', name: 'Commits', description: 'Manage commits' },
      { id: 'actions', name: 'Actions', description: 'GitHub Actions' },
      { id: 'branches', name: 'Branches', description: 'Manage branches' },
      { id: 'releases', name: 'Releases', description: 'Manage releases' },
      { id: 'search', name: 'Search', description: 'Search code/repos' }
    ];
  }

  buildAuthHeader() {
    return {
      'Authorization': `Bearer ${this.credentials.token}`,
      'Accept': 'application/vnd.github.v3+json',
      'X-GitHub-Api-Version': '2022-11-28'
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
      await this.request(`${this.baseUrl}/user`, { headers: this.buildAuthHeader() });
      return true;
    } catch (error) {
      return false;
    }
  }

  async performAction(action, params) {
    switch (action) {
      case 'repos': return this.manageRepos(params);
      case 'issues': return this.manageIssues(params);
      case 'prs': return this.managePRs(params);
      case 'commits': return this.manageCommits(params);
      case 'actions': return this.manageActions(params);
      case 'branches': return this.manageBranches(params);
      case 'releases': return this.manageReleases(params);
      case 'search': return this.search(params);
      default: throw new Error(`Unknown action: ${action}`);
    }
  }

  async manageRepos({ operation, owner, repo, name, description, private: isPrivate, template, page = 1, perPage = 30 }) {
    switch (operation) {
      case 'list':
        return this.request(`${this.baseUrl}/user/repos?page=${page}&per_page=${perPage}`, {
          headers: this.buildAuthHeader()
        });
      case 'get':
        return this.request(`${this.baseUrl}/repos/${owner}/${repo}`, { headers: this.buildAuthHeader() });
      case 'create':
        return this.request(`${this.baseUrl}/user/repos`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, description, private: isPrivate })
        });
      case 'update':
        return this.request(`${this.baseUrl}/repos/${owner}/${repo}`, {
          method: 'PATCH',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, description, private: isPrivate })
        });
      case 'delete':
        return this.request(`${this.baseUrl}/repos/${owner}/${repo}`, {
          method: 'DELETE',
          headers: this.buildAuthHeader()
        });
      case 'fork':
        return this.request(`${this.baseUrl}/repos/${owner}/${repo}/forks`, {
          method: 'POST',
          headers: this.buildAuthHeader()
        });
      default:
        throw new Error(`Unknown repo operation: ${operation}`);
    }
  }

  async manageIssues({ operation, owner, repo, issueNumber, title, body, labels, assignees, milestone, state, page = 1, perPage = 30 }) {
    switch (operation) {
      case 'list':
        return this.request(`${this.baseUrl}/repos/${owner}/${repo}/issues?page=${page}&per_page=${perPage}`, {
          headers: this.buildAuthHeader()
        });
      case 'get':
        return this.request(`${this.baseUrl}/repos/${owner}/${repo}/issues/${issueNumber}`, {
          headers: this.buildAuthHeader()
        });
      case 'create':
        return this.request(`${this.baseUrl}/repos/${owner}/${repo}/issues`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, body, labels, assignees, milestone })
        });
      case 'update':
        return this.request(`${this.baseUrl}/repos/${owner}/${repo}/issues/${issueNumber}`, {
          method: 'PATCH',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, body, labels, assignees, milestone, state })
        });
      default:
        throw new Error(`Unknown issue operation: ${operation}`);
    }
  }

  async managePRs({ operation, owner, repo, pullNumber, title, body, head, base, state, page = 1, perPage = 30 }) {
    switch (operation) {
      case 'list':
        return this.request(`${this.baseUrl}/repos/${owner}/${repo}/pulls?page=${page}&per_page=${perPage}`, {
          headers: this.buildAuthHeader()
        });
      case 'get':
        return this.request(`${this.baseUrl}/repos/${owner}/${repo}/pulls/${pullNumber}`, {
          headers: this.buildAuthHeader()
        });
      case 'create':
        return this.request(`${this.baseUrl}/repos/${owner}/${repo}/pulls`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, body, head, base })
        });
      case 'update':
        return this.request(`${this.baseUrl}/repos/${owner}/${repo}/pulls/${pullNumber}`, {
          method: 'PATCH',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, body, state })
        });
      case 'merge':
        return this.request(`${this.baseUrl}/repos/${owner}/${repo}/pulls/${pullNumber}/merge`, {
          method: 'PUT',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ commit_title: title, commit_message: body })
        });
      default:
        throw new Error(`Unknown PR operation: ${operation}`);
    }
  }

  async manageCommits({ operation, owner, repo, sha, branch = 'main', path, author, since, until, page = 1, perPage = 30 }) {
    switch (operation) {
      case 'list':
        let url = `${this.baseUrl}/repos/${owner}/${repo}/commits?sha=${branch}&page=${page}&per_page=${perPage}`;
        if (path) url += `&path=${encodeURIComponent(path)}`;
        if (author) url += `&author=${encodeURIComponent(author)}`;
        if (since) url += `&since=${since}`;
        if (until) url += `&until=${until}`;
        return this.request(url, { headers: this.buildAuthHeader() });
      case 'get':
        return this.request(`${this.baseUrl}/repos/${owner}/${repo}/commits/${sha}`, {
          headers: this.buildAuthHeader()
        });
      default:
        throw new Error(`Unknown commit operation: ${operation}`);
    }
  }

  async manageActions({ operation, owner, repo, runId, workflowId }) {
    switch (operation) {
      case 'listWorkflows':
        return this.request(`${this.baseUrl}/repos/${owner}/${repo}/actions/workflows`, {
          headers: this.buildAuthHeader()
        });
      case 'listRuns':
        return this.request(`${this.baseUrl}/repos/${owner}/${repo}/actions/runs`, {
          headers: this.buildAuthHeader()
        });
      case 'getRun':
        return this.request(`${this.baseUrl}/repos/${owner}/${repo}/actions/runs/${runId}`, {
          headers: this.buildAuthHeader()
        });
      case 'rerun':
        return this.request(`${this.baseUrl}/repos/${owner}/${repo}/actions/runs/${runId}/rerun`, {
          method: 'POST',
          headers: this.buildAuthHeader()
        });
      case 'cancel':
        return this.request(`${this.baseUrl}/repos/${owner}/${repo}/actions/runs/${runId}/cancel`, {
          method: 'POST',
          headers: this.buildAuthHeader()
        });
      case 'trigger':
        return this.request(`${this.baseUrl}/repos/${owner}/${repo}/actions/workflows/${workflowId}/dispatches`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ ref: 'main' })
        });
      default:
        throw new Error(`Unknown action operation: ${operation}`);
    }
  }

  async manageBranches({ operation, owner, repo, branch, fromBranch }) {
    switch (operation) {
      case 'list':
        return this.request(`${this.baseUrl}/repos/${owner}/${repo}/branches`, {
          headers: this.buildAuthHeader()
        });
      case 'get':
        return this.request(`${this.baseUrl}/repos/${owner}/${repo}/branches/${branch}`, {
          headers: this.buildAuthHeader()
        });
      case 'create':
        const refRes = await this.request(`${this.baseUrl}/repos/${owner}/${repo}/git/refs/heads/${fromBranch || 'main'}`, {
          headers: this.buildAuthHeader()
        });
        return this.request(`${this.baseUrl}/repos/${owner}/${repo}/git/refs`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: refRes.object.sha })
        });
      default:
        throw new Error(`Unknown branch operation: ${operation}`);
    }
  }

  async manageReleases({ operation, owner, repo, releaseId, tagName, targetCommitish, name, body, draft, prerelease }) {
    switch (operation) {
      case 'list':
        return this.request(`${this.baseUrl}/repos/${owner}/${repo}/releases`, {
          headers: this.buildAuthHeader()
        });
      case 'get':
        return this.request(`${this.baseUrl}/repos/${owner}/${repo}/releases/${releaseId}`, {
          headers: this.buildAuthHeader()
        });
      case 'create':
        return this.request(`${this.baseUrl}/repos/${owner}/${repo}/releases`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ tag_name: tagName, target_commitish: targetCommitish, name, body, draft, prerelease })
        });
      default:
        throw new Error(`Unknown release operation: ${operation}`);
    }
  }

  async search({ query, type = 'code', sort, order = 'desc', page = 1, perPage = 30 }) {
    let url = `${this.baseUrl}/search/${type}?q=${encodeURIComponent(query)}&page=${page}&per_page=${perPage}`;
    if (sort) url += `&sort=${sort}`;
    url += `&order=${order}`;
    return this.request(url, { headers: this.buildAuthHeader() });
  }
}

module.exports = GitHubConnector;
