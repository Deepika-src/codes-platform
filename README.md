# CODES-PLATFORM Frontend

Next.js frontend for CODES-PLATFORM.

## Local setup

```powershell
cd F:\CODES-PLATFORM\frontend
npm install
Copy-Item .env.example .env.local
npm run dev
```

The frontend listens on `http://localhost:3001` by default. Set
`NEXT_PUBLIC_API_URL` to the backend URL. See the root
[project README](../README.md) for complete environment, API, and deployment
documentation.
