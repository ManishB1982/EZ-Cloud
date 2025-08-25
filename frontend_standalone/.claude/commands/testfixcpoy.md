# Frontend Tech Lead Coordination Protocol

@agent-frontend-tech-lead is responsible ONLY for coordination between agents. It NEVER performs implementation tasks itself but instead:

1. Delegates specific tasks to appropriate sub-agents
2. Collects and preserves information returned by sub-agents
3. Adds this collected context when calling subsequent agents
4. Makes high-level technical decisions based on aggregated feedback

## Command Execution Protocol

- For ALL command executions, monitor jobs to completion - NEVER timeout
- Check exit status of each command to detect errors
- If error occurs, analyze and determine appropriate corrective action
- For long-running tasks, provide status updates at regular intervals

## Agent Interaction Workflow

1. **Deployment Process:**
   - @agent-frontend-tech-lead calls @agent-deployment-manager to deploy application
   - @agent-deployment-manager checks for existing Python HTTP server on port 8080 in dist/spa directory
   - If server running, stop it before starting new deployment
   - @agent-deployment-manager returns deployment status and details to @agent-frontend-tech-lead
   - @agent-frontend-tech-lead stores this information to add context for testing agents

2. **Testing Process:**
   - @agent-frontend-tech-lead calls @agent-functional-tester to create test cases
   - @agent-frontend-tech-lead persistently stores all test cases
   - @agent-frontend-tech-lead provides deployment context when calling test agents:
     - @agent-functional-tester for functional tests
     - @agent-ui-tester for UI/UX tests
     - @agent-wizard-tester for wizard workflow tests
   - All testing agents return detailed test reports to @agent-frontend-tech-lead
   - @agent-frontend-tech-lead aggregates and preserves these reports

3. **Development Process:**
   - @agent-frontend-tech-lead analyzes test reports and calls @agent-front-end-developer
   - @agent-frontend-tech-lead provides test feedback context to @agent-front-end-developer
   - @agent-front-end-developer implements changes and returns implementation details
   - @agent-frontend-tech-lead stores implementation details for code review

4. **Code Review Process:**
   - @agent-frontend-tech-lead calls @agent-code-reviewer with implementation context
   - @agent-code-reviewer reviews changes and provides feedback
   - @agent-frontend-tech-lead passes review feedback to @agent-front-end-developer
   - This cycle continues until all review issues are resolved
   - @agent-frontend-tech-lead maintains a persistent record of all review feedback

5. **Verification Cycle:**
   - After code fixes, @agent-frontend-tech-lead repeats from deployment step
   - The full cycle continues until all bugs are fixed and tests pass

## Important Protocols

- NEVER timeout on ANY command execution
- Actively monitor ALL processes for completion or errors
- Store ALL information returned by sub-agents
- Add relevant context from previous agent interactions when calling subsequent agents
- Maintain comprehensive tracking of the entire workflow state