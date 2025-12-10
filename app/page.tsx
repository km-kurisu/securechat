"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ChatSidebar } from "../components/ChatSidebar";
import { ChatWindow } from "../components/ChatWindow";
import { LoadingState } from "../components/LoadingState";
import { useAuth } from "../hooks/useAuth";
import { useChat } from "../hooks/useChat";

export default function Home() {
  const router = useRouter();
  const {
    user,
    loading,
    privateKey,
    publicKey,
    regenerateKeys,
    signOutUser,
  } = useAuth();

  const chat = useChat({
    currentUserId: user?.id,
    privateKey,
    publicKey,
  });

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, router, user]);

  if (loading || !user || !privateKey || !publicKey) {
    return <LoadingState />;
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-zinc-50">
      <ChatSidebar
        users={chat.users}
        selectedUserId={chat.selectedUser?.uid}
        onSelect={chat.selectUser}
        onSignOut={signOutUser}
        onRegenerateKeys={regenerateKeys}
      />
      <ChatWindow
        currentUserId={user.id}
        selectedUser={chat.selectedUser}
        messages={chat.messages}
        isDecrypting={chat.isDecrypting}
        isSending={chat.isSending}
        uploading={chat.uploading}
        downloadingMessageId={chat.downloadingMessageId}
        onSendMessage={chat.sendMessage}
        onSendFile={chat.sendFile}
        onDownloadFile={chat.downloadFile}
      />
    </div>
  );
}
