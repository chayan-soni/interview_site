"use client";

import { useEffect, useState } from "react";
import { Message } from "@/lib/ai";
import { Loader2, CheckCircle2, TrendingUp, AlertTriangle, Lightbulb, MessageSquare } from "lucide-react";
import { useRouter } from "next/navigation";

interface EvaluationReport {
  score: number;
  strengths: string[];
  weaknesses: string[];
  feedback: string;
  suggestions: string[];
}

export default function ReportDisplay() {
  const [report, setReport] = useState<EvaluationReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    const generateReport = async () => {
      const storedMessages = localStorage.getItem("interview_conversation");
      const topic = localStorage.getItem("interview_topic") || "General Programming";

      if (!storedMessages) {
        setError("No interview data found.");
        setIsLoading(false);
        return;
      }

      const messages: Message[] = JSON.parse(storedMessages);

      try {
        const response = await fetch("/api/evaluate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ topic, messages }),
        });

        if (!response.ok) {
          throw new Error("Failed to generate evaluation");
        }

        const data = await response.json();
        setReport(data);
      } catch (err: unknown) {
        setError((err as Error).message || "An error occurred during evaluation.");
      } finally {
        setIsLoading(false);
      }
    };

    generateReport();
  }, []);

  if (isLoading) {
    return (
      <div className="w-full max-w-4xl mx-auto flex flex-col items-center justify-center p-12 min-h-[60vh]">
        <div className="relative">
          <div className="w-24 h-24 border-4 border-indigo-200 dark:border-indigo-900 rounded-full"></div>
          <div className="w-24 h-24 border-4 border-indigo-600 dark:border-indigo-500 rounded-full border-t-transparent animate-spin absolute top-0 left-0"></div>
          <Loader2 className="w-8 h-8 text-indigo-600 dark:text-indigo-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse" />
        </div>
        <h2 className="mt-8 text-2xl font-semibold text-slate-800 dark:text-slate-200">
          Analyzing your interview...
        </h2>
        <p className="text-slate-500 dark:text-slate-400 mt-2 text-center max-w-md">
          Our AI is evaluating your technical knowledge, communication skills, and problem-solving approach.
        </p>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="w-full max-w-2xl mx-auto text-center p-8 glass-card border-red-200 bg-red-50 dark:bg-red-900/10">
        <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-red-700 dark:text-red-400 mb-2">Evaluation Failed</h2>
        <p className="text-red-600 dark:text-red-300 mb-6">{error}</p>
        <button
          onClick={() => router.push("/")}
          className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-full font-medium transition-colors"
        >
          Return Home
        </button>
      </div>
    );
  }

  const getScoreColor = (score: number) => {
    if (score >= 8) return "text-emerald-500";
    if (score >= 5) return "text-amber-500";
    return "text-red-500";
  };

  return (
    <div className="w-full max-w-5xl mx-auto p-4 md:p-8 animate-fade-in space-y-8 pb-16">
      <div className="text-center mb-12">
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4 text-slate-900 dark:text-white">
          Interview <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 to-purple-600">Evaluation Report</span>
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Score Card */}
        <div className="md:col-span-1 flex flex-col items-center justify-center p-8 glass-card bg-gradient-to-b from-white to-slate-50 dark:from-slate-900 dark:to-slate-800 text-center">
          <h3 className="text-lg font-medium text-slate-500 dark:text-slate-400 mb-4">Overall Score</h3>
          <div className="relative flex items-center justify-center">
            {/* SVG Circle for Score */}
            <svg className="w-32 h-32 transform -rotate-90">
              <circle
                cx="64"
                cy="64"
                r="60"
                stroke="currentColor"
                strokeWidth="8"
                fill="transparent"
                className="text-slate-200 dark:text-slate-700"
              />
              <circle
                cx="64"
                cy="64"
                r="60"
                stroke="currentColor"
                strokeWidth="8"
                fill="transparent"
                strokeDasharray={60 * 2 * Math.PI}
                strokeDashoffset={60 * 2 * Math.PI - (report.score / 10) * (60 * 2 * Math.PI)}
                className={`transition-all duration-1000 ease-out ${getScoreColor(report.score)}`}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center text-4xl font-bold text-slate-800 dark:text-slate-100">
              {report.score}<span className="text-xl text-slate-400">/10</span>
            </div>
          </div>
        </div>

        {/* Feedback Summary */}
        <div className="md:col-span-2 p-8 glass-card flex flex-col justify-center">
          <div className="flex items-center gap-3 mb-4">
            <MessageSquare className="w-6 h-6 text-indigo-500" />
            <h3 className="text-xl font-bold text-slate-800 dark:text-white">Overall Feedback</h3>
          </div>
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-lg">
            {report.feedback}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Strengths */}
        <div className="p-8 glass-card border-l-4 border-l-emerald-500">
          <div className="flex items-center gap-3 mb-6">
            <CheckCircle2 className="w-6 h-6 text-emerald-500" />
            <h3 className="text-xl font-bold text-slate-800 dark:text-white">Strengths</h3>
          </div>
          <ul className="space-y-4">
            {report.strengths.map((str, idx) => (
              <li key={idx} className="flex items-start gap-3 text-slate-600 dark:text-slate-300">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-2 shrink-0" />
                <span>{str}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Weaknesses */}
        <div className="p-8 glass-card border-l-4 border-l-amber-500">
          <div className="flex items-center gap-3 mb-6">
            <TrendingUp className="w-6 h-6 text-amber-500" />
            <h3 className="text-xl font-bold text-slate-800 dark:text-white">Areas for Improvement</h3>
          </div>
          <ul className="space-y-4">
            {report.weaknesses.map((weak, idx) => (
              <li key={idx} className="flex items-start gap-3 text-slate-600 dark:text-slate-300">
                <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-2 shrink-0" />
                <span>{weak}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Suggestions */}
      <div className="p-8 glass-card border-l-4 border-l-blue-500">
        <div className="flex items-center gap-3 mb-6">
          <Lightbulb className="w-6 h-6 text-blue-500 mt-1" />
          <h3 className="text-xl font-bold text-slate-800 dark:text-white">Actionable Suggestions</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {report.suggestions.map((sug, idx) => (
            <div key={idx} className="p-4 rounded-xl bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800/50 flex">
               <span className="text-blue-500 font-bold mr-3">{idx + 1}.</span>
               <p className="text-slate-700 dark:text-slate-300">{sug}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-center pt-8">
        <button
          onClick={() => router.push("/")}
          className="px-8 py-4 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-full font-bold shadow-xl transition-transform hover:scale-105"
        >
          Take Another Interview
        </button>
      </div>

    </div>
  );
}
