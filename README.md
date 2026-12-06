# Firebase2Postgres

Migrate from **Firebase Firestore & Auth** to **self-hosted PostgreSQL & Better Auth** with minimal changes to your app.

Firebase2Postgres re-implements part of the modular Firebase v9+ API (`collection`, `query`, `where`, `getDocs`...) on top of PostgreSQL, and routes Firebase Auth calls to [Better Auth](https://www.better-auth.com). In most cases you only change the import.

Built in TypeScript by [World Lines](https://github.com/Heitor-techlines). MIT licensed.

> **Status: early version.** Only a subset of Firebase is implemented. Read [Supported features](#supported-features), [Known limitations](#known-limitations) and [Security](#security) before using it in production.

## Why

Firebase is great to start, but costs can grow quickly in big apps, and your data lives on Google's servers. With Firebase2Postgres you can move to PostgreSQL and Better Auth hosted wherever you prefer: Google Cloud, AWS, Azure, OCI, or your own machine. Check the [Firebase pricing page](https://firebase.google.com/pricing) to compare with your current usage.

## Installation

Requires Node.js and npm.

```bash
npm install @worldlines/firebase2postgres
```

## Quick start

Change the import. Your existing calls stay the same.

```diff
- import { collection, query, where, orderBy, limit, getDocs } from "firebase/firestore";
+ import { collection, query, where, orderBy, limit, getDocs } from "@worldlines/firebase2postgres";
```

```ts
const q = query(
  collection(db, "posts"),
  where("user_id", "==", "123"),
  orderBy("created_at", "desc"),
  limit(10)
);

const snap = await getDocs(q);
const posts = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
```

The query above runs this SQL:

```sql
SELECT * FROM "posts"
WHERE "user_id" = $1
ORDER BY "created_at" DESC
LIMIT 10;
```

Auth works the same way:

```ts
import { signInWithEmailAndPassword } from "@worldlines/firebase2postgres";

await signInWithEmailAndPassword(auth, "me@example.com", "123456");
```

which sends `POST {BETTER_AUTH_URL}/sign-in/email` with `{ email, password }`.

## Configuration

The library reads two environment variables:

| Variable | What it is |
| -------- | ---------- |
| `DATABASE_URL` | Base URL of an HTTP service that exposes `POST /query`. It receives `{ "sql": string, "params": any[] }` and must respond with a JSON array of rows. **It is not a `postgres://` connection string.** |
| `BETTER_AUTH_URL` | Base URL of your Better Auth server **including its base path**, e.g. `https://example.com/api/auth`. |

### Tables

- Each Firestore collection maps to one table with the same name (first segment of the path).
- Every table needs an `id` column (text). Each document field maps to a column with the same name.
- `addDoc` fills `id` and, when you don't provide it, `created_at`, so the table must have a `created_at` column.
- The library does **not** create or migrate tables. Create them yourself before using it.

## Supported features

### Firestore

| Feature | Status |
| ------- | ------ |
| `collection`, `doc` | Yes (top-level collections only) |
| `getDoc`, `getDocs` | Yes |
| `addDoc`, `deleteDoc`, `updateDoc` | Yes |
| `setDoc` | Yes (upsert on `id`; only the fields you pass are written, so it behaves like `merge: true`) |
| `query`, `limit` | Yes |
| `where` | `==`, `!=`, `<`, `<=`, `>`, `>=` |
| `orderBy` | One field per query |
| `onSnapshot` | Collections and queries, by polling every 2 seconds |
| `in`, `not-in`, `array-contains` | No |
| Subcollections | No |
| Transactions and batched writes | No |
| Pagination (`startAfter`, `startAt`) | No |
| `serverTimestamp`, `increment`, `arrayUnion`, `Timestamp` | No |

### Auth

| Feature | Status |
| ------- | ------ |
| `getAuth` | Yes |
| `createUserWithEmailAndPassword` | Yes |
| `signInWithEmailAndPassword` | Yes |
| `signOut` | Yes |
| `onAuthStateChanged` | Yes (see limitations) |
| `getIdToken` | Yes (returns the Better Auth session token, not a Firebase-style JWT) |
| Social login, `updateProfile`, password reset, email verification | No |

## Known limitations

- The signed-in user is kept in memory only. After a page reload the user is `null` until the user signs in again.
- Authentication errors are plain `Error` objects, not Firebase errors, so code that checks `error.code` (for example `auth/wrong-password`) will not match.
- `onSnapshot` polls instead of using realtime updates, and calls your callback on every poll even if nothing changed. It does not support document references.
- Unsupported `where` operators are not rejected.

## Security

Firebase2Postgres builds SQL on the client side and sends it, with its parameters, to the `/query` endpoint configured in `DATABASE_URL`.

**Never expose an endpoint that executes arbitrary SQL to the public internet.** Anyone who can reach it can read, change or delete your whole database. Firestore Rules do not exist here, so you are responsible for access control.

Recommended setups:

- Use the library only on a trusted server (for example in server routes or functions), never directly in the browser; or
- Put the `/query` endpoint behind authentication and authorization, and restrict it to the tables and operations your app needs.

## Contributing

Issues and pull requests are welcome.

## License

[MIT](./LICENSE)
