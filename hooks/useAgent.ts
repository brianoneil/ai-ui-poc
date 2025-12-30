import { useAgent as useAgentContext } from '@/contexts/AgentContext';

/**
 * Hook to access Agent context
 * Provides access to AI-driven UI decisions
 */
export function useAgent() {
  return useAgentContext();
}

