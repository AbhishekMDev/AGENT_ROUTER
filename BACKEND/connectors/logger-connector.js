/**
 * Logger Connector
 * Logging, monitoring, error reporting, metrics
 */
const BaseConnector = require('./base-connector');
const fs = require('fs');
const path = require('path');

class LoggerConnector extends BaseConnector {
  constructor(config) {
    super({
      ...config,
      name: 'Logger',
      description: 'Logging, monitoring, error reporting, and metrics collection',
      category: 'monitoring',
      icon: 'logger',
      baseUrl: '',
      authType: 'none',
      rateLimits: { requestsPerMinute: 1000 }
    });
    
    this.logFile = config.logFile || './logs/agent-router.log';
    this.logLevel = config.logLevel || 'info';
    this.maxFileSize = config.maxFileSize || 10 * 1024 * 1024; // 10MB
    this.metrics = {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      responseTime: [],
      errors: []
    };
    
    this.actions = [
      { id: 'log', name: 'Log Message', description: 'Log a message with level' },
      { id: 'error', name: 'Log Error', description: 'Log an error with stack trace' },
      { id: 'metrics', name: 'Metrics', description: 'Get performance metrics' },
      { id: 'report', name: 'Generate Report', description: 'Generate error report' },
      { id: 'clear', name: 'Clear Logs', description: 'Clear log files' },
      { id: 'rotate', name: 'Rotate Logs', description: 'Rotate log files' }
    ];
  }

  async authenticate() {
    // No authentication needed for logging
    this.status = 'connected';
    return true;
  }

  async testConnection() {
    try {
      await this.ensureLogDirectory();
      return true;
    } catch (error) {
      return false;
    }
  }

  async performAction(action, params) {
    switch (action) {
      case 'log': return this.logMessage(params);
      case 'error': return this.logError(params);
      case 'metrics': return this.getMetrics(params);
      case 'report': return this.generateReport(params);
      case 'clear': return this.clearLogs(params);
      case 'rotate': return this.rotateLogs(params);
      default: throw new Error(`Unknown action: ${action}`);
    }
  }

  async ensureLogDirectory() {
    const logDir = path.dirname(this.logFile);
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
  }

  async logMessage({ message, level = 'info', context = {}, timestamp = new Date() }) {
    const logEntry = {
      timestamp: timestamp.toISOString(),
      level: level.toUpperCase(),
      message,
      context,
      agentId: context.agentId || 'unknown'
    };

    // Update metrics
    this.metrics.totalRequests++;
    if (level === 'error') {
      this.metrics.failedRequests++;
      this.metrics.errors.push({
        timestamp: logEntry.timestamp,
        message,
        context
      });
    } else {
      this.metrics.successfulRequests++;
    }

    // Write to log file
    await this.writeToLogFile(JSON.stringify(logEntry) + '\n');
    
    // Check for log rotation
    await this.checkLogRotation();
    
    return logEntry;
  }

  async logError({ error, context = {}, level = 'error' }) {
    const errorEntry = {
      timestamp: new Date().toISOString(),
      level: level.toUpperCase(),
      message: error.message || error,
      stack: error.stack || '',
      context,
      agentId: context.agentId || 'unknown'
    };

    this.metrics.totalRequests++;
    this.metrics.failedRequests++;
    this.metrics.errors.push(errorEntry);

    await this.writeToLogFile(JSON.stringify(errorEntry) + '\n');
    await this.checkLogRotation();
    
    return errorEntry;
  }

  async getMetrics({ timeRange = '1h' }) {
    const now = new Date();
    const timeRangeMs = this.parseTimeRange(timeRange);
    const cutoffTime = new Date(now.getTime() - timeRangeMs);

    // Filter metrics by time range
    const recentErrors = this.metrics.errors.filter(error => 
      new Date(error.timestamp) >= cutoffTime
    );

    const avgResponseTime = this.metrics.responseTime.length > 0 
      ? this.metrics.responseTime.reduce((a, b) => a + b, 0) / this.metrics.responseTime.length 
      : 0;

    return {
      timestamp: now.toISOString(),
      timeRange,
      metrics: {
        totalRequests: this.metrics.totalRequests,
        successfulRequests: this.metrics.successfulRequests,
        failedRequests: this.metrics.failedRequests,
        successRate: this.metrics.totalRequests > 0 
          ? (this.metrics.successfulRequests / this.metrics.totalRequests * 100).toFixed(2) + '%'
          : '0%',
        averageResponseTime: avgResponseTime.toFixed(2) + 'ms',
        recentErrors: recentErrors.length,
        errorRate: this.metrics.totalRequests > 0 
          ? (this.metrics.failedRequests / this.metrics.totalRequests * 100).toFixed(2) + '%'
          : '0%'
      }
    };
  }

