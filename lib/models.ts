export type MessageType = "text" | "file";

export type UserProfile = {
  uid: string;
  email: string | null;
  publicKey?: string | null;
};

export type StoredMessage = {
  id: string;
  chatId: string;
  senderId: string;
  recipientId: string;
  ciphertext?: string | null;
  iv?: string | null;
  wrappedKeys?: Record<string, string> | null;
  createdAt?: string | null;
  type: MessageType;
  fileMetadata?: {
    storagePath: string;
    fileName: string;
    fileSize: number;
    mimeType: string;
    iv: string;
  } | null;
};

export type DecryptedMessage = {
  id: string;
  senderId: string;
  recipientId: string;
  createdAt: Date | null;
  type: MessageType;
  text?: string;
  fileMetadata?: StoredMessage["fileMetadata"];
  wrappedKey?: string;
};

export const buildChatId = (a: string, b: string) =>
  [a, b].sort().join("__");
