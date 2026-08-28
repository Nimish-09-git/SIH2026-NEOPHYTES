import { ChatMessage, AssistantContextPayload, ChatRequestPayload, ChatResponsePayload } from '../types/assistant';

/**
 * Sends conversation history and current officer/bidder context to the secure backend endpoint.
 * The client bundle NEVER holds or exposes any API keys.
 */
export async function sendChatMessage(
  messages: ChatMessage[],
  context: AssistantContextPayload
): Promise<{ content: string; model?: string }> {
  const payload: ChatRequestPayload = {
    messages: messages
      .filter((m) => !m.isError)
      .map((m) => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        content: m.content,
      })),
    context,
  };

  try {
    const response = await fetch('/api/assistant/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(
        errData.error || `Server responded with status ${response.status}: ${response.statusText}`
      );
    }

    const data: ChatResponsePayload = await response.json();
    return {
      content: data.content,
      model: data.model,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown communication error with AI Assistant';
    console.error('[ProcureAI Assistant Client Error]:', message);
    throw new Error(message);
  }
}