  async generateReport({ format = 'json', timeRange = '24h' }) {
    const metrics = await this.getMetrics({ timeRange });
    const report = {
      generatedAt: new Date().toISOString(),
      timeRange,
      summary: metrics.metrics,
      errors: metrics.metrics.recentErrors,
      recommendations: this.generateRecommendations(metrics.metrics)
    };

    if (format === 'yaml') {
      return this.convertToYAML(report);
    }

    return report;
  }

  async clearLogs({ olderThan = '24h' }) {
    const cutoffTime = new Date();
    const timeRangeMs = this.parseTimeRange(olderThan);
    cutoffTime.setTime(cutoffTime.getTime() - timeRangeMs);

    try {
      if (fs.existsSync(this.logFile)) {
        const logs = await this.readLogFile();
        const filteredLogs = logs.filter(log => 
          new Date(JSON.parse(log).timestamp) >= cutoffTime
        );
        
        await this.writeToLogFile(filteredLogs.join('\n'), true);
        
        return {
          cleared: true,
          entriesRemoved: logs.length - filteredLogs.length,
          cutoffTime: cutoffTime.toISOString()
        };
      }
    } catch (error) {
      throw new Error(`Failed to clear logs: ${error.message}`);
    }
  }

  async rotateLogs() {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFile = this.logFile.replace(/\.log$/, `-${timestamp}.log`);
    
    try {
      if (fs.existsSync(this.logFile)) {
        fs.renameSync(this.logFile, backupFile);
        await this.ensureLogDirectory();
        return {
          rotated: true,
          backupFile,
          newLogFile: this.logFile
        };
      }
    } catch (error) {
      throw new Error(`Failed to rotate logs: ${error.message}`);
    }
  }

  async writeToLogFile(content, truncate = false) {
    await this.ensureLogDirectory();
    
    if (truncate) {
      fs.writeFileSync(this.logFile, content, 'utf8');
    } else {
      fs.appendFileSync(this.logFile, content, 'utf8');
    }
  }

  async readLogFile() {
    if (!fs.existsSync(this.logFile)) {
      return [];
    }
    
    const content = fs.readFileSync(this.logFile, 'utf8');
    return content.trim().split('\n').filter(line => line.length > 0);
  }

  async checkLogRotation() {
    try {
      if (fs.existsSync(this.logFile)) {
        const stats = fs.statSync(this.logFile);
        if (stats.size > this.maxFileSize) {
          await this.rotateLogs();
        }
      }
    } catch (error) {
      // Log rotation error shouldn't crash the system
      console.error('Log rotation check failed:', error.message);
    }
  }

  parseTimeRange(timeRange) {
    const units = {
      's': 1000,
      'm': 60 * 1000,
      'h': 60 * 60 * 1000,
      'd': 24 * 60 * 60 * 1000
    };
    
    const match = timeRange.match(/^(\d+)([smhd])$/);
    if (!match) {
      return 60 * 60 * 1000; // Default to 1 hour
    }
    
    const [, value, unit] = match;
    return parseInt(value) * units[unit];
  }

  generateRecommendations(metrics) {
    const recommendations = [];
    
    if (parseFloat(metrics.errorRate) > 5) {
      recommendations.push({
        priority: 'high',
        message: 'High error rate detected. Consider reviewing recent errors and fixing underlying issues.',
        action: 'review_errors'
      });
    }
    
    if (parseFloat(metrics.averageResponseTime) > 5000) {
      recommendations.push({
        priority: 'medium',
        message: 'High average response time. Consider optimizing performance or increasing resources.',
        action: 'optimize_performance'
      });
    }
    
    if (metrics.recentErrors > 10) {
      recommendations.push({
        priority: 'high',
        message: 'Multiple recent errors detected. Immediate investigation recommended.',
        action: 'investigate_errors'
      });
    }
    
    return recommendations;
  }

  convertToYAML(obj) {
    const yaml = require('js-yaml');
    return yaml.dump(obj, { indent: 2 });
  }

  // Agent termination handler
  async logAgentTermination({ agentId, reason, status, duration, context = {} }) {
    const terminationLog = {
      timestamp: new Date().toISOString(),
      level: 'WARNING',
      event: 'AGENT_TERMINATION',
      agentId,
      reason,
      status, // 'completed', 'failed', 'timeout', 'killed'
      duration,
      context,
      stackTrace: new Error().stack
    };

    await this.logMessage({
      message: `Agent ${agentId} terminated: ${reason}`,
      level: 'warning',
      context: { ...context, termination: true }
    });

    // Generate termination report
    const report = await this.generateReport({ 
      format: 'yaml',
      timeRange: '1h' 
    });

    // Save termination report
    const reportFile = this.logFile.replace(/\.log$/, `-termination-${agentId}-${Date.now()}.yaml`);
    fs.writeFileSync(reportFile, report, 'utf8');

    return {
      logged: true,
      reportFile,
      terminationLog
    };
  }
}

module.exports = LoggerConnector;
