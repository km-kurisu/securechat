"use client";

import { type ChangeEvent, type FormEvent, useRef, useState } from "react";

type MessageInputProps = {
  disabled?: boolean;
  uploading?: boolean;
  onSend: (message: string) => Promise<void>;
  onAttach: (file: File) => Promise<void>;
};

export const MessageInput = ({
  disabled,
  uploading,
  onSend,
  onAttach,
}: MessageInputProps) => {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!value.trim()) {
      setError("Enter a message");
      return;
    }
    setError(null);
    try {
      await onSend(value.trim());
      setValue("");
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    try {
      await onAttach(file);
    } catch (err) {
      setError((err as Error).message);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex items-center gap-3 border-t border-zinc-200 bg-white/90 p-4"
    >
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="rounded-xl border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
        disabled={disabled || uploading}
      >
        {uploading ? "Encrypting..." : "Attach"}
      </button>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
      />
      <div className="flex-1">
        <input
          type="text"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Write an encrypted message"
          className="w-full rounded-2xl border border-zinc-200 bg-white px-4 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          disabled={disabled}
        />
        {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
      </div>
      <button
        type="submit"
        disabled={disabled}
        className="rounded-2xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
      >
        Send
      </button>
    </form>
  );
};
