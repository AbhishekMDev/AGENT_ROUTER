/**
 * Connector Registry
 * All 50+ connectors are exported here
 */

// AI Providers (8)
const OpenAIConnector = require('./openai-connector');
const AnthropicConnector = require('./anthropic-connector');
const GoogleGeminiConnector = require('./google-gemini-connector');
const CohereConnector = require('./cohere-connector');
const AI21Connector = require('./ai21-connector');
const MistralConnector = require('./mistral-connector');
const PerplexityConnector = require('./perplexity-connector');
const GrokConnector = require('./grok-connector');

// Databases (8)
const SupabaseConnector = require('./supabase-connector');
const NeonConnector = require('./neon-connector');
const MongoDBConnector = require('./mongodb-connector');
const PostgreSQLConnector = require('./postgresql-connector');
const MySQLConnector = require('./mysql-connector');
const RedisConnector = require('./redis-connector');
const PineconeConnector = require('./pinecone-connector');
const WeaviateConnector = require('./weaviate-connector');

// Project Management (6)
const JiraConnector = require('./jira-connector');
const NotionConnector = require('./notion-connector');
const TodoistConnector = require('./todoist-connector');
const AsanaConnector = require('./asana-connector');
const TrelloConnector = require('./trello-connector');
const LinearConnector = require('./linear-connector');

// Communication (5)
const SlackConnector = require('./slack-connector');
const DiscordConnector = require('./discord-connector');
const TeamsConnector = require('./teams-connector');
const TwilioConnector = require('./twilio-connector');
const SendGridConnector = require('./sendgrid-connector');

// Dev Tools (8)
const GitHubConnector = require('./github-connector');
const GitLabConnector = require('./gitlab-connector');
const VercelConnector = require('./vercel-connector');
const NetlifyConnector = require('./netlify-connector');
const DockerConnector = require('./docker-connector');
const KubernetesConnector = require('./kubernetes-connector');
const TerraformConnector = require('./terraform-connector');
const PulumiConnector = require('./pulumi-connector');

// Cloud Providers (4)
const AWSConnector = require('./aws-connector');
const GCPConnector = require('./gcp-connector');
const AzureConnector = require('./azure-connector');
const DigitalOceanConnector = require('./digitalocean-connector');

// Payments (3)
const StripeConnector = require('./stripe-connector');
const PayPalConnector = require('./paypal-connector');
const SquareConnector = require('./square-connector');

// Analytics (4)
const GoogleAnalyticsConnector = require('./google-analytics-connector');
const MixpanelConnector = require('./mixpanel-connector');
const AmplitudeConnector = require('./amplitude-connector');
const SegmentConnector = require('./segment-connector');

// Marketing (3)
const MailchimpConnector = require('./mailchimp-connector');
const HubSpotConnector = require('./hubspot-connector');
const SalesforceConnector = require('./salesforce-connector');

// Delivery (12)
const DeliverooConnector = require('./deliveroo-connector');
const ZomatoConnector = require('./zomato-connector');
const SwiggyConnector = require('./swiggy-connector');
const UberEatsConnector = require('./ubereats-connector');
const BlueDartConnector = require('./bluedart-connector');
const DTDCConnector = require('./dtdc-connector');
const EcomExpressConnector = require('./ecomexpress-connector');
const XpressbeesConnector = require('./xpressbees-connector');
const IndiaPostConnector = require('./indiapost-connector');
const SafexpressConnector = require('./safexpress-connector');
const EkartConnector = require('./ekart-connector');
const DelhiveryConnector = require('./delhivery-connector');

// Monitoring (2)
const LoggerConnector = require('./logger-connector');
const SentryConnector = require('./sentry-connector');

// Misc (5)
const ZapierConnector = require('./zapier-connector');
const MakeConnector = require('./make-connector');
const CalendlyConnector = require('./calendly-connector');
const DropboxConnector = require('./dropbox-connector');
const GoogleDriveConnector = require('./google-drive-connector');

