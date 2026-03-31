"use client";

import { useState } from "react";
import { Code2, MonitorPlay, Database, Layout, Server, BrainCircuit } from "lucide-react";
import { useRouter } from "next/navigation";

const TOPICS = [
  { id: "dsa", title: "Data Structures & Algos", icon: BrainCircuit, color: "text-purple-500", bg: "bg-purple-100 dark:bg-purple-500/10" },
  { id: "webdev", title: "Full Stack Web Dev", icon: MonitorPlay, color: "text-blue-500", bg: "bg-blue-100 dark:bg-blue-500/10" },
  { id: "dbms", title: "Database Systems", icon: Database, color: "text-emerald-500", bg: "bg-emerald-100 dark:bg-emerald-500/10" },
  { id: "react", title: "React & Next.js", icon: Layout, color: "text-sky-500", bg: "bg-sky-100 dark:bg-sky-500/10" },
  { id: "node", title: "Node.js & Backend", icon: Server, color: "text-green-500", bg: "bg-green-100 dark:bg-green-500/10" },
  { id: "sysdesign", title: "System Design", icon: Code2, color: "text-rose-500", bg: "bg-rose-100 dark:bg-rose-500/10" },
];

export default function TopicSelection() {
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const router = useRouter();

  const handleStart = () => {
    if (!selectedTopic) return;
    const topicTitle = TOPICS.find((t) => t.id === selectedTopic)?.title;
    // We can pass the topic title as a query param
    router.push(`/interview?topic=${encodeURIComponent(topicTitle || "General Programming")}`);
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-6 animate-fade-in">
      <div className="text-center mb-12">
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
          Nail your next <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-500">Technical Interview</span>
        </h1>
        <p className="text-lg text-slate-600 dark:text-slate-400">
          Select a topic to start a realistic AI-powered mock interview.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 mt-8 lg:grid-cols-3 gap-6 mb-10">
        {TOPICS.map((topic) => {
          const isSelected = selectedTopic === topic.id;
          return (
            <button
              key={topic.id}
              onClick={() => setSelectedTopic(topic.id)}
              className={`relative flex flex-col items-center p-8 rounded-2xl border-2 transition-all duration-300 group
                ${isSelected 
                  ? "border-blue-500 bg-blue-50/50 dark:bg-blue-900/20 shadow-xl shadow-blue-500/10 scale-105" 
                  : "border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 hover:border-blue-300 hover:shadow-lg hover:scale-105"
                }
                backdrop-blur-sm
              `}
            >
              <div className={`p-4 rounded-xl mb-4 transition-transform group-hover:scale-110 ${topic.bg}`}>
                <topic.icon className={`w-8 h-8 ${topic.color}`} />
              </div>
              <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
                {topic.title}
              </h3>
              
              {isSelected && (
                <div className="absolute top-4 right-4 text-blue-500 animate-bounce">
                  <div className="w-3 h-3 rounded-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.8)]" />
                </div>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex justify-center">
        <button
          onClick={handleStart}
          disabled={!selectedTopic}
          className={`flex items-center gap-2 px-8 py-4 rounded-full font-semibold text-lg transition-all duration-300 transform
            ${selectedTopic 
              ? "bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-500/30 hover:shadow-xl hover:-translate-y-1 hover:shadow-blue-500/40" 
              : "bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed"
            }
          `}
        >
          Start Mock Interview
        </button>
      </div>
    </div>
  );
}
