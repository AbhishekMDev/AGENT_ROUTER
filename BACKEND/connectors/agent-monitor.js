/**
 * Agent Monitor
 * Monitors AI agents, handles termination, generates reports in YAML format
 */
const LoggerConnector = require('./logger-connector');
const SentryConnector = require('./sentry-connector');
const fs = require('fs');
const path = require('path');

class AgentMonitor {
  constructor(config = {}) {
    this.logger = new LoggerConnector({
      logFile: config.logFile || './logs/agent-monitor.log',
      logLevel: config.logLevel || 'info'
    });
    
    this.sentry = config.sentry ? new SentryConnector(config.sentry) : null;
    
    this.agents = new Map(); // agentId -> agent info
    this.terminationReports = [];
    this.config = {
      autoTerminateTimeout: config.autoTerminateTimeout || 30 * 60 * 1000, // 30 minutes
      healthCheckInterval: config.healthCheckInterval || 60 * 1000, // 1 minute
      reportFormat: config.reportFormat || 'yaml',
      reportsDir: config.reportsDir || './reports'
    };
    
    this.ensureDirectories();
    this.startHealthChecks();
  }

  async registerAgent(agentId, agentInfo = {}) {
    const agent = {
      id: agentId,
      startTime: new Date(),
      status: 'active',
      lastHeartbeat: new Date(),
      ...agentInfo
    };
    
    this.agents.set(agentId, agent);
    
    await this.logger.logMessage({
      message: `Agent ${agentId} registered`,
      level: 'info',
      context: { agentId, agentInfo }
    });
    
    return agent;
  }

  async updateAgentHeartbeat(agentId) {
    if (this.agents.has(agentId)) {
      const agent = this.agents.get(agentId);
      agent.lastHeartbeat = new Date();
      this.agents.set(agentId, agent);
    }
  }

  async terminateAgent(agentId, reason, status = 'terminated') {
    const agent = this.agents.get(agentId);
    if (!agent) {
      throw new Error(`Agent ${agentId} not found`);
    }

    const terminationInfo = {
      agentId,
      reason,
      status,
      startTime: agent.startTime,
      endTime: new Date(),
      duration: new Date() - agent.startTime,
      context: {
        ...agent,
        termination: true
      }
    };

    // Log termination
    await this.logger.logAgentTermination(terminationInfo);
    
    // Send to Sentry if configured
    if (this.sentry) {
      await this.sentry.logAgentTermination(terminationInfo);
    }

    // Generate YAML report
    const report = await this.generateTerminationReport(terminationInfo);
    this.terminationReports.push(report);
    
    // Remove from active agents
    this.agents.delete(agentId);
    
    return {
      terminated: true,
      agentId,
      report,
      terminationInfo
    };
  }

  async handleAgentError(agentId, error, context = {}) {
    const agent = this.agents.get(agentId);
    if (!agent) {
      await this.logger.logError({
        error: new Error(`Agent ${agentId} not found for error handling`),
        context: { agentId, error }
      });
      return;
    }

    const errorInfo = {
      agentId,
      error: error.message || error,
      stack: error.stack || '',
      context: {
        ...context,
        agent,
        timestamp: new Date()
      }
    };

    // Log error
    await this.logger.logError({
      error: new Error(`Agent ${agentId} error: ${errorInfo.error}`),
      context: errorInfo.context
    });

    // Send to Sentry if configured
    if (this.sentry) {
      await this.sentry.captureException({
        exception: error,
        context: errorInfo.context,
        tags: {
          agent_id: agentId,
          error_type: 'agent_error'
        }
      });
    }

    // Check if error requires termination
    if (this.shouldTerminateOnError(error)) {
      await this.terminateAgent(agentId, `Critical error: ${error.message}`, 'failed');
    }
  }

  async generateTerminationReport(terminationInfo) {
    const report = {
      agent_termination_report: {
        generated_at: new Date().toISOString(),
        agent: {
          id: terminationInfo.agentId,
          start_time: terminationInfo.startTime.toISOString(),
          end_time: terminationInfo.endTime.toISOString(),
          duration_ms: terminationInfo.duration,
          status: terminationInfo.status,
          termination_reason: terminationInfo.reason
        },
        context: terminationInfo.context,
        metrics: await this.getAgentMetrics(terminationInfo.agentId),
        recommendations: this.generateRecommendations(terminationInfo)
      }
    };

    // Save as YAML file
    const filename = `agent-termination-${terminationInfo.agentId}-${Date.now()}.yaml`;
    const filepath = path.join(this.config.reportsDir, filename);
    
    const yaml = this.convertToYAML(report);
    fs.writeFileSync(filepath, yaml, 'utf8');
    
    return {
      filename,
      filepath,
      content: yaml
    };
  }

