"use client";

import type { UserProfile } from "../lib/models";

const formatInitials = (email?: string | null) => {
  if (!email) {
    return "?";
  }
  return email.charAt(0).toUpperCase();
};

type ChatSidebarProps = {
  users: UserProfile[];
  selectedUserId?: string | null;
  onSelect: (user: UserProfile) => void;
  onSignOut: () => Promise<void>;
  onRegenerateKeys: () => Promise<void>;
};

export const ChatSidebar = ({
  users,
  selectedUserId,
  onSelect,
  onSignOut,
  onRegenerateKeys,
}: ChatSidebarProps) => (
  <aside className="flex w-72 flex-col border-r border-zinc-200 bg-white/80 backdrop-blur">
    <div className="flex flex-col gap-2 p-4">
      <button
        type="button"
        onClick={onRegenerateKeys}
        className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-900 transition hover:bg-emerald-100"
      >
        Refresh Keys
      </button>
      <button
        type="button"
        onClick={onSignOut}
        className="rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
      >
        Sign Out
      </button>
    </div>
    <div className="px-4 pb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
      Contacts
    </div>
    <div className="flex-1 overflow-y-auto">
      {users.length === 0 ? (
        <p className="px-4 text-sm text-zinc-500">No other users yet.</p>
      ) : (
        <ul className="space-y-1 px-2 pb-4">
          {users.map((user) => (
            <li key={user.uid}>
              <button
                type="button"
                onClick={() => onSelect(user)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition ${
                  selectedUserId === user.uid
                    ? "bg-indigo-600 text-white shadow"
                    : "hover:bg-zinc-100"
                }`}
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700">
                  {formatInitials(user.email)}
                </div>
                <div>
                  <p className="text-sm font-medium">
                    {user.email ?? "Unknown user"}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {user.publicKey ? "RSA key ready" : "Missing key"}
                  </p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  </aside>
);
