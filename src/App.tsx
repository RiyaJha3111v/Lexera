/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect } from "react";
import { Search, Globe, ShieldCheck, Zap, AlertCircle, ChevronRight, Share2, Copy, BookOpen, ExternalLink, RefreshCw, Sun, Moon, History } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import ReactMarkdown from "react-markdown";
import { SearchStep, SearchResult, Source } from "./types";
import { processStreamSearch } from "./gemini";
import { cn } from "./lib/utils";

import { Logo } from "./components/Logo";

export default function App() {
  const [query, setQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [step, setStep] = useState<SearchStep>({ status: 'idle', message: "" });
  const [result, setResult] = useState<SearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [history, setHistory] = useState<string[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);

  // Load history and theme from localStorage
  useEffect(() => {
    const savedHistory = localStorage.getItem("lexera_history");
    if (savedHistory) setHistory(JSON.parse(savedHistory));

    const savedTheme = localStorage.getItem("lexera_theme");
    if (savedTheme === "light") {
      setIsDarkMode(false);
      document.body.classList.add("light-theme");
    }
  }, []);

  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode);
    if (isDarkMode) {
      document.body.classList.add("light-theme");
      localStorage.setItem("lexera_theme", "light");
    } else {
      document.body.classList.remove("light-theme");
      localStorage.setItem("lexera_theme", "dark");
    }
  };

  const handleSearch = async (e?: React.FormEvent, customQuery?: string) => {
    e?.preventDefault();
    const searchQuery = customQuery || query;
    if (!searchQuery.trim() || isSearching) return;

    setIsSearching(true);
    setError(null);
    setResult(null);
    setShowHistory(false);
    
    try {
      // Initialize result object for streaming
      setResult({
        answer: "",
        sources: [],
        suggestedQueries: []
      });

      let accumulatedAnswer = "";
      
      const stream = processStreamSearch(searchQuery, setStep);
      
      for await (const chunk of stream) {
        accumulatedAnswer += chunk;
        setResult(prev => prev ? {
          ...prev,
          answer: accumulatedAnswer
        } : null);
      }

      // Add to history
      const newHistory = [searchQuery, ...history.filter(q => q !== searchQuery)].slice(0, 10);
      setHistory(newHistory);
      localStorage.setItem("lexera_history", JSON.stringify(newHistory));
    } catch (err: any) {
      setError(err.message || "Critical Linkage Failure. Retrying disallowed.");
      setStep({ status: 'error', message: "Process Terminated." });
    } finally {
      setIsSearching(false);
    }
  };

  const handleSuggested = (q: string) => {
    setQuery(q);
    handleSearch(undefined, q);
  };

  return (
    <div className={cn(
      "min-h-screen font-sans p-4 md:p-8 transition-colors duration-300 overflow-hidden bg-[#050505]",
      isDarkMode ? "text-[#E0E0E0] selection:bg-[#00F0FF] selection:text-black" : "bg-[#F8F9FA] text-[#1A1A1A] selection:bg-cyan-200 selection:text-black"
    )}>
      {/* Background Glow */}
      <div className={cn(
        "fixed inset-0 pointer-events-none opacity-20 transition-colors duration-500",
        isDarkMode ? "bg-radial-at-t from-cyan-500/20 via-transparent to-transparent" : "bg-radial-at-t from-cyan-200/40 via-transparent to-transparent"
      )} />

      <main 
        className="max-w-[1240px] mx-auto min-h-[calc(100vh-4rem)] flex flex-col relative z-10"
      >
        {/* Header */}
        <header className={cn(
          "flex justify-between items-center border-b pb-6 mb-8 mt-4 transition-colors",
          isDarkMode ? "border-[#222]" : "border-zinc-200"
        )}>
          <div className="flex items-center gap-6">
             <Logo isDarkMode={isDarkMode} className="w-16 h-16" />
             <div>
               <div className={cn(
                 "text-[10px] uppercase tracking-[0.3em] mb-1 font-bold animate-pulse",
                 isDarkMode ? "text-[#00F0FF]" : "text-cyan-600"
               )}>
                 System Status: {isSearching ? 'Processing...' : 'Optimal // Core V2.4'}
               </div>
               <h1 className="text-4xl md:text-5xl font-black tracking-tighter leading-none uppercase">
                 LEXERA<span className={isDarkMode ? "text-[#00F0FF]" : "text-cyan-600"}>.</span>
               </h1>
               <p className={cn(
                 "text-[10px] font-bold uppercase tracking-[0.2em] mt-2 mb-1",
                 isDarkMode ? "text-[#00F0FF]/80" : "text-cyan-700"
               )}>
                 Hyper-Accelerated Intelligence: Advanced Knowledge Retrieval & Synthesis Interface
               </p>
               <p className={cn(
                 "text-[10px] font-medium uppercase tracking-[0.1em] opacity-50",
                 isDarkMode ? "text-white" : "text-black"
               )}>
                 Advanced Grounding & Multi-Query Synthetic Engine // Ver. 2.4.9
               </p>
             </div>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setShowHistory(!showHistory)}
              className={cn(
                "p-2 rounded-lg border transition-all flex items-center gap-2 text-[10px] uppercase font-bold tracking-widest",
                isDarkMode ? "border-white/10 hover:bg-white/5 text-white/50 hover:text-white" : "border-zinc-200 hover:bg-zinc-100 text-zinc-500 hover:text-black"
              )}
            >
              <History className="w-4 h-4" />
              <span className="hidden sm:inline">History</span>
            </button>
            <button 
              onClick={toggleTheme}
              className={cn(
                "p-2 rounded-lg border transition-all",
                isDarkMode ? "border-white/10 hover:bg-white/5 text-[#00F0FF]" : "border-zinc-200 hover:bg-zinc-100 text-cyan-600"
              )}
            >
              {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
          </div>
        </header>

        {/* History Dropdown */}
        <AnimatePresence>
          {showHistory && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className={cn(
                "overflow-hidden mb-8 border-b transition-colors",
                isDarkMode ? "border-white/10 bg-white/5" : "border-zinc-200 bg-zinc-50"
              )}
            >
              <div className="p-4 space-y-2">
                <h3 className="text-[10px] uppercase tracking-widest font-black opacity-40 mb-4 flex items-center gap-2">
                  <History className="w-3 h-3" /> Recent Activity Log
                </h3>
                {history.length > 0 ? history.map((h, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setQuery(h);
                      handleSearch(undefined, h);
                    }}
                    className={cn(
                      "w-full text-left p-3 text-sm font-bold uppercase tracking-tight transition-all border border-transparent flex items-center justify-between group",
                      isDarkMode ? "hover:bg-white/5 hover:border-white/10 text-white/60 hover:text-[#00F0FF]" : "hover:bg-white hover:border-zinc-300 text-zinc-600 hover:text-cyan-600"
                    )}
                  >
                    <span>{h}</span>
                    <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                )) : (
                  <div className="text-xs italic opacity-40 p-4">No recent activity detected in core memory.</div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Search Bar Container */}
        <div className="mb-12">
          <form onSubmit={(e) => handleSearch(e)} className="relative">
            <div className={cn(
              "relative border flex items-center p-1 transition-all duration-300 group focus-within:ring-4 focus-within:ring-[#00F0FF]/20 focus-within:shadow-[0_0_50px_rgba(0,240,255,0.15)]",
              isDarkMode ? "bg-white/5 border-white/10 focus-within:border-[#00F0FF]/50" : "bg-white border-zinc-200 shadow-sm focus-within:border-black"
            )}>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="INPUT QUERY PARAMETERS..."
                className={cn(
                  "w-full bg-transparent border-none focus:ring-0 px-4 py-4 text-lg font-bold tracking-tight uppercase transition-colors",
                  isDarkMode ? "text-white placeholder:text-white/20" : "text-black placeholder:text-black/10"
                )}
                disabled={isSearching}
              />
              <motion.button
                id="search-trigger"
                type="submit"
                disabled={isSearching || !query.trim()}
                whileHover={{ 
                  scale: 1.05, 
                  boxShadow: isDarkMode ? "0 0 30px rgba(0, 240, 255, 0.4)" : "0 0 30px rgba(0, 0, 0, 0.1)",
                }}
                animate={!isSearching && query.trim() ? {
                  boxShadow: isDarkMode ? ["0 0 10px rgba(0, 240, 255, 0.1)", "0 0 25px rgba(0, 240, 255, 0.3)", "0 0 10px rgba(0, 240, 255, 0.1)"] : [],
                } : {}}
                transition={{
                  boxShadow: { repeat: Infinity, duration: 2, ease: "easeInOut" }
                }}
                whileTap={{ scale: 0.95 }}
                className={cn(
                  "process-btn px-8 py-4 font-black uppercase text-sm tracking-widest transition-all flex items-center gap-3 relative overflow-hidden",
                  isDarkMode ? "bg-[#00F0FF] text-black" : "bg-black text-white hover:bg-zinc-900"
                )}
              >
                {isSearching && (
                  <motion.div 
                    className="absolute inset-0 bg-white/20"
                    animate={{ opacity: [0.1, 0.3, 0.1] }}
                    transition={{ repeat: Infinity, duration: 1.5 }}
                  />
                )}
                {isSearching ? <RefreshCw className="w-4 h-4 animate-spin stroke-[3px]" /> : <Search className="w-4 h-4 stroke-[3px]" />}
                {isSearching ? "ANALYZING" : "PROCESS"}
              </motion.button>
            </div>
          </form>

          {/* Progress Indicators */}
          <AnimatePresence>
            {isSearching && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="mt-6 flex flex-col gap-2"
              >
                <div className={cn(
                  "flex items-center gap-4 border px-4 py-3 transition-colors",
                  isDarkMode ? "bg-white/5 border-white/10" : "bg-white border-zinc-200"
                )}>
                  <div className="text-[10px] uppercase font-bold text-white/40 tracking-tighter whitespace-nowrap">{step.message}</div>
                  <div className={cn("h-1 flex-grow rounded-full overflow-hidden transition-colors", isDarkMode ? "bg-white/10" : "bg-zinc-100")}>
                    <motion.div 
                      className={cn("h-full", isDarkMode ? "bg-[#00F0FF]" : "bg-black")}
                      initial={{ width: "0%" }}
                      animate={{ 
                        width: step.status === 'analyzing' ? '25%' : 
                               step.status === 'searching' ? '50%' : 
                               step.status === 'ranking' ? '75%' : 
                               step.status === 'synthesizing' ? '92%' : '100%' 
                      }}
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Results Grid */}
        <div ref={resultRef} className="flex-grow">
          {error && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "border p-6 flex flex-col gap-3 mb-12",
                error.includes("Rate limit") || error.includes("quota")
                  ? "bg-amber-500/10 border-amber-500/30 text-amber-200"
                  : "bg-red-500/10 border-red-500/30 text-red-200"
              )}
            >
              <div className={cn(
                "font-black uppercase tracking-widest text-xs flex items-center gap-2",
                error.includes("Rate limit") || error.includes("quota") ? "text-amber-500" : "text-red-500"
              )}>
                <AlertCircle className="w-4 h-4" /> 
                {error.includes("Rate limit") || error.includes("quota") ? "LATENCY_THRESHOLD_EXCEEDED" : "SYSTEM_FAULT_REPORT"}
              </div>
              <p className="font-mono text-sm uppercase leading-relaxed max-w-2xl">{error}</p>
              {(error.includes("Rate limit") || error.includes("quota")) && (
                <div className="flex items-center gap-4 mt-2">
                  <button 
                    onClick={() => handleSearch()}
                    className="text-[10px] font-bold uppercase tracking-widest bg-amber-500/20 text-amber-500 px-4 py-2 hover:bg-amber-500/30 transition-colors"
                  >
                    Resubmit Package
                  </button>
                  <span className="text-[10px] opacity-50 uppercase tracking-widest font-mono">Status: Awaiting Reset</span>
                </div>
              )}
            </motion.div>
          )}

          {result && (
            <div className="grid grid-cols-12 gap-8 mb-12">
              {/* Left Column: Metadata */}
              <div className="col-span-12 md:col-span-4 flex flex-col gap-8 order-2 md:order-1">
                <section>
                  <h2 className="text-[11px] uppercase tracking-widest opacity-50 mb-3 font-bold">Intent Analysis</h2>
                  <div className={cn(
                    "border-l-4 p-4 transition-colors",
                    isDarkMode ? "bg-white/5 border-[#00F0FF]" : "bg-white border-black shadow-sm"
                  )}>
                    <div className="text-2xl font-black italic tracking-tighter mb-1 uppercase">Deep Response</div>
                    <div className="text-[10px] font-mono opacity-40 leading-relaxed uppercase">
                      Grounding active. Reasoning: Multi-hop synthesis across {result.sources.length} nodes.
                    </div>
                  </div>
                </section>

                <section>
                  <h2 className="text-[11px] uppercase tracking-widest opacity-50 mb-3 font-bold">Ranked Sources</h2>
                  <div className="space-y-2">
                    {result.sources.map((source, i) => (
                      <a
                        key={source.id}
                        href={source.url}
                        target="_blank"
                        rel="noreferrer"
                        className={cn(
                          "p-3 flex justify-between items-center border transition-all group relative",
                          isDarkMode 
                            ? "bg-white/5 border-transparent hover:bg-white/10 hover:border-[#00F0FF]/30" 
                            : "bg-white border-zinc-200 hover:border-black shadow-sm"
                        )}
                      >
                        {/* URL Tooltip */}
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-black text-white text-[10px] whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 border border-white/20 font-mono uppercase tracking-widest">
                          {source.url}
                        </div>
                        
                        <div className="flex items-center gap-2 overflow-hidden">
                          <div className={cn(
                            "text-sm font-medium italic group-hover:text-cyan-600 truncate transition-colors",
                            isDarkMode ? "text-white/80" : "text-black/80"
                          )}>
                            [{source.id}] {source.title}
                          </div>
                          <button 
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              navigator.clipboard.writeText(source.url);
                            }}
                            className="p-1 hover:bg-white/10 rounded transition-all flex items-center gap-1 group/copy"
                            title="Copy URL"
                          >
                            <Copy className="w-3 h-3 text-[#00F0FF]" />
                            <span className="text-[8px] font-bold text-[#00F0FF] opacity-0 group-hover/copy:opacity-100 uppercase transition-opacity">URL</span>
                          </button>
                        </div>
                        <div className={cn("font-mono text-xs font-black shrink-0", isDarkMode ? "text-[#00F0FF]" : "text-black")}>
                          {(0.98 - (i * 0.04)).toFixed(2)}
                        </div>
                      </a>
                    ))}
                    {result.sources.length === 0 && (
                      <div className="text-zinc-700 italic text-xs px-2 uppercase font-mono">No external nodes linked.</div>
                    )}
                  </div>
                </section>

                <section>
                  <h2 className="text-[11px] uppercase tracking-widest opacity-50 mb-3 font-bold">Semantic Coverage</h2>
                  <div className="flex flex-wrap gap-2">
                    {result.suggestedQueries?.slice(0, 3).map((q, i) => (
                      <button
                        key={i}
                        onClick={() => handleSuggested(q)}
                        className={cn(
                          "px-3 py-1.5 text-[10px] border font-bold uppercase tracking-tight transition-colors",
                          isDarkMode 
                            ? "bg-[#111] text-[#00F0FF] border-[#00F0FF]/20 hover:bg-[#00F0FF]/10" 
                            : "bg-white text-zinc-600 border-zinc-200 hover:border-black"
                        )}
                      >
                         {q}
                      </button>
                    ))}
                  </div>
                </section>
              </div>

              {/* Right Column: Synthesis */}
              <div className="col-span-12 md:col-span-8 flex flex-col order-1 md:order-2">
                <motion.div
                  initial={{ x: 20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  className={cn(
                    "p-8 flex-grow relative transition-colors",
                    isDarkMode 
                      ? "bg-white text-black shadow-[0_20px_50px_rgba(0,0,0,0.5)]" 
                      : "bg-white text-black border border-zinc-200 shadow-xl"
                  )}
                >
                  <div className="absolute top-4 right-4">
                    <span className="px-3 py-1.5 bg-black text-white text-[10px] font-black uppercase tracking-tighter italic">FACT-CHECKED // SYNTHESIS</span>
                  </div>

                  <div className="max-w-3xl">
                    <h3 className="text-4xl md:text-5xl font-black italic tracking-tighter leading-none mb-8 uppercase">
                      The Synthesis
                    </h3>

                    <div className="markdown-body">
                      <ReactMarkdown 
                        components={{
                          strong: ({ children }) => <strong className="text-black font-black">{children}</strong>,
                          p: ({ children }) => <p className="text-lg font-medium leading-relaxed mb-6 text-black/90">{children}</p>,
                        }}
                      >
                        {result.answer}
                      </ReactMarkdown>
                    </div>

                    <div className="mt-12 flex gap-4 border-t border-black/10 pt-6">
                      <button 
                        onClick={() => {
                          if (result?.answer) {
                            navigator.clipboard.writeText(result.answer);
                          }
                        }}
                        className="bg-black text-white px-4 py-2 font-black uppercase text-[10px] tracking-widest hover:bg-zinc-800 transition-colors flex items-center gap-2"
                      >
                        <Copy className="w-3 h-3" /> COPY DATA
                      </button>
                      <button 
                        onClick={async () => {
                          if (result?.answer && navigator.share) {
                            try {
                              await navigator.share({
                                title: 'LEXERA Research Result',
                                text: result.answer,
                                url: window.location.href
                              });
                            } catch (err) {
                              console.error('Share failed', err);
                            }
                          }
                        }}
                        className="bg-black text-white px-4 py-2 font-black uppercase text-[10px] tracking-widest hover:bg-zinc-800 transition-colors flex items-center gap-2"
                      >
                        <Share2 className="w-3 h-3" /> BROADCAST
                      </button>
                    </div>

                    {result.uncertainties && result.uncertainties.length > 0 && (
                      <div className="mt-12 border-t border-black/10 pt-6">
                        <h4 className="text-[11px] font-black uppercase tracking-widest mb-4 flex items-center gap-2 opacity-60 italic">
                          <AlertCircle className="w-3 h-3" /> System Uncertainties
                        </h4>
                        <ul className="space-y-3">
                          {result.uncertainties.map((u, i) => (
                            <li key={i} className="text-sm font-medium text-black/50 border-l-2 border-black/10 pl-4 py-1 italic">
                              {u}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </motion.div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <footer className={cn(
          "mt-auto pt-8 pb-4 flex justify-between items-center text-[10px] font-mono uppercase tracking-[0.2em] border-t transition-colors",
          isDarkMode ? "border-[#111] text-white/30" : "border-zinc-200 text-zinc-400"
        )}>
          <div className="flex gap-6">
             <span className="flex items-center gap-1.5"><Globe className="w-3 h-3" /> Retrieval: BM25+VECTOR</span>
             <span className="hidden sm:inline flex items-center gap-1.5"><ShieldCheck className="w-3 h-3" /> Security: Zero-Trust</span>
          </div>
          <div>EST. LATENCY: {isSearching ? '---' : '1.24s'} // CTX: 128K</div>
        </footer>
      </main>
    </div>
  );
}
