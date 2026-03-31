import ReportDisplay from "@/components/ReportDisplay";

export default function ReportPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 md:p-8 relative overflow-hidden bg-slate-50 dark:bg-slate-950">
      {/* Decorative Blob */}
      <div className="absolute top-10 right-10 w-96 h-96 bg-emerald-300 dark:bg-emerald-900 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob" />
      <div className="absolute -bottom-20 left-20 w-96 h-96 bg-blue-300 dark:bg-blue-900 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000" />
      
      <div className="z-10 w-full flex justify-center mt-12">
        <ReportDisplay />
      </div>
    </main>
  );
}
