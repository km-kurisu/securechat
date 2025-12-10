"use client";

import {
  PropsWithChildren,
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";
import {
  exportPrivateKey,
  exportPublicKey,
  generateRSAKeyPair,
  importPrivateKey,
  importPublicKey,
} from "../lib/crypto";

const PRIVATE_KEY_PREFIX = "secure-chat-private-key-";

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  privateKey: CryptoKey | null;
  publicKey: CryptoKey | null;
  regenerateKeys: () => Promise<void>;
  signOutUser: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined
);

const persistPrivateKey = async (uid: string, key: CryptoKey) => {
  const serialized = await exportPrivateKey(key);
  localStorage.setItem(`${PRIVATE_KEY_PREFIX}${uid}`, serialized);
};

const loadPrivateKey = async (uid: string) => {
  const serialized = localStorage.getItem(`${PRIVATE_KEY_PREFIX}${uid}`);
  if (!serialized) {
    return null;
  }
  try {
    return await importPrivateKey(serialized);
  } catch (error) {
    console.warn("Failed to import stored private key, regenerating", error);
    localStorage.removeItem(`${PRIVATE_KEY_PREFIX}${uid}`);
    return null;
  }
};

const ensureUserProfile = async (user: User, publicKey: string) => {
  const { error } = await supabase.from("profiles").upsert(
    {
      id: user.id,
      email: user.email,
      public_key: publicKey,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" }
  );
  if (error) {
    throw error;
  }
};

export const AuthProvider = ({ children }: PropsWithChildren) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [privateKey, setPrivateKey] = useState<CryptoKey | null>(null);
  const [publicKey, setPublicKey] = useState<CryptoKey | null>(null);
  const hasCompletedInitialLoad = useRef(false);

  const bootstrapKeys = useCallback(async (currentUser: User) => {
    if (typeof window === "undefined") {
      return;
    }

    const { data: profile, error } = await supabase
      .from("profiles")
      .select("public_key")
      .eq("id", currentUser.id)
      .maybeSingle();
    if (error) {
      console.error("Failed to load Supabase profile", error);
    }
    const remotePublicKey = profile?.public_key as string | undefined;

    let existingPrivateKey = await loadPrivateKey(currentUser.id);
    let existingPublicKey: CryptoKey | null = null;
    if (remotePublicKey) {
      try {
        existingPublicKey = await importPublicKey(remotePublicKey);
      } catch (error) {
        console.warn("Failed to import stored public key", error);
        existingPublicKey = null;
      }
    }

    if (!existingPrivateKey || !existingPublicKey) {
      const { privateKey: newPrivateKey, publicKey: newPublicKey } =
        await generateRSAKeyPair();
      const publicSerialized = await exportPublicKey(newPublicKey);
      await persistPrivateKey(currentUser.id, newPrivateKey);
      await ensureUserProfile(currentUser, publicSerialized);
      existingPrivateKey = newPrivateKey;
      existingPublicKey = newPublicKey;
    } else if (!remotePublicKey) {
      const exported = await exportPublicKey(existingPublicKey);
      await ensureUserProfile(currentUser, exported);
    }

    setPrivateKey(existingPrivateKey);
    setPublicKey(existingPublicKey);
  }, []);

  useEffect(() => {
    let isMounted = true;

    const hydrateSession = async () => {
      setLoading(true);
      const { data, error } = await supabase.auth.getSession();
      if (error) {
        console.error("Failed to fetch Supabase session", error);
        setUser(null);
        if (isMounted) {
          setLoading(false);
        }
        return;
      }
      const nextUser = data.session?.user ?? null;
      setUser(nextUser);
      if (nextUser) {
        try {
          await bootstrapKeys(nextUser);
        } catch (error) {
          console.error("Key bootstrap failed", error);
        }
      } else {
        setPrivateKey(null);
        setPublicKey(null);
      }
      if (isMounted) {
        setLoading(false);
        hasCompletedInitialLoad.current = true;
      }
    };

    hydrateSession();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        const nextUser = session?.user ?? null;
        setUser(nextUser);
        if (!nextUser) {
          setPrivateKey(null);
          setPublicKey(null);
          setLoading(false);
          return;
        }
        const shouldShowLoader =
          !hasCompletedInitialLoad.current || event === "SIGNED_IN";
        if (shouldShowLoader) {
          setLoading(true);
        }
        try {
          await bootstrapKeys(nextUser);
        } catch (error) {
          console.error("Key bootstrap failed", error);
        } finally {
          if (shouldShowLoader) {
            setLoading(false);
            hasCompletedInitialLoad.current = true;
          }
        }
      }
    );

    return () => {
      isMounted = false;
      authListener.subscription.unsubscribe();
    };
  }, [bootstrapKeys]);

  const regenerateKeys = useCallback(async () => {
    if (!user) {
      return;
    }
    const { privateKey: newPrivateKey, publicKey: newPublicKey } =
      await generateRSAKeyPair();
    const publicSerialized = await exportPublicKey(newPublicKey);
    await persistPrivateKey(user.id, newPrivateKey);
    await ensureUserProfile(user, publicSerialized);
    setPrivateKey(newPrivateKey);
    setPublicKey(newPublicKey);
  }, [user]);

  const signOutUser = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      privateKey,
      publicKey,
      regenerateKeys,
      signOutUser,
    }),
    [user, loading, privateKey, publicKey, regenerateKeys, signOutUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
