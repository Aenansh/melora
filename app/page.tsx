'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Upload, FileText, FileImage, FileAudio, FileVideo, Loader2, Trophy, ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import Markdown from 'react-markdown';
import clsx from 'clsx';
import { generateResponse, judgeResponses } from '@/lib/llm';
import { DEFAULT_MODELS, ModelConfig } from '@/lib/models';
import { ModelManager } from '@/components/ModelManager';

type FileData = {
  data: string;
  mimeType: string;
  name: string;
};

type GeneratedResponse = {
  modelId: string;
  modelName: string;
  text: string;
};

type Judgment = {
  judgeModelId: string;
  judgeModelName: string;
  reasoning: string;
  vote: number; // 1 to N
};

export default function Home() {
  const [prompt, setPrompt] = useState('');
  const [file, setFile] = useState<FileData | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [isJudging, setIsJudging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [responses, setResponses] = useState<GeneratedResponse[]>([]);
  const [judgments, setJudgments] = useState<Judgment[]>([]);
  const [winnerIndex, setWinnerIndex] = useState<number | null>(null);

  const [customModels, setCustomModels] = useState<ModelConfig[]>([]);
  const [hasApiKey, setHasApiKey] = useState(true);

  useEffect(() => {
    const checkApiKey = async () => {
      if (typeof window !== 'undefined' && (window as any).aistudio) {
        try {
          const hasKey = await (window as any).aistudio.hasSelectedApiKey();
          setHasApiKey(hasKey);
        } catch (e) {
          console.error("Failed to check API key", e);
        }
      }
    };
    checkApiKey();

    const stored = localStorage.getItem('customModels');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setCustomModels(parsed);
        }
      } catch (e) {
        console.error('Failed to parse custom models', e);
      }
    }
  }, []);

  const handleSelectApiKey = async () => {
    if (typeof window !== 'undefined' && (window as any).aistudio) {
      try {
        await (window as any).aistudio.openSelectKey();
        setHasApiKey(true); // Assume success to mitigate race condition
      } catch (e) {
        console.error("Failed to open API key dialog", e);
      }
    }
  };

  const activeModels = [...DEFAULT_MODELS, ...customModels];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64String = (event.target?.result as string).split(',')[1];
      setFile({
        data: base64String,
        mimeType: selectedFile.type,
        name: selectedFile.name,
      });
    };
    reader.readAsDataURL(selectedFile);
  };

  const removeFile = () => {
    setFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleGenerateAndJudge = async () => {
    if (!prompt && !file) {
      setError('Please provide a text prompt or attach a file.');
      return;
    }

    setError(null);
    setResponses([]);
    setJudgments([]);
    setWinnerIndex(null);
    setIsGenerating(true);

    try {
      // Step 1: Generate responses
      const generatedResponses: GeneratedResponse[] = [];
      const generatePromises = activeModels.map(async (model) => {
        const text = await generateResponse(model, prompt, file || undefined);
        return {
          modelId: model.id,
          modelName: model.name,
          text: text || 'No response generated.',
        };
      });

      const results = await Promise.all(generatePromises);
      setResponses(results);
      setIsGenerating(false);
      setIsJudging(true);

      // Step 2: Judge responses
      const judgePromises = activeModels.map(async (model) => {
        const judgment = await judgeResponses(model, prompt, results, file || undefined);
        return {
          judgeModelId: model.id,
          judgeModelName: model.name,
          reasoning: judgment.reasoning,
          vote: judgment.vote,
        };
      });

      const judgeResults = await Promise.all(judgePromises);
      setJudgments(judgeResults);

      // Step 3: Tally votes
      const voteCounts = new Array(activeModels.length).fill(0);
      judgeResults.forEach((j) => {
        const voteIndex = j.vote - 1;
        if (voteIndex >= 0 && voteIndex < activeModels.length) {
          voteCounts[voteIndex]++;
        }
      });

      // Find winner (handle ties by picking the first one with max votes)
      const maxVotes = Math.max(...voteCounts);
      const winningIdx = voteCounts.indexOf(maxVotes);
      setWinnerIndex(winningIdx);

    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An error occurred during generation or judging.');
    } finally {
      setIsGenerating(false);
      setIsJudging(false);
    }
  };

  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith('image/')) return <FileImage className="w-5 h-5" />;
    if (mimeType.startsWith('audio/')) return <FileAudio className="w-5 h-5" />;
    if (mimeType.startsWith('video/')) return <FileVideo className="w-5 h-5" />;
    return <FileText className="w-5 h-5" />;
  };

  if (!hasApiKey) {
    return (
      <div className="min-h-screen bg-neutral-50 flex flex-col items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-sm border border-neutral-200 p-8 max-w-md w-full text-center">
          <h2 className="text-2xl font-bold text-neutral-900 mb-4">API Key Required</h2>
          <p className="text-neutral-600 mb-6">
            To use the Gemini models, you need to select a valid API key from a paid Google Cloud project.
            <br /><br />
            <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline">
              Learn more about billing
            </a>
          </p>
          <button
            onClick={handleSelectApiKey}
            className="w-full inline-flex justify-center items-center px-4 py-3 border border-transparent text-sm font-medium rounded-xl text-white bg-indigo-600 hover:bg-indigo-700 transition-colors"
          >
            Select API Key
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 font-sans selection:bg-indigo-100 selection:text-indigo-900">
      <main className="max-w-5xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
        
        {/* Header Section */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold tracking-tight text-neutral-950 sm:text-5xl mb-4">
            LLM Jury
          </h1>
          <p className="text-lg text-neutral-600 max-w-2xl mx-auto mb-6">
            Submit a prompt or file. Multiple AI models will generate their own responses, 
            then act as an impartial jury to vote on the best one.
          </p>
          <div className="flex justify-center">
            <ModelManager customModels={customModels} setCustomModels={setCustomModels} />
          </div>
        </div>

        {/* Input Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-neutral-200 p-6 mb-8">
          <div className="space-y-4">
            <div>
              <label htmlFor="prompt" className="block text-sm font-medium text-neutral-700 mb-2">
                Your Prompt
              </label>
              <textarea
                id="prompt"
                rows={4}
                className="block w-full rounded-xl border-neutral-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-4 bg-neutral-50 border outline-none transition-colors"
                placeholder="Ask a question, request a summary, or describe what you want the models to do..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                disabled={isGenerating || isJudging}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">
                Attachment (Optional)
              </label>
              <div className="flex items-center gap-4">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  className="hidden"
                  accept="image/*,audio/*,video/*,.pdf,.txt"
                  disabled={isGenerating || isJudging}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isGenerating || isJudging}
                  className="inline-flex items-center px-4 py-2 border border-neutral-300 shadow-sm text-sm font-medium rounded-xl text-neutral-700 bg-white hover:bg-neutral-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 transition-colors"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Upload File
                </button>
                
                {file && (
                  <div className="flex items-center gap-2 bg-neutral-100 px-3 py-1.5 rounded-lg text-sm text-neutral-700">
                    {getFileIcon(file.mimeType)}
                    <span className="truncate max-w-[200px]">{file.name}</span>
                    <button
                      onClick={removeFile}
                      className="ml-2 text-neutral-400 hover:text-red-500 transition-colors"
                      disabled={isGenerating || isJudging}
                    >
                      <XCircle className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {error && (
              <div className="p-4 bg-red-50 text-red-700 rounded-xl text-sm border border-red-100">
                {error}
              </div>
            )}

            <div className="pt-4 border-t border-neutral-100">
              <button
                onClick={handleGenerateAndJudge}
                disabled={isGenerating || isJudging || (!prompt && !file)}
                className="w-full sm:w-auto inline-flex justify-center items-center px-6 py-3 border border-transparent text-base font-medium rounded-xl text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Generating Responses...
                  </>
                ) : isJudging ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Jury is Deliberating...
                  </>
                ) : (
                  <>
                    Generate & Judge
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Results Section */}
        <AnimatePresence mode="wait">
          {winnerIndex !== null && responses.length > 0 && judgments.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-12"
            >
              {/* Winner Section */}
              <div className="bg-white rounded-3xl shadow-md border border-emerald-100 overflow-hidden relative">
                <div className="absolute top-0 left-0 w-full h-2 bg-emerald-500" />
                <div className="p-8">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="bg-emerald-100 p-3 rounded-full text-emerald-600">
                      <Trophy className="w-6 h-6" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-neutral-900">The Winning Response</h2>
                      <p className="text-emerald-700 font-medium">
                        Generated by {responses[winnerIndex].modelName}
                      </p>
                    </div>
                  </div>
                  
                  <div className="prose prose-neutral max-w-none bg-neutral-50 p-6 rounded-2xl border border-neutral-100">
                    <Markdown>{responses[winnerIndex].text}</Markdown>
                  </div>
                </div>
              </div>

              {/* Jury Breakdown */}
              <div>
                <h3 className="text-xl font-bold text-neutral-900 mb-6 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-indigo-500" />
                  Jury Breakdown
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {judgments.map((judgment, idx) => {
                    const votedFor = responses[judgment.vote - 1]?.modelName || 'Unknown';
                    const isWinnerVote = (judgment.vote - 1) === winnerIndex;
                    
                    return (
                      <div key={idx} className="bg-white rounded-2xl shadow-sm border border-neutral-200 p-6 flex flex-col h-full">
                        <div className="mb-4 pb-4 border-b border-neutral-100">
                          <div className="text-sm text-neutral-500 uppercase tracking-wider font-semibold mb-1">Judge</div>
                          <div className="font-bold text-lg text-neutral-900">{judgment.judgeModelName}</div>
                        </div>
                        
                        <div className="mb-4">
                          <div className="text-sm text-neutral-500 uppercase tracking-wider font-semibold mb-1">Voted For</div>
                          <div className={clsx(
                            "inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium",
                            isWinnerVote ? "bg-emerald-100 text-emerald-800" : "bg-indigo-100 text-indigo-800"
                          )}>
                            {votedFor}
                          </div>
                        </div>

                        <div className="flex-grow">
                          <div className="text-sm text-neutral-500 uppercase tracking-wider font-semibold mb-2">Reasoning</div>
                          <p className="text-sm text-neutral-700 leading-relaxed">
                            {judgment.reasoning}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* All Responses Accordion (Optional, but good for transparency) */}
              <div>
                <h3 className="text-xl font-bold text-neutral-900 mb-6">All Generated Responses</h3>
                <div className="space-y-4">
                  {responses.map((response, idx) => (
                    <details key={idx} className="group bg-white rounded-2xl shadow-sm border border-neutral-200 overflow-hidden">
                      <summary className="flex items-center justify-between p-6 cursor-pointer bg-white hover:bg-neutral-50 transition-colors">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-600 font-bold text-sm">
                            {idx + 1}
                          </div>
                          <span className="font-semibold text-neutral-900">{response.modelName}</span>
                          {idx === winnerIndex && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                              Winner
                            </span>
                          )}
                        </div>
                        <span className="text-neutral-400 group-open:rotate-180 transition-transform">
                          <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                          </svg>
                        </span>
                      </summary>
                      <div className="p-6 border-t border-neutral-100 bg-neutral-50">
                        <div className="prose prose-sm prose-neutral max-w-none">
                          <Markdown>{response.text}</Markdown>
                        </div>
                      </div>
                    </details>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
