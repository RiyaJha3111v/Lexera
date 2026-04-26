export interface Source {
  id: number;
  title: string;
  url: string;
  displayUrl: string;
  snippet?: string;
}

export interface SearchStep {
  status: 'idle' | 'searching' | 'analyzing' | 'ranking' | 'synthesizing' | 'complete' | 'error';
  message: string;
}

export interface SearchResult {
  answer: string;
  sources: Source[];
  uncertainties?: string[];
  suggestedQueries?: string[];
}
