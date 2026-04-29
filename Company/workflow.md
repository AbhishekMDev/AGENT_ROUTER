# Workflow System - 100 AI Agents Organizational Workflow Orchestrator

## Overview

The workflow system is a complete AI Agent Workflow Orchestrator with 100 agents across 11 departments, hierarchical structure, task management, execution tracking, and industry-standard connection validation. The system uses n8n-style drag-to-connect with bezier curves, hierarchical validation, and escalation logic.

## Organizational Structure

**Total Agents:** 100
**Departments:** 11
**Hierarchy Levels:** 5
**Model Tiers:** 3 (L1, L2, L3)

### Departments

| Department | Count | Agent IDs |
|------------|-------|-----------|
| Executive | 10 | A-001 to A-010 |
| Business & Strategy | 10 | A-011 to A-020 |
| Product & Project | 10 | A-021 to A-030 |
| Architecture | 10 | A-031 to A-040 |
| Engineering | 15 | A-041 to A-055 |
| Data & AI | 10 | A-056 to A-065 |
| Quality & Security | 10 | A-066 to A-075 |
| Design | 5 | A-076 to A-080 |
| Marketing | 10 | A-081 to A-090 |
| Sales & Finance | 5 | A-091 to A-095 |
| HR & Operations | 5 | A-096 to A-100 |

### Hierarchy Structure

**Level 1:** CEO (A-001)
- Reports to: None
- Manages: All C-Levels

**Level 2:** C-Levels (A-002 to A-010)
- COO, CFO, CTO, CMO, CHRO, CPO, CIO, CSO, CLO
- Reports to: CEO
- Manages: Department managers

**Level 3:** Managers/Directors
- Reports to: C-Levels
- Manages: Leads and teams

**Level 4:** Leads/Seniors/Architects
- Reports to: Managers
- Manages: Juniors and executors

**Level 5:** Juniors/Interns/Executors
- Reports to: Leads/Seniors
- Manages: None

### Model Tiers

**L1 (Heavy Reasoning):**
- Description: Expensive but smart - for strategic decisions
- Roles: CEO, CTO, CPO, CSO, Architects, Data Scientists
- Color: #ff6d5a

**L2 (Balanced):**
- Description: Good value - for managers and specialists
- Roles: Managers, Engineers, Specialists
- Color: #4CAF50

**L3 (Light/Cheap):**
- Description: Fast execution - for junior roles and testing
- Roles: Junior Executors, Testers, Support Staff
- Color: #2196F3

## Key Features

### 0. UI Layout & Header

**Header:**
- Fixed header at top: 64px height
- Contains: workflow name/description inputs, action buttons
- Action buttons: Theme toggle, Menu (sidebar), Run, Logs, Features, Version, Guide, Save, Actions dropdown

**Workflow Tabs:**
- Fixed below header at `top: 64px`, 36px height
- Three tabs: Editor, Executions, Evaluation
- Tab switching shows/hides corresponding views

**Run Button:**
- SVG play triangle icon (replaces emoji)
- Triggers `runWorkflow()` which switches to editor canvas and starts execution

**Sidebar:**
- Three sections: Departments, Agents, Nodes
- Toggles open/collapsed with Menu button
- Background "AGENT ROUTER" watermark adjusts position based on sidebar state

**Background Watermark:**
- "AGENT ROUTER" text centered on visible canvas area
- Font size: 6em, letter-spacing: 15px
- Pulsing animation: opacity 0.08 → 0.15, scale 1 → 1.05 over 6s
- Adjusts `left` offset when sidebar toggles (140px shift with smooth transition)

### 1. n8n-Style Drag-to-Connect

**Connection Points:**
- Input point (dot) on left side of each node
- Output point (dot) on right side of each node
- Hover effect: dots scale up and turn green

**Drag-to-Connect:**
- Click and drag from output point → curved bezier line follows cursor
- Drop on input point of target node → validates connection
- If invalid: plays alert sound + shows error modal with clickable suggestions
- If valid: creates connection

