"use client";

export const ChatEmptyState = () => (
  <div className="flex h-full flex-1 flex-col items-center justify-center gap-3 text-center text-zinc-500">
    <div className="rounded-full bg-indigo-50 px-4 py-1 text-sm font-medium text-indigo-700">
      Choose a contact to begin
    </div>
    <p className="max-w-sm text-base">
      Conversations are encrypted end-to-end. Select someone from the sidebar to
      bootstrap keys and start talking.
    </p>
  </div>
);
