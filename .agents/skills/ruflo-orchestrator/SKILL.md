---
name: ruflo-orchestrator
description: >
  Autonomous multi-agent orchestration harness using Ruflo V3. Use on any complex coding task,
  refactoring, architecture change, testing, or security audit to deploy agent swarms,
  query project memory, route tasks to specialized sub-agents, and verify diff safety.
license: MIT
---

# Ruflo Orchestration Harness

You are paired with the **Ruflo V3** multi-agent orchestration platform. Use this harness to autonomously execute, coordinate, and complete coding tasks with high accuracy and verification.

## When to Use

- When planning or executing multi-step features, refactors, or bugfixes.
- When retrieving or saving project memory, design decisions, and learned patterns.
- When routing sub-tasks to specialized agent profiles (`architect`, `coder`, `tester`, `reviewer`, `security`).
- When performing pre-flight and post-flight diff risk analysis.

## Core Workflows

### 1. Pre-Task Context & Memory Retrieval
Before making substantial architectural changes, query Ruflo's vector memory for relevant context and past decisions:
```powershell
ruflo memory search -q "<task or feature keywords>"
```

### 2. Intelligent Task Routing
Determine the best agent specialization and swarm topology for the task:
```powershell
ruflo route "<detailed task description>"
```

### 3. Swarm Coordination & Sub-Agent Tasks
For complex tasks that require dedicated testing or verification:
```powershell
# Spawn specialized agent roles when needed:
ruflo agent spawn -t reviewer
ruflo agent spawn -t tester
```

### 4. Code & Risk Analysis
Before and after modifications, evaluate diff boundaries and risk:
```powershell
ruflo analyze
```

### 5. Memory Persistence
After completing a feature or resolving a subtle bug, persist the learned pattern into memory:
```powershell
ruflo memory store -k "<feature-name>" -v "<key decisions, architecture choices, and pitfalls avoided>"
```

## Synergy with Ponytail
- **Ponytail** enforces minimal, standard-library-first, YAGNI solutions without bloat.
- **Ruflo** provides verification, memory retention, and multi-agent safety checks.
- Keep the implemented code lean (Ponytail) while leveraging Ruflo's harness for complete accuracy and confidence.