**Bezier Curves:**
- Smooth curved lines (not straight)
- Control point offset: 50% of distance (max 150px)
- Lines connect output point (right) to input point (left)

**Visual Feedback:**
- Dashed orange line while dragging
- Solid green line when connected
- Arrow marker at end of connection

### 2. Industry-Standard Connection Validation

**Connection Rules:**

✅ **DOWNWARD (Delegation):**
- CEO (1) → C-Level (2) ✓
- C-Level (2) → Manager (3) ✓
- Manager (3) → Lead (4) ✓
- Lead (4) → Junior (5) ✓

✅ **UPWARD (Reporting):**
- Junior (5) → Lead (4) ✓
- Lead (4) → Manager (3) ✓
- Manager (3) → C-Level (2) ✓
- C-Level (2) → CEO (1) ✓

✅ **PEER (Collaboration):**
- Manager ↔ Manager ✓
- Engineer ↔ Engineer ✓
- Intern ↔ Intern ✓

❌ **BLOCKED (Skip-Level):**
- CEO → Intern ❌ (skip 4 levels)
- C-Level → Intern ❌ (skip 3 levels)
- Manager → Intern ❌ (skip 2 levels)
- Intern → CEO ❌ (skip 4 levels)
- Intern → C-Level ❌ (skip 3 levels)
- Intern → Manager ❌ (skip 2 levels)

**Intern Connection Rules:**
- Intern can only connect to: Junior (peer), Lead (1 level up)
- Intern cannot connect to: Manager, C-Level, CEO

**Escalation Logic:**
For urgent issues, system handles automatic escalation:
Intern → Lead → Manager → C-Level → CEO

### 3. Red Alert Sound

**When triggered:**
- Invalid connection attempt
- Connection violates hierarchy rules
- Skip-level connection attempted

**Sound characteristics:**
- Type: Sawtooth wave (alert-like)
- Frequency: 800Hz
- Duration: 0.5 seconds
- Volume: 0.3 (30% gain)

### 4. Invalid Connection Modal with Clickable Suggestions

**Modal Features:**
- Red error message in alert box
- Shows attempted connection
- Shows correct path
- Clickable suggestion buttons
- Cancel button

**Clickable Suggestions:**
- Each suggestion is a button
- Click to automatically connect to suggested node
- Finds node by agent ID or title
- Logs successful connection
- Closes modal after connection

### 5. Task Flow Engine

**Task States:**
- pending, assigned, running, completed, failed, awaiting_approval, approved, blocked

**Task Properties:**
- task_id (T-XXX format)
- title, description
- assigned_to, assigned_by
- status, priority
- parent_task, subtasks
- created_at, started_at, completed_at
- requires_approval, approved_by, approved_at
- input_data, output_data
- logs, retry_count, max_retries
- error, execution_path

**Operations:**
- createTask, assignTask, startTask
- completeTask, failTask
- requestApproval, approveTask

### 6. Reporting Automation

**Hierarchy Map:**
- CEO manages all C-Levels
- C-Levels manage department managers
- Managers manage teams
- Leads manage juniors

**Operations:**
- getReportingManager(agentId)
- getManages(agentId)
- getReportingChain(agentId)
- escalateTask(taskId, toLevel)
- delegateTask(taskId, toAgentId)

### 7. Execution State Management

**Node States:**
- idle, running, completed, failed, awaiting_approval, blocked

**State Colors:**
- idle: var(--bg-tertiary)
- running: #ffeb3b (yellow)
- completed: #4CAF50 (green)
- failed: #f44336 (red)
- awaiting_approval: #ff9800 (orange)
- blocked: #9c27b0 (purple)

**Operations:**
- updateNodeStatus(nodeId, status)
- getNodeStatus(nodeId)

### 8. Agent Communication Layer

**Message Queue:**
- Array of pending messages
- Processed messages removed

**Message Format:**
- id, from (agent_id), to (agent_id)
- type: task, approval_request, broadcast
- payload, timestamp, status