  async getAgentMetrics(agentId) {
    const agent = this.agents.get(agentId);
    if (!agent) return null;

    const now = new Date();
    const duration = now - agent.startTime;
    
    return {
      total_runtime_ms: duration,
      total_runtime_formatted: this.formatDuration(duration),
      heartbeat_count: agent.heartbeatCount || 0,
      last_heartbeat: agent.lastHeartbeat.toISOString(),
      status: agent.status
    };
  }

  generateRecommendations(terminationInfo) {
    const recommendations = [];
    
    if (terminationInfo.status === 'failed') {
      recommendations.push({
        priority: 'high',
        message: 'Agent failed due to error. Review error logs and fix underlying issue.',
        action: 'review_error_logs'
      });
    }
    
    if (terminationInfo.duration < 60 * 1000) {
      recommendations.push({
        priority: 'medium',
        message: 'Agent terminated very quickly. Check for initialization issues.',
        action: 'check_initialization'
      });
    }
    
    if (terminationInfo.reason.includes('timeout')) {
      recommendations.push({
        priority: 'medium',
        message: 'Agent timed out. Consider increasing timeout or optimizing performance.',
        action: 'optimize_performance'
      });
    }
    
    return recommendations;
  }

  startHealthChecks() {
    setInterval(async () => {
      await this.performHealthCheck();
    }, this.config.healthCheckInterval);
  }

  async performHealthCheck() {
    const now = new Date();
    const timeoutThreshold = this.config.autoTerminateTimeout;
    
    for (const [agentId, agent] of this.agents) {
      const timeSinceLastHeartbeat = now - agent.lastHeartbeat;
      
      if (timeSinceLastHeartbeat > timeoutThreshold) {
        await this.terminateAgent(
          agentId, 
          `Timeout - no heartbeat for ${this.formatDuration(timeSinceLastHeartbeat)}`,
          'timeout'
        );
      }
    }
  }

  shouldTerminateOnError(error) {
    const criticalErrors = [
      'OUT_OF_MEMORY',
      'STACK_OVERFLOW',
      'CRITICAL_SYSTEM_ERROR',
      'AUTHENTICATION_FAILED',
      'DATABASE_CONNECTION_FAILED'
    ];
    
    const errorMessage = (error.message || error).toUpperCase();
    return criticalErrors.some(criticalError => 
      errorMessage.includes(criticalError)
    );
  }

  formatDuration(ms) {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
  }

  convertToYAML(obj) {
    const yaml = require('js-yaml');
    return yaml.dump(obj, { indent: 2, lineWidth: 120 });
  }

  ensureDirectories() {
    const dirs = [
      path.dirname(this.logger.logFile),
      this.config.reportsDir
    ];
    
    dirs.forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }

  async getActiveAgents() {
    return Array.from(this.agents.values());
  }

  async getTerminationReports() {
    return this.terminationReports;
  }

  async generateSystemReport() {
    const activeAgents = await this.getActiveAgents();
    const metrics = await this.logger.getMetrics({ timeRange: '24h' });
    
    const report = {
      system_report: {
        generated_at: new Date().toISOString(),
        active_agents: activeAgents.length,
        total_terminations: this.terminationReports.length,
        metrics: metrics.metrics,
        agents: activeAgents.map(agent => ({
          id: agent.id,
          status: agent.status,
          runtime: this.formatDuration(new Date() - agent.startTime),
          last_heartbeat: agent.lastHeartbeat.toISOString()
        }))
      }
    };

    const filename = `system-report-${Date.now()}.yaml`;
    const filepath = path.join(this.config.reportsDir, filename);
    const yaml = this.convertToYAML(report);
    
    fs.writeFileSync(filepath, yaml, 'utf8');
    
    return {
      filename,
      filepath,
      content: yaml
    };
  }
}

module.exports = AgentMonitor;
