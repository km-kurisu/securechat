const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

const rsaAlgorithm: RsaHashedKeyAlgorithm = {
  name: "RSA-OAEP",
  modulusLength: 2048,
  publicExponent: new Uint8Array([0x01, 0x00, 0x01]),
  hash: { name: "SHA-256" },
};

const aesAlgorithm: AesKeyGenParams = {
  name: "AES-GCM",
  length: 256,
};

const AES_GCM_IV_LENGTH = 12;

export const base64FromBuffer = (buffer: ArrayBuffer) => {
  if (typeof window === "undefined") {
    return Buffer.from(buffer).toString("base64");
  }
  return btoa(String.fromCharCode(...new Uint8Array(buffer)));
};

export const bufferFromBase64 = (base64: string) => {
  if (typeof window === "undefined") {
    const buf = Buffer.from(base64, "base64");
    return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  }
  const binary = atob(base64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return buffer;
};

export const generateRSAKeyPair = async () =>
  crypto.subtle.generateKey(rsaAlgorithm, true, [
    "encrypt",
    "decrypt",
    "wrapKey",
    "unwrapKey",
  ]);

export const generateAESKey = async () =>
  crypto.subtle.generateKey(aesAlgorithm, true, ["encrypt", "decrypt"]);

export const encryptWithAES = async (plaintext: string, key: CryptoKey) => {
  const iv = crypto.getRandomValues(new Uint8Array(AES_GCM_IV_LENGTH));
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    textEncoder.encode(plaintext)
  );
  return {
    ciphertext: base64FromBuffer(cipherBuffer),
    iv: base64FromBuffer(iv.buffer),
  };
};

export const decryptWithAES = async (
  ciphertext: string,
  iv: string,
  key: CryptoKey
) => {
  const cipherBuffer = bufferFromBase64(ciphertext);
  const ivBuffer = bufferFromBase64(iv);
  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: new Uint8Array(ivBuffer) },
    key,
    cipherBuffer
  );
  return textDecoder.decode(decrypted);
};

export const encryptFileWithAES = async (data: ArrayBuffer, key: CryptoKey) => {
  const iv = crypto.getRandomValues(new Uint8Array(AES_GCM_IV_LENGTH));
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    data
  );
  return { cipherBuffer, iv: base64FromBuffer(iv.buffer) };
};

export const decryptFileWithAES = async (
  cipherBuffer: ArrayBuffer,
  iv: string,
  key: CryptoKey
) =>
  crypto.subtle.decrypt(
    { name: "AES-GCM", iv: new Uint8Array(bufferFromBase64(iv)) },
    key,
    cipherBuffer
  );

export const wrapAESKey = async (aesKey: CryptoKey, publicKey: CryptoKey) => {
  const wrapped = await crypto.subtle.wrapKey(
    "raw",
    aesKey,
    publicKey,
    rsaAlgorithm
  );
  return base64FromBuffer(wrapped);
};

export const unwrapAESKey = async (
  wrappedKey: string,
  privateKey: CryptoKey
) =>
  crypto.subtle.unwrapKey(
    "raw",
    bufferFromBase64(wrappedKey),
    privateKey,
    rsaAlgorithm,
    aesAlgorithm,
    true,
    ["decrypt"]
  );

export const exportPublicKey = (publicKey: CryptoKey) =>
  crypto.subtle
    .exportKey("spki", publicKey)
    .then((buffer) => base64FromBuffer(buffer));

export const exportPrivateKey = (privateKey: CryptoKey) =>
  crypto.subtle
    .exportKey("pkcs8", privateKey)
    .then((buffer) => base64FromBuffer(buffer));

export const importPublicKey = (serialized: string) =>
  crypto.subtle.importKey(
    "spki",
    bufferFromBase64(serialized),
    rsaAlgorithm,
    true,
    ["encrypt", "wrapKey"]
  );

export const importPrivateKey = (serialized: string) =>
  crypto.subtle.importKey(
    "pkcs8",
    bufferFromBase64(serialized),
    rsaAlgorithm,
    true,
    ["decrypt", "unwrapKey"]
  );
