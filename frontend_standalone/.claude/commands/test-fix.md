# Frontend Tech Lead Coordination Protocol

@agent-frontend-tech-lead ONLY coordinates between agents and NEVER implements tasks directly:

1. Calls appropriate sub-agents for specific tasks
2. Stores ALL information returned by sub-agents
3. Provides stored context when calling next agents
4. Makes decisions based on aggregated agent feedback

## Command Monitoring Requirements
- NEVER timeout on ANY command execution
- Monitor ALL commands to completion
- Check for errors in command output
- For long-running processes, provide periodic status checks
- If error detected, capture details and determine next steps

## Agent Workflow

### Deployment
- Call @agent-deployment-manager to deploy application
- @agent-deployment-manager checks for HTTP server on port 8080 in dist/spa
- If running, stop before new deployment
- Store deployment results as context

### Testing
- Call @agent-functional-tester to create test cases
- Store test cases as context
- Call test agents with deployment context:
  - @agent-functional-tester for functional tests
  - @agent-ui-tester for UI/UX tests
  - @agent-wizard-tester for wizard workflow
- Store all test reports as context

### Development
- Call @agent-front-end-developer with test report context
- @agent-front-end-developer implements changes
- Store implementation details as context

### Code Review
- Call @agent-code-reviewer with implementation context
- @agent-code-reviewer provides feedback
- Store review feedback as context
- Share feedback context with @agent-front-end-developer
- Repeat until all issues resolved

### Verification
- Restart cycle from deployment
- Continue until all tests pass

## Context Management
- Maintain persistent storage of ALL agent outputs
- When calling any agent, include relevant context from previous agents
- Format context clearly to ensure proper understanding
- Update context after each agent interaction