**Operations:**
- sendTask(from, to, payload)
- sendApprovalRequest(from, to, task)
- broadcast(from, message)
- processQueue()

### 9. Guardrail/Security Layer

**Blocked Tasks:**
- Set of blocked task IDs
- Prevents execution

**Permissions by Model Tier:**
- L1: create, assign, execute, approve, delete, escalate
- L2: create, assign, execute, delegate
- L3: execute, report

**Operations:**
- validateTask(task)
- blockTask(taskId)
- unblockTask(taskId)
- checkPermissions(agentId, action)
- filterInput(data)
- filterOutput(data)

### 10. Approval System

**Modal Display:**
- Shows task details
- Approve/Reject buttons
- Requires approval for: critical_priority, L1_to_L3_assignment

**Operations:**
- showApprovalModal(task)
- closeApprovalModal()
- approveTask(taskId)
- rejectTask(taskId)

### 11. Persistence Layer

**Storage:** localStorage
**Auto-save Interval:** 30 seconds

**Saved Data:**
- nodes array
- connections array
- workflowState object
- taskSystem object
- nodeStatuses array

**Operations:**
- saveFullState()
- loadFullState()

### 12. Data Flow Visualization

**Animated Edges:**
- Active path highlighted
- Particles show data flow

**Particle Colors:**
- success: green
- error: red

**Operations:**
- animateDataFlow(fromNode, toNode)
- highlightActivePath(nodeId)

### 13. Log System

**Log Types:**
- user logs
- admin logs

**Log Fields:**
- timestamp (ISO8601)
- status, message
- details (object)
- agent_id
- action

**Max Logs:** 100 per type

**Operations:**
- addLog(type, status, message, details, agent_id, action)
- renderLogs()

### 14. Utility Nodes (Logic & Data Processing)

**Overview:** 10 utility nodes for workflow logic, data processing, and flow control. Drag from sidebar "Nodes" section onto canvas.

