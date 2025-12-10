# Supabase Setup

This project uses Supabase Auth, Database, Realtime, and Storage. Follow these steps to configure a new environment.

## 1. Project & credentials

1. Create a Supabase project.
2. In **Settings → API**, copy the **Project URL** and **anon** public key into `.env.local`.
3. In **Settings → Storage**, create a bucket (defaults to `attachments`).

```
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_BUCKET=attachments
```

## 2. Database schema

Run the following SQL inside Supabase SQL Editor:

```sql
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  public_key text,
  inserted_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.messages (
  id bigint generated always as identity primary key,
  chat_id text not null,
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  type text not null,
  ciphertext text,
  iv text,
  wrapped_keys jsonb,
  file_metadata jsonb,
  created_at timestamptz default now()
);

create index if not exists messages_chat_id_idx on public.messages(chat_id);
```

Realtime should be enabled for the `public` schema so the UI can subscribe to `profiles` and `messages` changes.

## 3. Storage policies

Inside the Storage bucket, add a policy allowing authenticated users to upload and download files they reference:

```sql
create policy "Authenticated uploads" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'attachments');

create policy "Authenticated downloads" on storage.objects
  for select to authenticated
  using (bucket_id = 'attachments');
```

## 4. Auth

Enable **Email + Password** provider in **Authentication → Providers**. Email verification is optional but recommended.

With these steps completed, run `npm install` and `npm run dev` to start the local app.


## id 

secure_chat

## pass 

securechat123