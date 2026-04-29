/**
 * Example Usage: Agent Monitoring and Logging
 * Demonstrates how to use the monitoring connectors for agent termination tracking
 */

const { create } = require('./index');
const AgentMonitor = require('./agent-monitor');

// Initialize monitoring system
const monitor = new AgentMonitor({
  logFile: './logs/agent-monitor.log',
  reportsDir: './reports',
  sentry: {
    organization: 'your-org',
    project: 'agent-router',
    token: 'your-sentry-token',
    environment: 'production'
  }
});

async function demonstrateMonitoring() {
  try {
    // 1. Register an agent
    console.log('📝 Registering agent...');
    const agent = await monitor.registerAgent('agent-001', {
      type: 'chatbot',
      version: '1.0.0',
      environment: 'production'
    });
    console.log('✅ Agent registered:', agent.id);

    // 2. Simulate agent work and heartbeat
    console.log('💓 Updating agent heartbeat...');
    await monitor.updateAgentHeartbeat('agent-001');
    
    // 3. Simulate an error
    console.log('❌ Simulating agent error...');
    await monitor.handleAgentError('agent-001', new Error('Database connection failed'), {
      operation: 'fetch_user_data',
      retryCount: 3
    });

    // 4. Terminate agent normally
    console.log('🔚 Terminating agent...');
    const terminationResult = await monitor.terminateAgent('agent-001', 'Task completed successfully', 'completed');
    console.log('✅ Agent terminated:', terminationResult.report.filename);

    // 5. Generate system report
    console.log('📊 Generating system report...');
    const systemReport = await monitor.generateSystemReport();
    console.log('📄 System report saved:', systemReport.filename);

    // 6. Show active agents
    const activeAgents = await monitor.getActiveAgents();
    console.log('🏃 Active agents:', activeAgents.length);

  } catch (error) {
    console.error('❌ Error in demonstration:', error);
  }
}

// Example using individual connectors
async function demonstrateIndividualConnectors() {
  try {
    // Logger connector usage
    const logger = create('logger', {
      logFile: './logs/individual-test.log'
    });
    await logger.authenticate();

    console.log('📝 Using Logger connector...');
    await logger.execute('log', {
      message: 'Agent started processing request',
      level: 'info',
      context: { agentId: 'agent-002', requestId: 'req-123' }
    });

    await logger.execute('error', {
      error: new Error('API rate limit exceeded'),
      context: { endpoint: '/api/chat', attempts: 5 }
    });

    // Get metrics
    const metrics = await logger.execute('metrics', { timeRange: '1h' });
    console.log('📊 Logger metrics:', metrics.metrics);

    // Generate YAML report
    const report = await logger.execute('report', { format: 'yaml', timeRange: '24h' });
    console.log('📄 YAML report generated');

    // Sentry connector usage (if configured)
    if (process.env.SENTRY_TOKEN) {
      const sentry = create('sentry', {
        organization: 'your-org',
        project: 'agent-router',
        token: process.env.SENTRY_TOKEN
      });
      await sentry.authenticate();

      console.log('🚨 Using Sentry connector...');
      await sentry.execute('captureException', {
        exception: new Error('Critical system failure'),
        context: {
          agentId: 'agent-003',
          operation: 'process_payment',
          userId: 'user-456'
        },
        tags: {
          component: 'payment_processor',
          severity: 'critical'
        }
      });

      // Get recent issues
      const issues = await sentry.execute('issues', { limit: 10 });
      console.log('🐛 Recent Sentry issues:', issues.length);
    }

  } catch (error) {
    console.error('❌ Error in individual connectors demo:', error);
  }
}

// Example YAML termination report
const exampleYamlReport = `
agent_termination_report:
  generated_at: "2026-04-26T10:30:00.000Z"
  agent:
    id: "agent-001"
    start_time: "2026-04-26T10:15:00.000Z"
    end_time: "2026-04-26T10:30:00.000Z"
    duration_ms: 900000
    status: "completed"
    termination_reason: "Task completed successfully"
  context:
    type: "chatbot"
    version: "1.0.0"
    environment: "production"
    termination: true
  metrics:
    total_runtime_ms: 900000
    total_runtime_formatted: "15m 0s"
    heartbeat_count: 15
    last_heartbeat: "2026-04-26T10:29:55.000Z"
    status: "active"
  recommendations:
    - priority: "medium"
      message: "Agent completed successfully. No issues detected."
      action: "monitor_performance"
`;

// Run demonstrations
if (require.main === module) {
  console.log('🚀 Starting Agent Monitoring Demonstration...\n');
  
  demonstrateMonitoring()
    .then(() => {
      console.log('\n✅ Monitoring demonstration completed!\n');
      return demonstrateIndividualConnectors();
    })
    .then(() => {
      console.log('\n✅ Individual connectors demonstration completed!\n');
      console.log('📄 Example YAML Report:');
      console.log(exampleYamlReport);
    })
    .catch(error => {
      console.error('❌ Demonstration failed:', error);
    });
}

module.exports = {
  demonstrateMonitoring,
  demonstrateIndividualConnectors,
  exampleYamlReport
};
