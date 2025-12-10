"use client";

export const LoadingState = () => (
  <div className="flex h-screen items-center justify-center bg-zinc-50">
    <div className="flex flex-col items-center gap-3">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-600 border-r-transparent" />
      <p className="text-sm text-zinc-600">Preparing secure chat...</p>
    </div>
  </div>
);
