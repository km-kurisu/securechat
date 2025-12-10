"use client";

import type { DecryptedMessage } from "../lib/models";

const formatTime = (date: Date | null) =>
  date?.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) ??
  "";

const formatFileSize = (size?: number) => {
  if (!size) {
    return "0 B";
  }
  if (size < 1024) {
    return `${size} B`;
  }
  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }
  return `${(size / 1024 ** 2).toFixed(2)} MB`;
};

type MessageBubbleProps = {
  message: DecryptedMessage;
  isOwn: boolean;
  onDownloadFile: (message: DecryptedMessage) => Promise<void>;
  downloading: boolean;
};

export const MessageBubble = ({
  message,
  isOwn,
  onDownloadFile,
  downloading,
}: MessageBubbleProps) => {
  const bubbleBase = isOwn
    ? "bg-indigo-600 text-white"
    : "bg-zinc-100 text-zinc-800";

  return (
    <div className={`flex flex-col ${isOwn ? "items-end" : "items-start"}`}>
      <div className={`max-w-lg rounded-2xl px-4 py-3 shadow-sm ${bubbleBase}`}>
        {message.type === "text" ? (
          <p className="text-sm leading-relaxed">
            {message.text ?? "Unable to decrypt message"}
          </p>
        ) : (
          <div className="space-y-2">
            <p className="text-sm font-semibold">{message.fileMetadata?.fileName}</p>
            <p className="text-xs opacity-75">
              {formatFileSize(message.fileMetadata?.fileSize)}
            </p>
            <button
              type="button"
              disabled={downloading || !message.wrappedKey}
              onClick={() => onDownloadFile(message)}
              className={`w-full rounded-xl border px-3 py-2 text-sm font-medium transition ${
                isOwn
                  ? "border-white/40 bg-white/10 hover:bg-white/20"
                  : "border-zinc-300 bg-white hover:bg-zinc-50"
              } ${downloading ? "opacity-60" : ""}`}
            >
              {downloading
                ? "Decrypting file..."
                : message.wrappedKey
                ? "Download encrypted file"
                : "Missing key"}
            </button>
          </div>
        )}
      </div>
      <span className="mt-1 text-xs text-zinc-400">{formatTime(message.createdAt)}</span>
    </div>
  );
};