module.exports = {
  // Base
  BaseConnector: require('./base-connector'),
  
  // AI
  OpenAIConnector,
  AnthropicConnector,
  GoogleGeminiConnector,
  CohereConnector,
  AI21Connector,
  MistralConnector,
  PerplexityConnector,
  GrokConnector,
  
  // Databases
  SupabaseConnector,
  NeonConnector,
  MongoDBConnector,
  PostgreSQLConnector,
  MySQLConnector,
  RedisConnector,
  PineconeConnector,
  WeaviateConnector,
  
  // Project Management
  JiraConnector,
  NotionConnector,
  TodoistConnector,
  AsanaConnector,
  TrelloConnector,
  LinearConnector,
  
  // Communication
  SlackConnector,
  DiscordConnector,
  TeamsConnector,
  TwilioConnector,
  SendGridConnector,
  
  // Dev Tools
  GitHubConnector,
  GitLabConnector,
  VercelConnector,
  NetlifyConnector,
  DockerConnector,
  KubernetesConnector,
  TerraformConnector,
  PulumiConnector,
  
  // Cloud
  AWSConnector,
  GCPConnector,
  AzureConnector,
  DigitalOceanConnector,
  
  // Payments
  StripeConnector,
  PayPalConnector,
  SquareConnector,
  
  // Analytics
  GoogleAnalyticsConnector,
  MixpanelConnector,
  AmplitudeConnector,
  SegmentConnector,
  
  // Marketing
  MailchimpConnector,
  HubSpotConnector,
  SalesforceConnector,
  
  // Delivery
  DeliverooConnector,
  ZomatoConnector,
  SwiggyConnector,
  UberEatsConnector,
  BlueDartConnector,
  DTDCConnector,
  EcomExpressConnector,
  XpressbeesConnector,
  IndiaPostConnector,
  SafexpressConnector,
  EkartConnector,
  DelhiveryConnector,
  
  // Monitoring
  LoggerConnector,
  SentryConnector,
  
  // Misc
  ZapierConnector,
  MakeConnector,
  CalendlyConnector,
  DropboxConnector,
  GoogleDriveConnector,
  
  // Registry for dynamic loading
  registry: {
    'openai': OpenAIConnector,
    'anthropic': AnthropicConnector,
    'google-gemini': GoogleGeminiConnector,
    'cohere': CohereConnector,
    'ai21': AI21Connector,
    'mistral': MistralConnector,
    'perplexity': PerplexityConnector,
    'grok': GrokConnector,
    'supabase': SupabaseConnector,
    'neon': NeonConnector,
    'mongodb': MongoDBConnector,
    'postgresql': PostgreSQLConnector,
    'mysql': MySQLConnector,
    'redis': RedisConnector,
    'pinecone': PineconeConnector,
    'weaviate': WeaviateConnector,
    'jira': JiraConnector,
    'notion': NotionConnector,
    'todoist': TodoistConnector,
    'asana': AsanaConnector,
    'trello': TrelloConnector,
    'linear': LinearConnector,
    'slack': SlackConnector,
    'discord': DiscordConnector,
    'teams': TeamsConnector,
    'twilio': TwilioConnector,
    'sendgrid': SendGridConnector,
    'github': GitHubConnector,
    'gitlab': GitLabConnector,
    'vercel': VercelConnector,
    'netlify': NetlifyConnector,
    'docker': DockerConnector,
    'kubernetes': KubernetesConnector,
    'terraform': TerraformConnector,
    'pulumi': PulumiConnector,
    'aws': AWSConnector,
    'gcp': GCPConnector,
    'azure': AzureConnector,
    'digitalocean': DigitalOceanConnector,
    'stripe': StripeConnector,
    'paypal': PayPalConnector,
    'square': SquareConnector,
    'google-analytics': GoogleAnalyticsConnector,
    'mixpanel': MixpanelConnector,
    'amplitude': AmplitudeConnector,
    'segment': SegmentConnector,
    'mailchimp': MailchimpConnector,
    'hubspot': HubSpotConnector,
    'salesforce': SalesforceConnector,
    'deliveroo': DeliverooConnector,
    'zomato': ZomatoConnector,
    'swiggy': SwiggyConnector,
    'ubereats': UberEatsConnector,
    'bluedart': BlueDartConnector,
    'dtdc': DTDCConnector,
    'ecomexpress': EcomExpressConnector,
    'xpressbees': XpressbeesConnector,
    'indiapost': IndiaPostConnector,
    'safexpress': SafexpressConnector,
    'ekart': EkartConnector,
    'delhivery': DelhiveryConnector,
    'logger': LoggerConnector,
    'sentry': SentryConnector,
    'zapier': ZapierConnector,
    'make': MakeConnector,
    'calendly': CalendlyConnector,
    'dropbox': DropboxConnector,
    'google-drive': GoogleDriveConnector
  },
  
  // Helper to create connector instance
  create(type, config) {
    const ConnectorClass = this.registry[type];
    if (!ConnectorClass) {
      throw new Error(`Unknown connector type: ${type}`);
    }
    return new ConnectorClass(config);
  },
  
  // List all available connectors
  list() {
    return Object.entries(this.registry).map(([id, Class]) => ({
      id,
      name: Class.name.replace('Connector', '').replace(/([A-Z])/g, ' $1').trim(),
      category: new Class({}).category
    }));
  }
};
