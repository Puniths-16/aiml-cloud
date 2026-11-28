# Ruflo Harness Integration Rules

Whenever executing tasks in this workspace:

1. **Autonomous Harness Control**:
   - Leverage Ruflo's background daemon, swarm coordination, and memory engine to ensure tasks are completed accurately and completely according to user requirements.
   - For complex tasks, use `ruflo route` to identify agent roles and verify changes with `ruflo analyze`.

2. **Continuous Learning & Memory**:
   - Query project memory when context about past decisions or setup patterns is needed.
   - Record significant architectural milestones or fixes into memory so future tasks benefit from them.

3. **Combined Ponytail + Ruflo Execution**:
   - Write the leanest working code that completely fulfills requirements (Ponytail rule).
   - Use Ruflo to verify edge cases, review diffs, and ensure system-wide stability.
