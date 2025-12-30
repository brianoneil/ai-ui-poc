# Agent Decision Tree: AI Usage Guide

## Overview
`agent-decision-tree` is a routing and orchestration engine that delegates tasks to specific AI models based on **complexity**. It allows for cost optimization (simple tasks -> cheap models) and high-reasoning capabilities (complex tasks -> smart models).

## Core API

### 1. Initialization
Configuration requires defining `providers` (AI backends) and `routing` (complexity -> provider mapping).

```typescript
import { AgentDecisionTree, OpenAICompatibleProvider } from 'agent-decision-tree';

// 1. Setup Provider (Universal)
const provider = new OpenAICompatibleProvider('openai', { apiKey: '...' });

// 2. Setup Tree
const adt = new AgentDecisionTree({
  providers: { 'main': provider },
  routing: {
    'simple': { providerId: 'main', model: 'gpt-4o-mini' },
    'medium': { providerId: 'main', model: 'gpt-4o' },
    'complex': { providerId: 'main', model: 'gpt-4o' },
    'thinking': { providerId: 'main', model: 'o1-preview' },
    'decide': { providerId: 'main', model: 'gpt-4o-mini' } // Used for auto-classification
  },
  memory: myMemoryStore, // Optional: implements MemoryStore
  autoLearn: true // Optional: enables auto-saving facts to memory
});
```

### 2. Task Execution
The primary method is `execute(task)`.

```typescript
const result = await adt.execute({
  id: 'unique-id',
  name: 'Task Name',
  description: 'Instructions for the agent',
  complexity: 'simple', // 'simple' | 'medium' | 'complex' | 'thinking' | 'decide'
  context: { ...keyValues },
  outputFormat: 'json', // Optional: 'text' (default) | 'json'
  tools: [ ...toolDefinitions ] // Optional: Array of tools
});

console.log(result.content); // The AI response
```

### 3. Complexity Levels
*   **simple**: Fast, cheap models. Use for formatting, basic extraction, simple chat.
*   **medium**: Standard models. Use for drafting content, code generation.
*   **complex**: High-intelligence models. Use for analysis, nuanced decisions.
*   **thinking**: Reasoning models (e.g., o1). Use for planning, math, logic puzzles.
*   **decide**: Special level. The agent analyzes the task and *self-assigns* one of the above levels.

## Advanced Features

### Memory & Auto-Learning
If `memory` and `autoLearn` are enabled, the system automatically:
1.  **Retrieves** relevant facts before execution (injected into System Prompt).
2.  **Analyzes** the interaction after execution.
3.  **Saves** new facts (e.g., "User prefers dark mode") to the store.

### Universal Provider
Use `OpenAICompatibleProvider` for almost any backend (OpenAI, OpenRouter, Ollama, LM Studio).

```typescript
const local = new OpenAICompatibleProvider('local', { baseUrl: 'http://localhost:11434/v1' });
```
