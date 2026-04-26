import { SearchResult, SearchStep, Source } from "./types";

export async function* processStreamSearch(
  query: string,
  onStepChange: (step: SearchStep) => void
): AsyncGenerator<string, void, unknown> {
  try {
    onStepChange({ status: 'analyzing', message: 'Connecting to Lexera Core Stream...' });
    
    const response = await fetch(`/api/stream?query=${encodeURIComponent(query)}`);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const reader = response.body?.getReader();
    const decoder = new TextDecoder();
    
    if (!reader) throw new Error("Stream reader not available");

    onStepChange({ status: 'synthesizing', message: "Synthesizing Stream..." });
    
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      
      const chunk = decoder.decode(value, { stream: true });
      if (chunk.startsWith("Error:")) {
        throw new Error(chunk);
      }
      yield chunk;
    }

    onStepChange({ status: 'complete', message: 'System Status: Optimal' });

  } catch (error: any) {
    console.error("Stream search error:", error);
    onStepChange({ status: 'error', message: error.message || 'Stream processing failed.' });
    throw error;
  }
}

export async function processSearch(
  query: string,
  onStepChange: (step: SearchStep) => void
): Promise<SearchResult> {
  try {
    onStepChange({ status: 'analyzing', message: 'Analyzing query intent...' });
    
    const response = await fetch('/api/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query })
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || `HTTP error! status: ${response.status}`);
    }

    onStepChange({ status: 'complete', message: 'System Status: Optimal' });
    return await response.json();

  } catch (error: any) {
    console.error("Search error:", error);
    onStepChange({ status: 'error', message: error.message || 'Processing failed.' });
    throw error;
  }
}
