import type { AIProvider, ChatMessage, ProviderOptions, ProviderResponse } from 'agent-decision-tree';

interface OpenRouterConfig {
  apiKey: string;
  baseUrl?: string;
}

/**
 * OpenRouter Provider for Agent Decision Tree
 * Implements AIProvider interface to work with OpenRouter API
 */
export class OpenRouterProvider implements AIProvider {
  id: string;
  private apiKey: string;
  private baseUrl: string;

  constructor(id: string, config: OpenRouterConfig) {
    this.id = id;
    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl || 'https://openrouter.ai/api/v1';
  }

  async executeTask(
    model: string,
    messages: ChatMessage[],
    options?: ProviderOptions
  ): Promise<ProviderResponse> {
    try {
      // Build request body
      const requestBody: any = {
        model,
        messages,
        temperature: options?.temperature || 0.7,
        max_tokens: options?.maxTokens || 1000,
      };

      // Add response_format if specified (must be an object for OpenAI API)
      if (options?.responseFormat) {
        if (options.responseFormat === 'json') {
          requestBody.response_format = { type: 'json_object' };
        }
      }

      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
          'HTTP-Referer': 'https://ai-ui.app', // Optional: for OpenRouter analytics
          'X-Title': 'AI UI Weather App', // Optional: for OpenRouter analytics
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          `OpenRouter API error: ${response.status} ${response.statusText} - ${JSON.stringify(errorData)}`
        );
      }

      const data = await response.json();

      return {
        content: data.choices[0]?.message?.content || '',
        usage: {
          promptTokens: data.usage?.prompt_tokens || 0,
          completionTokens: data.usage?.completion_tokens || 0,
          totalTokens: data.usage?.total_tokens || 0,
        },
      };
    } catch (error) {
      console.error('OpenRouter provider error:', error);
      throw error;
    }
  }
}