| Node | Description | Use Case |
|------|-------------|----------|
| JSON Extractor | Extracts structured data from raw JSON input and outputs only the required fields | Extract `user.name` and `user.email` from a large API response |
| If / Else | Routes data into different branches based on a boolean condition | If `confidence_score > 0.8` → auto-action, else → human review |
| Filter | Keeps only items that match a defined condition | Keep only records where `status = "active"` |
| Merge | Combines data from multiple streams into a single output when all required inputs are available | Combine AI model response + External API data into one object |
| Stop | Terminates the workflow execution immediately | Stop flow if validation fails or goal is achieved early |
| Error | Handles and manages errors in the workflow | If API fails → log error + notify monitoring agent |
| Switch | Routes items to multiple branches based on defined expressions or rules (multiple branches vs If/Else's 2) | Route by type: "text" → NLP, "image" → Vision, "audio" → Speech |
| Wait | Pauses execution until a specified time or duration | Retry after 5 minutes, schedule task for later |
| Limit | Restricts the number of items processed | Only process first 10 results from a large dataset |
| Data Table | Provides persistent storage across workflow executions using structured tables | Store and retrieve data between runs, maintain state |

**Utility Node Styling:**
- Width: 160px (vs 200px for agent nodes)
- Accent-colored border (2px solid var(--accent))
- SVG icon in rounded container instead of avatar image
- Badge: "Node" (accent background, white text)
- Title + description displayed below icon
- Same connection points and controls as agent nodes

**Utility Node Data Structure:**
```javascript
{
    id: 'node-X',
    role: { fullName: 'JSON Extractor', title: 'json-extractor', agentType: 'Utility' },
    layer: 'Node',
    element: DOMElement,
    fullName: 'JSON Extractor',
    agent_id: 'UTL-XXX',
    isUtility: true,
    utilityType: 'json-extractor'
}
```

### 15. Getting Started Guide

**Step 1: Load Your Organization**
- Drag agents from sidebar Departments section onto canvas
- Click header button to load full 100 agents
- Load saved state from previous session (auto-loads on refresh)

**Step 2: Connect Agents (Build Workflow)**
- Click on a node to select it
- Click the + button to open connection panel
- Filter by: Reports To (hierarchy), Manages (downward), or All
- Click an agent to connect - lines show reporting structure
- Connections follow: Junior → Senior → Manager → C-Level → CEO

**Step 3: Create & Assign Tasks**
- Use taskSystem.createTask() with title, assigned_to, priority
- Task automatically flows up hierarchy for approval if needed

**Step 4: Execute & Monitor**
- Node colors: Yellow (running), Green (completed), Red (failed)
- Click Logs in header to see execution history
- Watch animated data flow between connected nodes
- Approval modal appears if task requires approval

## Agent Entity Model

Each node represents an Agent Entity with the following structure:

```javascript
Agent {
  id: string,
  agentId: string,  // A-XXX format
  agent_id: string,  // A-XXX format (for compatibility)
  name: "Arjun Mehta",
  role: "CEO",
  model: "L1|L2|L3",
  department: "Executive",
  avatar: image_url,
  connections: [],
  fullName: string,
  customImage: string | null
}
```

## Graph Algorithms

### BFS Implementation (Breadth-First Search)

```javascript
function performBFS(startNodeId, maxDepth = 3) {
    const visited = new Set();
    const queue = [{ nodeId: startNodeId, depth: 0 }];
    const results = [];

    while (queue.length > 0) {
        const { nodeId, depth } = queue.shift();
        
        if (depth > maxDepth) continue;
        if (visited.has(nodeId)) continue;
        visited.add(nodeId);

        // Process node and add neighbors
        const outgoing = connections.filter(c => c.from === nodeId);
        outgoing.forEach(conn => {
            queue.push({ nodeId: conn.to, depth: depth + 1 });
        });
    }

    return results;
}
```

## User Interactions

### Keyboard Shortcuts

- **Ctrl+A** - Select all nodes (canvas must be focused)
- **Delete/Backspace** - Delete selected nodes
- **Escape** - Clear selection and exit connection mode
- **Double-click** - Open agent profile modal
- **Right-click** - Open configuration panel

### Mouse Interactions

- **Single-click** - Select node
- **Ctrl+Click** - Multi-select nodes
- **Drag** - Move nodes (snap-to-grid enabled)
- **Drag on canvas** - Draw selection box to select multiple nodes
- **Drag from connection point** - Create connection (n8n style)

### Connection Creation (n8n Style)

1. Click and drag from output point (right side dot)
2. Orange dashed bezier line follows cursor
3. Drop on input point (left side dot) of target node
4. Connection is validated against hierarchy rules
5. If invalid: alert sound + error modal with clickable suggestions
6. If valid: connection created with green solid line

## Data Persistence

### LocalStorage

- Agent customizations persist across page refreshes
- Connection configurations are saved
- Workflow state is maintained
- Task system state is saved
- Execution states are saved
- Audit trail is preserved

### Save Functions

```javascript
saveFullState()  // Saves complete system state
loadFullState()  // Loads complete system state
```

## Visual Features

### Node Status Indicators

- 🟢 Active - Node is ready
- 🟡 Processing - Node is executing
- 🔴 Error - Node encountered an error
- 🟠 Awaiting Approval - Waiting for approval
- 🟣 Blocked - Task is blocked

### Connection Lines (n8n Style)

- **Default**: Gray, 2px stroke, bezier curve
- **Active**: Green, 3px stroke with glow effect
- **Dragging**: Orange dashed, 3px stroke
- **Arrow markers** on line ends
- Connects output point (right) to input point (left)

### Connection Points

- **Input point**: Left side dot, green on hover
- **Output point**: Right side dot, green on hover
- 12px diameter, 2px border
- Scales to 1.5x on hover

## Modal Components

### Invalid Connection Modal
- Red error message in alert box
- Shows attempted connection
- Shows correct path
- Clickable suggestion buttons
- Cancel button
- Alert sound on display

### Edit Modal (Agent Profile)
- Profile view with quick stats
- Edit form for name and photo
- View connections button
- Close on canvas click

## Complete Feature Summary

### Implemented Features ✅

1. **100 AI Agents** - Across 11 departments with hierarchical structure
2. **Model Tiers** - L1, L2, L3 with descriptions and colors
3. **n8n-Style Drag-to-Connect** - Connection points, bezier curves, snap to points
4. **Industry-Standard Connection Validation** - Role-based hierarchy rules
5. **Red Alert Sound** - Plays on invalid connections
6. **Clickable Suggestions** - Auto-connect from error modal
7. **Task Flow Engine** - Complete task management system
8. **Reporting Automation** - Hierarchy-based reporting
9. **Execution State Management** - Node status tracking
10. **Agent Communication Layer** - Message queue and processing
11. **Guardrail/Security Layer** - Permissions and filtering
12. **Approval System** - Modal-based approval workflow
13. **Persistence Layer** - LocalStorage with auto-save
14. **Data Flow Visualization** - Animated edges and particles
15. **Log System** - User and admin logs
16. **Getting Started Guide** - Step-by-step user guide
17. **Utility Nodes** - 10 logic/data nodes (JSON Extractor, If/Else, Filter, Merge, Stop, Error, Switch, Wait, Limit, Data Table)
18. **Responsive Header** - 64px fixed header with SVG play icon Run button
19. **Adaptive Watermark** - "AGENT ROUTER" background adjusts with sidebar toggle
20. **Sidebar Nodes Section** - Third sidebar section for utility/logic nodes

## Architecture

### Service Layer

- **Task System** - Task creation, assignment, execution, approval
- **Reporting System** - Hierarchy management, escalation, delegation
- **Communication Layer** - Message passing, broadcasting
- **Security Layer** - Permissions, validation, filtering
- **Approval System** - Approval workflow
- **Persistence Layer** - State saving and loading
- **Connection Validation** - Hierarchy validation with role-based rules
- **Utility Node Engine** - Logic/data processing nodes (JSON Extractor, If/Else, Filter, Merge, Stop, Error, Switch, Wait, Limit, Data Table)

### UI Layer

- **Node Canvas** - Main workflow canvas with SVG connections
- **Connection Points** - n8n-style input/output dots
- **Drag-to-Connect** - Bezier curve drawing
- **Error Modal** - Invalid connection feedback with suggestions
- **Approval Modal** - Task approval interface
- **Log Panel** - User and admin log views
- **Guide Modal** - Getting started instructions
- **Utility Node Palette** - Sidebar section with 10 draggable logic/data nodes
- **Adaptive Watermark** - "AGENT ROUTER" background text that adjusts with sidebar
- **Workflow Tabs** - Editor, Executions, Evaluation tab navigation

### Data Layer

- **LocalStorage** - Client-side persistence
- **Workflow State** - Runtime state management
- **Task System State** - Task tracking
- **Node Statuses** - Execution state
- **Hierarchy Map** - Reporting structure

## Troubleshooting

### Common Issues

**Issue: Connection line not appearing**
- **Solution**: Ensure SVG element has correct ID (svgConnections)
- Check that connection points are visible on nodes

**Issue: Invalid connection not showing error**
- **Solution**: Check agentId/agent_id property names
- Ensure role-based validation is working

**Issue: Alert sound not playing**
- **Solution**: Check browser audio support
- Ensure AudioContext is properly initialized

## Performance Considerations

- **Bezier Curve Calculation**: Control point offset limited to 150px
- **Connection Validation**: Role-based for performance
- **LocalStorage**: Used for fast client-side persistence
- **Auto-save**: 30 second interval to avoid excessive writes

## Security

- **Input Validation**: All user inputs are validated
- **Connection Rules**: Enforced at multiple levels
- **Permissions**: Model tier-based access control
- **Audit Trail**: All changes are logged
