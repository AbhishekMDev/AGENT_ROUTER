# Company Employee - Multi-Agent AI System

## Overview

This directory contains a structured organization of employee roles designed for a Multi-Agent AI System. Each role is defined with specific responsibilities, agent types, and activation triggers.

## Directory Structure

```
company employee/
├── 01-executive-strategy/       # Executive and strategic roles
├── 02-management/               # Management layer roles
├── 03-technical-execution/     # Technical and engineering roles
├── 04-business-growth/         # Business development and growth roles
├── 05-support-ops/             # Support and operational roles
├── 06-junior-roles/            # Entry-level and learning roles
├── 07-design-experience/       # Design and user experience roles
├── 08-marketing-growth/        # Marketing and growth roles
├── 09-sales-finance/           # Sales and financial roles
├── 10-hr-operations/           # HR and operational support roles
├── agent-workflow.json         # Complete workflow configuration
├── ARCHITECTURE.md             # System architecture documentation
└── README.md                   # This file
```

## Role Definition Format

Each role is defined in a JSON file with the following structure:

```json
{
  "layer": "Layer Name",
  "description": "Layer description",
  "roles": [
    {
      "title": "Role Title",
      "responsibilities": [
        "Responsibility 1",
        "Responsibility 2"
      ],
      "agent_type": "agent_category",
      "activation_trigger": "trigger_condition"
    }
  ]
}
```

## Key Concepts

### Dynamic Agent Activation
- Only required agents activate per project
- Activation based on client requirements
- Prevents unnecessary agent execution

### Structured Communication
- JSON-based outputs
- Each agent reads previous agent's output
- Consistent data format across agents

### Workflow Steps
1. **Client Input** - Initial requirement
2. **Requirement Extraction** - Business Analyst structures requirements
3. **Product Management** - Product Manager creates features
4. **Solution Architecture** - Architect designs system
5. **Project Management** - Project Manager plans timeline
6. **Engineering Execution** - Engineers implement code
7. **Quality Assurance** - QA validates output
8. **Optional Agents** - Specialized agents as needed

## Usage

### Loading Role Definitions
```javascript
const fs = require('fs');
const path = require('path');

// Load all role definitions
const layers = [
  '01-executive-strategy',
  '02-management',
  '03-technical-execution',
  // ... etc
];

const allRoles = {};
layers.forEach(layer => {
  const roleFile = path.join(__dirname, layer, 'roles.json');
  const data = JSON.parse(fs.readFileSync(roleFile, 'utf8'));
  allRoles[layer] = data;
});
```

### Loading Workflow Configuration
```javascript
const workflow = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'agent-workflow.json'), 'utf8')
);
```

### Agent Activation Example
```javascript
function activateAgents(projectRequirements) {
  const activeAgents = [];
  
  // Always activate core agents
  activeAgents.push('Requirement Extraction Agent');
  activeAgents.push('Product Manager Agent');
  
  // Conditional activation
  if (projectRequirements.needsBackend) {
    activeAgents.push('Backend Engineer Agent');
  }
  
  if (projectRequirements.needsDatabase) {
    activeAgents.push('Database Engineer Agent');
  }
  
  return activeAgents;
}
```

## Organizational Layers

### 1. Executive / Strategy Layer
Top-level decision makers responsible for company vision and strategy.
- **Roles:** CEO, COO, CFO, CTO, CMO, CHRO, CPO, CIO

### 2. Management Layer
Middle management responsible for team coordination and execution.
- **Roles:** General Manager, Operations Manager, Program Manager, Project Manager, Product Manager, Engineering Manager, Marketing Manager, Finance Manager, HR Manager

### 3. Technical / Execution Layer
Technical roles responsible for building and maintaining systems.
- **Roles:** Software Engineer, Backend Engineer, Frontend Engineer, Full Stack Developer, Data Scientist, ML Engineer, Data Analyst, DevOps Engineer, Database Engineer, QA Engineer, Security Engineer, Solution Architect, Software Architect

### 4. Business / Growth Layer
Roles focused on business development and growth initiatives.
- **Roles:** Brand Manager, Growth Manager, Performance Marketer, SEO Analyst, Marketing Executive, Sales Executive

### 5. Support / Ops Layer
Operational support roles ensuring smooth business operations.
- **Roles:** HR Executive, Accountant, Coordinator, Supervisor, Assistant Manager

### 6. Junior Roles
Entry-level positions for learning and development.
- **Roles:** Intern, Junior Engineer, Analyst Associate

### 7. Design & Experience
Design roles focused on user experience and visual design.
- **Roles:** UI Designer Agent, UX Designer Agent, Product Designer Agent, Interaction Designer Agent, Graphic Designer Agent

### 8. Marketing & Growth
Marketing roles focused on growth and customer acquisition.
- **Roles:** Marketing Manager Agent, Digital Marketing Agent, Performance Marketing Agent, SEO Analyst Agent, Content Strategist Agent, Social Media Manager Agent, Brand Manager Agent, Growth Hacker Agent, Email Marketing Agent, Marketing Analytics Agent

### 9. Sales & Finance
Sales and financial roles for revenue and financial management.
- **Roles:** Sales Manager Agent, Sales Executive Agent, Account Manager Agent, Accountant Agent, Financial Analyst Agent

### 10. HR & Operations
HR and operational roles for organizational support.
- **Roles:** HR Manager Agent, Talent Acquisition Agent, Operations Manager Agent, Customer Support Agent, Admin & Coordinator Agent

## Implementation Phases

### Phase 1: Core Agents
Implement the essential workflow agents:
- Requirement Extraction Agent
- Product Manager Agent
- Solution Architect Agent
- Project Manager Agent
- Frontend Engineer Agent
- QA Agent

### Phase 2: Expansion
Add specialized agents based on project needs:
- Backend Engineer Agent
- Database Engineer Agent
- DevOps Engineer Agent
- Design Agents
- Marketing Agents

### Phase 3: Optimization
- Improve agent communication
- Add shared memory optimization
- Implement dynamic activation logic
- Add monitoring and analytics

## Documentation

- **ARCHITECTURE.md** - Complete system architecture and workflow documentation
- **agent-workflow.json** - Detailed workflow configuration with activation rules

## Contributing

When adding new roles:
1. Determine the appropriate layer
2. Add role definition to the layer's roles.json
3. Include responsibilities, agent_type, and activation_trigger
4. Update workflow configuration if needed
5. Document in ARCHITECTURE.md if it affects the core workflow
