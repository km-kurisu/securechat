## CipherChat

End-to-end encrypted one-to-one chat built with Next.js App Router, Supabase (Auth, Postgres, Realtime, Storage), and the WebCrypto API.

### Features

- 🔐 Client-side RSA-OAEP (2048) key management with private keys persisted only in the browser
- ⚡ Real-time Supabase Realtime listeners for chats and user presence
- 💬 AES-GCM (256) encrypted messages & file attachments with per-message wrapped session keys
- 📁 Client-side encrypted file uploads/downloads via Supabase Storage
- ✅ Supabase Auth email/password onboarding with automatic key generation
- 📜 Row-level security policies + Storage policies limit access to chat participants only

### Prerequisites

1. Create a Supabase project and enable Email/Password authentication.
2. Run the SQL from `docs/SUPABASE_SETUP.md` to provision `profiles` and `messages` tables plus realtime policies.
3. Create a Storage bucket (defaults to `attachments`) and copy its name into your environment variables.

### Environment variables

Duplicate `.env.local.example` into `.env.local` and fill in your Supabase config:

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_BUCKET=attachments
```

### Development

```bash
npm install
npm run dev
# visit http://localhost:3000
```

### Deployment

The project targets Vercel out of the box. Set the same environment variables inside Vercel, connect your repo, and deploy. Supabase SQL migrations and storage policies must be applied before production use.

### Security model

- RSA key pairs are generated inside the browser with WebCrypto on the first authenticated session.
- Public keys live in Supabase (`profiles` table), while private keys are exported (PKCS#8) and stored only in `localStorage`.
- Every message/file gets a fresh AES-GCM key. The key is wrapped (RSA-OAEP) for both participants and stored alongside the message metadata (`messages.wrapped_keys`).
- Attachments are encrypted locally before upload and decrypted only for authorized participants via Supabase Storage signed URLs.
