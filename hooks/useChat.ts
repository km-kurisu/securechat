"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase, STORAGE_BUCKET } from "../lib/supabase";
import {
  DecryptedMessage,
  StoredMessage,
  UserProfile,
  buildChatId,
} from "../lib/models";
import {
  decryptFileWithAES,
  decryptWithAES,
  encryptFileWithAES,
  encryptWithAES,
  generateAESKey,
  importPublicKey,
  unwrapAESKey,
  wrapAESKey,
} from "../lib/crypto";

const parseTimestamp = (value?: string | null) =>
  value ? new Date(value) : null;

const LAST_CHAT_KEY_PREFIX = "secure-chat-last-chat-";

type MessageRow = {
  id: number;
  chat_id: string;
  sender_id: string;
  recipient_id: string;
  ciphertext?: string | null;
  iv?: string | null;
  wrapped_keys?: Record<string, string> | null;
  created_at?: string | null;
  type: string;
  file_metadata?: StoredMessage["fileMetadata"] | null;
};

type UseChatArgs = {
  currentUserId?: string;
  privateKey: CryptoKey | null;
  publicKey: CryptoKey | null;
};

type SendFilePayload = {
  file: File;
};

export const useChat = ({
  currentUserId,
  privateKey,
  publicKey,
}: UseChatArgs) => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [messages, setMessages] = useState<DecryptedMessage[]>([]);
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [downloadingMessageId, setDownloadingMessageId] = useState<string | null>(
    null
  );
  const recipientKeyCache = useRef(new Map<string, CryptoKey>());
  const selectedUserId = selectedUser?.uid ?? null;

  useEffect(() => {
    if (!currentUserId) {
      setSelectedUser(null);
      recipientKeyCache.current.clear();
    }
  }, [currentUserId]);

  const persistSelectedUserId = useCallback(
    (uid: string | null) => {
      if (typeof window === "undefined" || !currentUserId) {
        return;
      }
      const storageKey = `${LAST_CHAT_KEY_PREFIX}${currentUserId}`;
      if (uid) {
        localStorage.setItem(storageKey, uid);
      } else {
        localStorage.removeItem(storageKey);
      }
    },
    [currentUserId]
  );

  const loadRecipientKey = useCallback(async (uid: string) => {
    if (recipientKeyCache.current.has(uid)) {
      return recipientKeyCache.current.get(uid)!;
    }
    const { data, error } = await supabase
      .from("profiles")
      .select("public_key")
      .eq("id", uid)
      .maybeSingle();
    if (error) {
      throw error;
    }
    const serialized = data?.public_key as string | undefined;
    if (!serialized) {
      throw new Error("Recipient public key not found");
    }
    const key = await importPublicKey(serialized);
    recipientKeyCache.current.set(uid, key);
    return key;
  }, []);

  useEffect(() => {
    if (!currentUserId) {
      setUsers([]);
      return undefined;
    }
    let isMounted = true;

    const fetchUsers = async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id,email,public_key")
        .neq("id", currentUserId);
      if (error) {
        console.error("Failed to load contacts", error);
        return;
      }
      if (isMounted) {
        const mapped: UserProfile[] = data.map((row) => ({
          uid: row.id,
          email: row.email,
          publicKey: row.public_key,
        }));
        setUsers(mapped);
      }
    };

    fetchUsers();

    const channel = supabase
      .channel(`profiles-list-${currentUserId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "profiles" },
        fetchUsers
      )
      .subscribe();

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
    };
  }, [currentUserId]);

  useEffect(() => {
    if (typeof window === "undefined" || !currentUserId || !users.length) {
      return;
    }
    const storageKey = `${LAST_CHAT_KEY_PREFIX}${currentUserId}`;
    const savedId = localStorage.getItem(storageKey);
    const preferredId = savedId ?? users[0]?.uid;
    if (!preferredId || preferredId === selectedUserId) {
      return;
    }
    const candidate = users.find((user) => user.uid === preferredId);
    if (candidate) {
      setSelectedUser(candidate);
      persistSelectedUserId(candidate.uid);
    }
  }, [currentUserId, persistSelectedUserId, selectedUserId, users]);

  useEffect(() => {
    if (!currentUserId || !privateKey || !selectedUserId) {
      setMessages([]);
      return undefined;
    }
    const chatId = buildChatId(currentUserId, selectedUserId);
    let cancelled = false;

    const mapRowsToMessages = async (rows: MessageRow[]) => {
      const results: DecryptedMessage[] = [];
      for (const row of rows) {
        const stored: StoredMessage = {
          id: String(row.id),
          chatId: row.chat_id,
          senderId: row.sender_id,
          recipientId: row.recipient_id,
          ciphertext: row.ciphertext ?? undefined,
          iv: row.iv ?? undefined,
          wrappedKeys: row.wrapped_keys ?? undefined,
          createdAt: row.created_at ?? undefined,
          type: row.type as StoredMessage["type"],
          fileMetadata: row.file_metadata ?? undefined,
        };
        const wrappedKey = stored.wrappedKeys?.[currentUserId];
        let text: string | undefined;
        if (
          stored.type === "text" &&
          wrappedKey &&
          stored.ciphertext &&
          stored.iv
        ) {
          try {
            const aesKey = await unwrapAESKey(wrappedKey, privateKey);
            text = await decryptWithAES(stored.ciphertext, stored.iv, aesKey);
          } catch (error) {
            text = "Unable to decrypt message";
            console.error("Message decryption failed", error);
          }
        }
        results.push({
          id: stored.id,
          senderId: stored.senderId,
          recipientId: stored.recipientId,
          createdAt: parseTimestamp(stored.createdAt),
          type: stored.type,
          text,
          fileMetadata: stored.fileMetadata,
          wrappedKey,
        });
      }
      return results;
    };

    const hydrateMessages = async () => {
      setIsDecrypting(true);
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .eq("chat_id", chatId)
        .order("created_at", { ascending: true });
      if (error) {
        console.error("Failed to load messages", error);
        if (!cancelled) {
          setIsDecrypting(false);
        }
        return;
      }
      const decrypted = await mapRowsToMessages(data ?? []);
      if (!cancelled) {
        setMessages(decrypted);
        setIsDecrypting(false);
      }
    };

    hydrateMessages();

    const channel = supabase
      .channel(`messages-${chatId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "messages",
          filter: `chat_id=eq.${chatId}`,
        },
        hydrateMessages
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [currentUserId, privateKey, selectedUserId]);

  const sendMessage = useCallback(
    async (content: string) => {
      if (!content.trim()) {
        return;
      }
      if (!currentUserId || !selectedUserId || !publicKey) {
        throw new Error("Missing sender state");
      }
      setIsSending(true);
      try {
        const chatId = buildChatId(currentUserId, selectedUserId);
        const aesKey = await generateAESKey();
        const { ciphertext, iv } = await encryptWithAES(content, aesKey);
        const recipientPublicKey = await loadRecipientKey(selectedUserId);
        const [senderWrapped, recipientWrapped] = await Promise.all([
          wrapAESKey(aesKey, publicKey),
          wrapAESKey(aesKey, recipientPublicKey),
        ]);
        const { error } = await supabase.from("messages").insert({
          chat_id: chatId,
          sender_id: currentUserId,
          recipient_id: selectedUserId,
          ciphertext,
          iv,
          type: "text",
          wrapped_keys: {
            [currentUserId]: senderWrapped,
            [selectedUserId]: recipientWrapped,
          },
        });
        if (error) {
          throw error;
        }
      } finally {
        setIsSending(false);
      }
    },
    [currentUserId, loadRecipientKey, publicKey, selectedUserId]
  );

  const sendFile = useCallback(
    async ({ file }: SendFilePayload) => {
      if (!currentUserId || !selectedUserId || !publicKey) {
        throw new Error("Missing sender state");
      }
      setUploading(true);
      try {
        const chatId = buildChatId(currentUserId, selectedUserId);
        const fileBuffer = await file.arrayBuffer();
        const aesKey = await generateAESKey();
        const { cipherBuffer, iv } = await encryptFileWithAES(
          fileBuffer,
          aesKey
        );
        const storagePath = `chats/${chatId}/${Date.now()}-${file.name}.enc`;
        const { error: uploadError } = await supabase.storage
          .from(STORAGE_BUCKET)
          .upload(storagePath, new Uint8Array(cipherBuffer), {
            contentType: "application/octet-stream",
          });
        if (uploadError) {
          throw uploadError;
        }
        const recipientPublicKey = await loadRecipientKey(selectedUserId);
        const [senderWrapped, recipientWrapped] = await Promise.all([
          wrapAESKey(aesKey, publicKey),
          wrapAESKey(aesKey, recipientPublicKey),
        ]);
        const { error } = await supabase.from("messages").insert({
          chat_id: chatId,
          sender_id: currentUserId,
          recipient_id: selectedUserId,
          type: "file",
          wrapped_keys: {
            [currentUserId]: senderWrapped,
            [selectedUserId]: recipientWrapped,
          },
          file_metadata: {
            storagePath,
            fileName: file.name,
            fileSize: file.size,
            mimeType: file.type || "application/octet-stream",
            iv,
          },
        });
        if (error) {
          throw error;
        }
      } finally {
        setUploading(false);
      }
    },
    [currentUserId, loadRecipientKey, publicKey, selectedUserId]
  );

  const downloadFile = useCallback(
    async (message: DecryptedMessage) => {
      if (!currentUserId || !privateKey || !message.wrappedKey) {
        throw new Error("Missing decryption state");
      }
      if (!message.fileMetadata) {
        return;
      }
      setDownloadingMessageId(message.id);
      try {
        const aesKey = await unwrapAESKey(message.wrappedKey, privateKey);
        const { data, error } = await supabase.storage
          .from(STORAGE_BUCKET)
          .download(message.fileMetadata.storagePath);
        if (error || !data) {
          throw error ?? new Error("Unable to download file");
        }
        const cipherBuffer = await data.arrayBuffer();
        const decryptedBuffer = await decryptFileWithAES(
          cipherBuffer,
          message.fileMetadata.iv,
          aesKey
        );
        const blob = new Blob([decryptedBuffer], {
          type: message.fileMetadata.mimeType,
        });
        const downloadUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = downloadUrl;
        link.download = message.fileMetadata.fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(downloadUrl);
      } catch (error) {
        console.error("Failed to decrypt attachment", error);
      } finally {
        setDownloadingMessageId(null);
      }
    },
    [currentUserId, privateKey]
  );

  const state = useMemo(
    () => ({
      users,
      selectedUser,
      messages,
      isDecrypting,
      isSending,
      uploading,
      downloadingMessageId,
    }),
    [
      users,
      selectedUser,
      messages,
      isDecrypting,
      isSending,
      uploading,
      downloadingMessageId,
    ]
  );

  const selectUser = useCallback(
    (user: UserProfile) => {
      if (user.uid === selectedUserId) {
        return;
      }
      setSelectedUser(user);
      persistSelectedUserId(user.uid);
    },
    [persistSelectedUserId, selectedUserId]
  );

  return {
    ...state,
    selectUser,
    sendMessage,
    sendFile,
    downloadFile,
  };
};
