# SwiftParcel Courier Booking & Tracking System

ITUE301 · Set A · D25CS115 · C2

## Start the API

Start a local MongoDB instance or use an Atlas cluster. From the repository root in PowerShell:

```powershell
cd backend
npm ci
Copy-Item .env.example .env
```

Set `MONGO_URI` to your MongoDB connection string and replace `JWT_SECRET` with a long random secret. Use `PORT` to set the HTTP port. Then run:

```powershell
npm run seed
npm start
```

You can also start the API with `node server.js` from `backend`. The seed script adds three hubs, including one closed hub. Register a separate account for agent testing, change its `role` to `agent` in MongoDB's `Customer` collection, and sign in again to receive a JWT with the new role.

## Start the React frontend

Open a second PowerShell terminal at the repository root:

```powershell
cd frontend
npm ci
Copy-Item .env.example .env
npm run dev
```

Open the URL printed by Vite. If you changed the API port, update `VITE_API_URL` in `frontend/.env` to match, including the `/api/v1` path. Use **Create an account** to register as a customer, then book an express or standard parcel and view its status in **My parcels**.

### Account roles

| Role | Access |
| --- | --- |
| Customer | Sign up, book parcels, view parcel history, and cancel own booked parcels. |
| Delivery Agent | Sign in with an account assigned the `agent` role in MongoDB. Search active parcels, advance delivery one step at a time, and open or close hubs. |
| Admin | Sign in with an account assigned the `admin` role in MongoDB. View parcel counts by status, account counts by role, and hub availability. |

## Frontend production bundle

Measured with `npm run build` in `frontend` using Vite 7.3.8.

| Agent Panel loading | Main JavaScript | Main JavaScript (gzip) |
| --- | ---: | ---: |
| Eager (static import) | 278.88 kB | 87.74 kB |
| Lazy (React.lazy + Suspense) | 276.75 kB | 87.60 kB |

The lazy build emits `AgentPanel-B39dgngO.js` separately (3.55 kB, 1.44 kB gzipped). The production browser preview loaded only the main JavaScript bundle at sign-in and requested the Agent Panel chunk when the agent entered `/agent`.

To reproduce in Chrome, run `npm run build` and then `npm run preview` in `frontend`. Open the preview while signed out, choose **Slow 3G** and **Disable cache** in DevTools **Network**, and reload. Filter the network log to **JS**, then sign in as an agent and look for the separate `AgentPanel-*.js` request.

## Richardson Maturity Model

The API reaches Level 2. Separate resource URLs use HTTP methods and status codes to express operations and outcomes.
Responses omit the hypermedia links required for Level 3.

## Scaling to three API instances

Each instance has its own hub cache, so invalidation on one instance leaves stale entries on the others.
Use a shared Redis cache with a 60-second TTL and invalidate the shared key after each hub update.
Process-local notification events can be lost when an API instance stops. Use a durable queue with retries and idempotent workers, backed by a transactional outbox for reliable publication.
Shared infrastructure lets any stateless API instance serve requests while notification workers scale independently.
