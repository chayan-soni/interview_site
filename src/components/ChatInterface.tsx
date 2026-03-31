"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Message } from "@/lib/ai";
import { Mic, MicOff, Send, Loader2, CheckCircle2, User, Volume2, AlertCircle } from "lucide-react";
import { useRouter } from "next/navigation";

// Extend window for Web Speech API
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

interface ChatInterfaceProps {
  topic: string;
}

const MAX_QUESTIONS = 5;

export default function ChatInterface({ topic }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [questionCount, setQuestionCount] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [recognitionError, setRecognitionError] = useState("");
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const router = useRouter();

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Setup Web Speech APIs
  useEffect(() => {
    if (typeof window !== "undefined") {
      synthRef.current = window.speechSynthesis;
      
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = true;
        recognitionRef.current.interimResults = true;
        recognitionRef.current.lang = "en-US";
        
        recognitionRef.current.onresult = (event: any) => {
          let currentTranscript = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
            currentTranscript += event.results[i][0].transcript;
          }
          setInput((prev) => prev ? prev + " " + currentTranscript : currentTranscript);
        };

        recognitionRef.current.onerror = (event: any) => {
          console.error("Speech recognition error", event.error);
          setRecognitionError(event.error === 'not-allowed' ? "Microphone access denied" : "Error capturing audio");
          setIsListening(false);
        };
        
        recognitionRef.current.onend = () => {
          setIsListening(false);
        };
      } else {
        setRecognitionError("Speech recognition not supported in this browser.");
      }
    }
    
    // Cleanup
    return () => {
      if (synthRef.current) synthRef.current.cancel();
      if (recognitionRef.current) recognitionRef.current.stop();
    };
  }, []);

  const speakText = useCallback((text: string) => {
    if (!synthRef.current) return;
    synthRef.current.cancel(); // Stop any current speech
    
    // Strip markdown formatting like ** or ## for reading aloud
    const cleanText = text.replace(/\\*\\*/g, "").replace(/#/g, "");
    
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    
    // Try to find a good English voice
    const voices = synthRef.current.getVoices();
    const preferredVoice = voices.find(v => v.lang.includes('en-US') && v.name.includes('Google')) || voices[0];
    if (preferredVoice) utterance.voice = preferredVoice;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    synthRef.current.speak(utterance);
  }, []);

  // Initial greeting/question
  useEffect(() => {
    if (!topic || messages.length > 0) return;
    
    const fetchFirstQuestion = async () => {
      setIsLoading(true);
      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ topic, messages: [] }),
        });
        const data = await response.json();
        if (data.reply) {
          setMessages([{ role: "assistant", content: data.reply }]);
          setQuestionCount(1);
          speakText(data.reply);
        }
      } catch (error) {
        console.error("Failed to start interview", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchFirstQuestion();
  }, [topic, speakText, messages.length]); // Added messages.length to prevent strict mode double firing

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      if (synthRef.current) synthRef.current.cancel(); // Stop AI talking if user interrupts
      setInput(""); // clear input before new recording
      setRecognitionError("");
      try {
        recognitionRef.current?.start();
        setIsListening(true);
      } catch (e) {
        console.error("Failed to start recognition", e);
      }
    }
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    }

    const userMsg: Message = { role: "user", content: input };
    const newMessages = [...messages, userMsg];
    
    setMessages(newMessages);
    setInput("");
    setIsLoading(true);

    if (questionCount >= MAX_QUESTIONS) {
      setIsFinished(true);
      setIsLoading(false);
      speakText("Thank you! The interview is now complete. Generating your evaluation report.");
      return;
    }

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, messages: newMessages }),
      });
      const data = await response.json();
      
      if (data.reply) {
        setMessages([...newMessages, { role: "assistant", content: data.reply }]);
        setQuestionCount((prev) => prev + 1);
        speakText(data.reply);
      }
    } catch (error) {
      console.error("Failed to send message", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFinish = () => {
    if (synthRef.current) synthRef.current.cancel();
    localStorage.setItem("interview_conversation", JSON.stringify(messages));
    localStorage.setItem("interview_topic", topic);
    router.push("/report");
  };

  const currentAssistantMessage = [...messages].reverse().find(m => m.role === 'assistant');

  return (
    <div className="w-full max-w-6xl mx-auto h-[88vh] grid grid-cols-1 lg:grid-cols-12 gap-6 p-4">
      {/* LEFT PANE: Interviewer Avatar & Status (Udemy Style Focus Area) */}
      <div className="col-span-1 lg:col-span-4 flex flex-col gap-4">
        <div className="glass-card flex-1 flex flex-col items-center justify-center p-8 relative overflow-hidden bg-slate-900 dark:bg-slate-950 border-slate-800 rounded-3xl shrink-0 min-h-[400px]">
          {/* Animated Background for Avatar */}
          <div className="absolute inset-0 opacity-20">
            <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-indigo-500 rounded-full mix-blend-screen filter blur-[80px] transition-all duration-1000 \${isSpeaking ? 'scale-150 animate-pulse' : 'scale-100'}`} />
          </div>

          <div className="z-10 flex flex-col items-center text-center">
            <div className={`w-32 h-32 rounded-full border-4 flex items-center justify-center bg-slate-800 shadow-2xl transition-all duration-300 \${isSpeaking ? 'border-indigo-500 shadow-indigo-500/50 scale-105' : 'border-slate-700'}`}>
              <Volume2 className={`w-12 h-12 \${isSpeaking ? 'text-indigo-400 animate-pulse' : 'text-slate-500'}`} />
            </div>
            
            <h2 className="text-2xl font-bold mt-6 text-white tracking-tight">AI Interviewer</h2>
            
            <div className="mt-4 flex flex-col items-center justify-center h-8">
               {isLoading ? (
                  <span className="text-indigo-400 font-medium flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" /> Thinking...
                  </span>
               ) : isSpeaking ? (
                  <span className="text-emerald-400 font-medium animate-pulse">Speaking...</span>
               ) : (
                  <span className="text-slate-400 font-medium">Listening</span>
               )}
            </div>
          </div>
        </div>

        {/* Progress Card */}
        <div className="glass-card p-6 bg-white dark:bg-slate-900 shrink-0">
           <div className="flex justify-between items-center mb-2">
             <span className="font-semibold text-slate-700 dark:text-slate-200">Interview Progress</span>
             <span className="text-sm font-medium text-indigo-500">{questionCount}/{MAX_QUESTIONS}</span>
           </div>
           <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
             <div 
               className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 transition-all duration-700 ease-out" 
               style={{ width: `${Math.min((questionCount / MAX_QUESTIONS) * 100, 100)}%` }} 
             />
           </div>
        </div>
      </div>

      {/* RIGHT PANE: Transcript & Voice Controls */}
      <div className="col-span-1 lg:col-span-8 flex flex-col h-full glass-card bg-white/80 dark:bg-slate-900/80 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-2xl">
        
        {/* Current Focus Question Header */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 bg-indigo-50/50 dark:bg-slate-800/50">
           <h3 className="text-sm uppercase tracking-wider font-bold text-indigo-500 mb-2">Current Context ({topic})</h3>
           <p className="text-lg font-medium text-slate-800 dark:text-slate-100 leading-relaxed">
             {currentAssistantMessage ? currentAssistantMessage.content : "Setting up your interview..."}
           </p>
        </div>

        {/* Transcript History */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/50 dark:bg-slate-950/20">
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 border-b border-slate-200 dark:border-slate-800 pb-2">Conversation Transcript</h4>
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
               <span className="text-[10px] font-bold text-slate-400 uppercase mb-1 px-2">{msg.role === 'user' ? 'You' : 'Interviewer'}</span>
               <div className={`px-4 py-3 rounded-2xl max-w-[85%] text-[15px] ${
                 msg.role === 'user' 
                   ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-900 dark:text-emerald-100 rounded-tr-sm' 
                   : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 shadow-sm rounded-tl-sm border border-slate-100 dark:border-slate-700'
               }`}>
                 {msg.content}
               </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Voice Controls / Input Area */}
        <div className="p-6 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
          {isFinished ? (
            <div className="flex flex-col items-center justify-center py-4 animate-fade-in text-center">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mb-3" />
              <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Interview Concluded</h3>
              <p className="text-slate-500 mb-6">Excellent work. We are ready to compile your performance report.</p>
              <button
                onClick={handleFinish}
                className="px-8 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full font-bold shadow-lg shadow-indigo-500/30 transition-all hover:scale-105"
              >
                View Detailed Evaluation
              </button>
            </div>
          ) : (
            <div className="flex flex-col">
              {recognitionError && (
                <div className="mb-3 px-4 py-2 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg text-sm flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" /> {recognitionError}
                </div>
              )}
              
              <div className="flex items-center gap-4">
                {/* Visual Audio Wave placeholder for user talking */}
                <div className="flex-1 relative">
                  <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={isListening ? "Listening to your response..." : "Type your answer or click the microphone to speak..."}
                    disabled={isLoading || messages.length === 0}
                    className={`w-full p-4 pl-4 pr-12 min-h-[80px] max-h-[160px] resize-none bg-slate-50 dark:bg-slate-800 border-2 rounded-2xl focus:outline-none transition-all shadow-sm disabled:opacity-50 ${isListening ? 'border-emerald-400 bg-emerald-50/30 dark:bg-emerald-900/10' : 'border-slate-200 dark:border-slate-700 focus:border-indigo-500'}`}
                  />
                  {isListening && (
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-1">
                       <span className="w-1.5 h-6 bg-emerald-500 rounded-full animate-bounce" style={{animationDelay: '0ms'}}></span>
                       <span className="w-1.5 h-8 bg-emerald-500 rounded-full animate-bounce" style={{animationDelay: '150ms'}}></span>
                       <span className="w-1.5 h-5 bg-emerald-500 rounded-full animate-bounce" style={{animationDelay: '300ms'}}></span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={toggleListening}
                    disabled={isLoading || messages.length === 0}
                    className={`p-4 rounded-full flex items-center justify-center transition-all shadow-lg ${
                      isListening 
                        ? 'bg-red-500 hover:bg-red-600 text-white shadow-red-500/40 animate-pulse' 
                        : 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/40 hover:scale-105'
                    } disabled:opacity-50 disabled:hover:scale-100 disabled:shadow-none`}
                    title={isListening ? "Stop Recording" : "Start Recording"}
                  >
                    {isListening ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                  </button>

                  <button
                    type="button"
                    onClick={handleSend}
                    disabled={(!input.trim() && !isListening) || isLoading || messages.length === 0}
                    className="p-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full flex items-center justify-center transition-all shadow-lg shadow-indigo-500/40 hover:scale-105 disabled:opacity-50 disabled:hover:scale-100 disabled:shadow-none"
                    title="Submit Answer"
                  >
                    {isLoading && messages.length > 0 ? (
                      <Loader2 className="w-6 h-6 animate-spin" />
                    ) : (
                      <Send className="w-6 h-6" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
