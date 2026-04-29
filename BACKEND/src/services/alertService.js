const nodemailer = require('nodemailer');
const SecurityAlert = require('../models/SecurityAlert');
const User = require('../models/User');

class AlertService {
  constructor() {
    this.emailTransporter = null;
    this.alertChannels = {
      email: true,
      dashboard: true,
      slack: false,
      telegram: false
    };
    this.initializeEmailTransporter();
  }

  /**
   * Initialize email transporter
   */
  initializeEmailTransporter() {
    if (process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      this.emailTransporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST,
        port: process.env.EMAIL_PORT || 587,
        secure: process.env.EMAIL_SECURE === 'true',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS
        }
      });
      console.log('Email transporter initialized');
    } else {
      console.log('Email configuration not found. Email alerts disabled.');
    }
  }

  /**
   * Send alert through all configured channels
   */
  async sendAlert(alert, channels = ['dashboard']) {
    const promises = [];

    if (channels.includes('dashboard') && this.alertChannels.dashboard) {
      promises.push(this.sendDashboardAlert(alert));
    }

    if (channels.includes('email') && this.alertChannels.email) {
      promises.push(this.sendEmailAlert(alert));
    }

    if (channels.includes('slack') && this.alertChannels.slack) {
      promises.push(this.sendSlackAlert(alert));
    }

    if (channels.includes('telegram') && this.alertChannels.telegram) {
      promises.push(this.sendTelegramAlert(alert));
    }

    await Promise.allSettled(promises);
  }

  /**
   * Send dashboard alert (in-memory notification)
   */
  async sendDashboardAlert(alert) {
    try {
      // Emit event for dashboard
      if (global.alertEmitter) {
        global.alertEmitter.emit('newAlert', alert);
      }
      return { success: true, channel: 'dashboard' };
    } catch (error) {
      console.error('Error sending dashboard alert:', error);
      return { success: false, channel: 'dashboard', error: error.message };
    }
  }

  /**
   * Send email alert
   */
  async sendEmailAlert(alert) {
    if (!this.emailTransporter) {
      return { success: false, channel: 'email', error: 'Email not configured' };
    }

    try {
      // Get admin users to notify
      const adminUsers = await User.find({ role: { $in: ['admin', 'ceo', 'cto', 'cfo'] } });
      const recipientEmails = adminUsers.map(u => u.email).filter(Boolean);

      if (recipientEmails.length === 0) {
        return { success: false, channel: 'email', error: 'No admin users found' };
      }

      const subject = `[${alert.severity}] Security Alert: ${alert.alertType}`;
      const html = this.generateEmailTemplate(alert);

      const info = await this.emailTransporter.sendMail({
        from: process.env.EMAIL_FROM || 'security@agent-router.com',
        to: recipientEmails.join(', '),
        subject,
        html
      });

      console.log('Email alert sent:', info.messageId);
      return { success: true, channel: 'email', messageId: info.messageId };
    } catch (error) {
      console.error('Error sending email alert:', error);
      return { success: false, channel: 'email', error: error.message };
    }
  }

  /**
   * Send Slack alert
   */
  async sendSlackAlert(alert) {
    if (!process.env.SLACK_WEBHOOK_URL) {
      return { success: false, channel: 'slack', error: 'Slack webhook not configured' };
    }

    try {
      const payload = {
        text: `[${alert.severity}] Security Alert: ${alert.alertType}`,
        attachments: [
          {
            color: this.getSeverityColor(alert.severity),
            fields: [
              { title: 'Alert Type', value: alert.alertType, short: true },
              { title: 'Severity', value: alert.severity, short: true },
              { title: 'Description', value: alert.description, short: false },
              { title: 'IP', value: alert.ip || 'N/A', short: true },
              { title: 'Email', value: alert.email || 'N/A', short: true },
              { title: 'Action Taken', value: alert.actionTaken, short: true },
              { title: 'Timestamp', value: alert.timestamp.toISOString(), short: true }
            ]
          }
        ]
      };

      const response = await fetch(process.env.SLACK_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        return { success: true, channel: 'slack' };
      } else {
        return { success: false, channel: 'slack', error: 'Slack API error' };
      }
    } catch (error) {
      console.error('Error sending Slack alert:', error);
      return { success: false, channel: 'slack', error: error.message };
    }
  }

  /**
   * Send Telegram alert
   */
  async sendTelegramAlert(alert) {
    if (!process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_CHAT_ID) {
      return { success: false, channel: 'telegram', error: 'Telegram not configured' };
    }

    try {
      const message = this.generateTelegramMessage(alert);

      const response = await fetch(
        `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: process.env.TELEGRAM_CHAT_ID,
            text: message,
            parse_mode: 'HTML'
          })
        }
      );

      const data = await response.json();

      if (data.ok) {
        return { success: true, channel: 'telegram' };
      } else {
        return { success: false, channel: 'telegram', error: data.description };
      }
    } catch (error) {
      console.error('Error sending Telegram alert:', error);
      return { success: false, channel: 'telegram', error: error.message };
    }
  }

  /**
   * Generate email template
   */
  generateEmailTemplate(alert) {
    return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: ${this.getSeverityColor(alert.severity)}; color: white; padding: 20px; text-align: center; }
    .content { background: #f9f9f9; padding: 20px; border-radius: 5px; }
    .field { margin: 10px 0; }
    .label { font-weight: bold; }
    .value { margin-left: 10px; }
    .footer { margin-top: 20px; text-align: center; color: #666; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🚨 Security Alert</h1>
      <p>${alert.severity} Severity</p>
    </div>
    <div class="content">
      <div class="field">
        <span class="label">Alert Type:</span>
        <span class="value">${alert.alertType}</span>
      </div>
      <div class="field">
        <span class="label">Description:</span>
        <span class="value">${alert.description}</span>
      </div>
      ${alert.email ? `
      <div class="field">
        <span class="label">Email:</span>
        <span class="value">${alert.email}</span>
      </div>
      ` : ''}
      ${alert.ip ? `
      <div class="field">
        <span class="label">IP Address:</span>
        <span class="value">${alert.ip}</span>
      </div>
      ` : ''}
      ${alert.location ? `
      <div class="field">
        <span class="label">Location:</span>
        <span class="value">${alert.location.city}, ${alert.location.country}</span>
      </div>
      ` : ''}
      <div class="field">
        <span class="label">Action Taken:</span>
        <span class="value">${alert.actionTaken}</span>
      </div>
      <div class="field">
        <span class="label">Timestamp:</span>
        <span class="value">${alert.timestamp.toISOString()}</span>
      </div>
    </div>
    <div class="footer">
      <p>This is an automated security alert from Agent Router Authentication System</p>
    </div>
  </div>
</body>
</html>
    `;
  }

  /**
   * Generate Telegram message
   */
  generateTelegramMessage(alert) {
    let message = `<b>🚨 Security Alert</b>\n\n`;
    message += `<b>Type:</b> ${alert.alertType}\n`;
    message += `<b>Severity:</b> ${alert.severity}\n`;
    message += `<b>Description:</b> ${alert.description}\n`;
    
    if (alert.email) message += `<b>Email:</b> ${alert.email}\n`;
    if (alert.ip) message += `<b>IP:</b> ${alert.ip}\n`;
    if (alert.location) message += `<b>Location:</b> ${alert.location.city}, ${alert.location.country}\n`;
    
    message += `<b>Action:</b> ${alert.actionTaken}\n`;
    message += `<b>Time:</b> ${alert.timestamp.toISOString()}\n`;
    
    return message;
  }

  /**
   * Get color based on severity
   */
  getSeverityColor(severity) {
    const colors = {
      LOW: '#28a745',
      MEDIUM: '#ffc107',
      HIGH: '#fd7e14',
      CRITICAL: '#dc3545'
    };
    return colors[severity] || '#6c757d';
  }

  /**
   * Send custom notification to specific user
   */
  async sendUserNotification(userId, title, message) {
    try {
      const user = await User.findById(userId);
      if (!user || !user.email) {
        return { success: false, error: 'User not found or no email' };
      }

      if (this.emailTransporter) {
        await this.emailTransporter.sendMail({
          from: process.env.EMAIL_FROM || 'noreply@agent-router.com',
          to: user.email,
          subject: title,
          html: `<p>${message}</p>`
        });
      }

      return { success: true };
    } catch (error) {
      console.error('Error sending user notification:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send suspicious login notification to user
   */
  async sendSuspiciousLoginNotification(user, location, ip) {
    const title = '🚨 Suspicious Login Detected';
    const message = `
      <p>We detected a suspicious login to your account:</p>
      <ul>
        <li><strong>Location:</strong> ${location.city}, ${location.country}</li>
        <li><strong>IP Address:</strong> ${ip}</li>
        <li><strong>Time:</strong> ${new Date().toISOString()}</li>
      </ul>
      <p>If this was not you, please secure your account immediately.</p>
    `;

    return this.sendUserNotification(user._id, title, message);
  }

  /**
   * Send account locked notification to user
   */
  async sendAccountLockedNotification(user, reason) {
    const title = '🔒 Account Locked';
    const message = `
      <p>Your account has been locked due to security reasons.</p>
      <p><strong>Reason:</strong> ${reason}</p>
      <p>Please contact support if you believe this is an error.</p>
    `;

    return this.sendUserNotification(user._id, title, message);
  }

  /**
   * Send role change notification to user
   */
  async sendRoleChangeNotification(user, previousRole, newRole) {
    const title = '👤 Role Changed';
    const message = `
      <p>Your role has been changed from <strong>${previousRole}</strong> to <strong>${newRole}</strong>.</p>
      <p>If you did not request this change, please contact support immediately.</p>
    `;

    return this.sendUserNotification(user._id, title, message);
  }

  /**
   * Configure alert channels
   */
  setAlertChannel(channel, enabled) {
    if (this.alertChannels.hasOwnProperty(channel)) {
      this.alertChannels[channel] = enabled;
      console.log(`Alert channel ${channel} ${enabled ? 'enabled' : 'disabled'}`);
    }
  }
}

module.exports = new AlertService();
