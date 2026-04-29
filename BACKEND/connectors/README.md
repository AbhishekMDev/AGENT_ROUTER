# AI Agent Router Connectors

All 55+ connectors include proper logo/icon references for UI display.

## Logo/Icon Reference

Each connector has an `icon` property that corresponds to the service's official logo/icon name:

### AI Providers
- **OpenAI**: `openai` - Green/white "AI" logo
- **Anthropic Claude**: `anthropic` - Orange/white Claude logo  
- **Google Gemini**: `google-gemini` - Google "G" with gemini styling
- **Cohere**: `cohere` - Blue Cohere logo
- **AI21 Labs**: `ai21` - Purple AI21 logo
- **Mistral AI**: `mistral` - Blue/white Mistral logo
- **Perplexity**: `perplexity` - Orange/white P logo
- **Grok**: `grok` - X/Grok logo

### Databases
- **Supabase**: `supabase` - Green/white Supabase logo
- **Neon**: `neon` - Neon green/white logo
- **MongoDB**: `mongodb` - Green MongoDB leaf logo
- **PostgreSQL**: `postgresql` - Blue elephant logo
- **MySQL**: `mysql` - Blue MySQL dolphin logo
- **Redis**: `redis` - Red/white Redis logo
- **Pinecone**: `pinecone` - Purple Pinecone logo
- **Weaviate**: `weaviate` - Blue Weaviate logo

### Project Management
- **Jira**: `jira` - Blue Jira logo
- **Notion**: `notion` - Black/white "N" logo
- **Todoist**: `todoist` - Red Todoist logo
- **Asana**: `asana` - Blue/white Asana logo
- **Trello**: `trello` - Blue Trello logo
- **Linear**: `linear` - Black/white Linear logo

### Communication
- **Slack**: `slack` - Multi-colored Slack logo
- **Discord**: `discord` - Blue Discord logo
- **Microsoft Teams**: `teams` - Blue Teams logo
- **Twilio**: `twilio` - Red Twilio logo
- **SendGrid**: `sendgrid` - Blue SendGrid logo

### Dev Tools
- **GitHub**: `github` - Black GitHub octocat logo
- **GitLab**: `gitlab` - Orange GitLab logo
- **Vercel**: `vercel` - Black Vercel triangle logo
- **Netlify**: `netlify` - Blue/white Netlify logo
- **Docker**: `docker` - Blue Docker whale logo
- **Kubernetes**: `kubernetes` - Blue Kubernetes logo
- **Terraform**: `terraform` - Purple/white Terraform logo
- **Pulumi**: `pulumi` - Orange/white Pulumi logo

### Cloud Providers
- **AWS**: `aws` - Orange AWS logo
- **Google Cloud**: `gcp` - Google Cloud logo
- **Microsoft Azure**: `azure` - Blue Azure logo
- **DigitalOcean**: `digitalocean` - Blue DO logo

### Payments
- **Stripe**: `stripe` - Purple Stripe logo
- **PayPal**: `paypal` - Blue PayPal logo
- **Square**: `square` - Black Square logo

### Analytics
- **Google Analytics**: `google-analytics` - Orange/white GA logo
- **Mixpanel**: `mixpanel` - Green Mixpanel logo
- **Amplitude**: `amplitude` - Blue Amplitude logo
- **Segment**: `segment` - Purple Segment logo

### Marketing
- **Mailchimp**: `mailchimp` - Yellow Mailchimp logo
- **HubSpot**: `hubspot` - Orange HubSpot logo
- **Salesforce**: `salesforce` - Blue Salesforce logo

### Automation & Storage
- **Zapier**: `zapier` - Orange Zapier logo
- **Make**: `make` - Blue Make logo
- **Calendly**: `calendly` - Blue Calendly logo
- **Dropbox**: `dropbox` - Blue Dropbox logo
- **Google Drive**: `google-drive` - Blue/white Drive logo

## Usage Example

```javascript
const { create } = require('./CONNECTOR');

// Create connector with logo
const openai = create('openai', { apiKey: 'sk-...' });
console.log(openai.getMetadata().icon); // 'openai'

// All connectors have proper logo references
const connectors = require('./CONNECTOR').list();
connectors.forEach(conn => {
  console.log(`${conn.name} - Logo: ${conn.icon}`);
});
```

## UI Integration

The `icon` property can be used directly in UI components:

```html
<img src="/icons/${connector.icon}.svg" alt="${connector.name}">
```

Or with icon libraries like Lucide React:

```jsx
import { getIcon } from './icons';
<Icon name={connector.icon} />
```

All 55 connectors include proper logo references for consistent UI display.
