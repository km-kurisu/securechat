"use client";

import { useEffect, useRef } from "react";
import type { DecryptedMessage, UserProfile } from "../lib/models";
import { ChatEmptyState } from "./ChatEmptyState";
import { DecryptingBanner } from "./DecryptingBanner";
import { MessageBubble } from "./MessageBubble";
import { MessageInput } from "./MessageInput";

const formatSubtitle = (email?: string | null) => email ?? "Unknown user";

type ChatWindowProps = {
  currentUserId?: string;
  selectedUser: UserProfile | null;
  messages: DecryptedMessage[];
  isDecrypting: boolean;
  isSending: boolean;
  uploading: boolean;
  downloadingMessageId: string | null;
  onSendMessage: (message: string) => Promise<void>;
  onSendFile: (params: { file: File }) => Promise<void>;
  onDownloadFile: (message: DecryptedMessage) => Promise<void>;
};

export const ChatWindow = ({
  currentUserId,
  selectedUser,
  messages,
  isDecrypting,
  isSending,
  uploading,
  downloadingMessageId,
  onSendMessage,
  onSendFile,
  onDownloadFile,
}: ChatWindowProps) => {
  const endOfMessagesRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (!selectedUser) {
    return <ChatEmptyState />;
  }

  return (
    <section className="flex flex-1 flex-col bg-linear-to-br from-zinc-50 to-white">
      <header className="border-b border-zinc-200 bg-white/90 px-6 py-4">
        <p className="text-sm font-medium text-zinc-500">Chatting with</p>
        <p className="text-lg font-semibold text-zinc-900">
          {formatSubtitle(selectedUser.email)}
        </p>
      </header>
      <DecryptingBanner isDecrypting={isDecrypting} />
      <div className="flex flex-1 flex-col space-y-3 overflow-y-auto px-6 py-4">
        {messages.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
            isOwn={message.senderId === currentUserId}
            downloading={downloadingMessageId === message.id}
            onDownloadFile={onDownloadFile}
          />
        ))}
        <div ref={endOfMessagesRef} />
      </div>
      <MessageInput
        disabled={isSending}
        uploading={uploading}
        onSend={(value) => onSendMessage(value)}
        onAttach={(file) => onSendFile({ file })}
      />
    </section>
  );
};
