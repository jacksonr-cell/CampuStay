# CampusStay

**Discover verified student accommodation across Kenya.**

**Live Application:** [https://ais-pre-2knprnpmjshj2kczjglxxp-932569818322.europe-west2.run.app](https://ais-pre-2knprnpmjshj2kczjglxxp-932569818322.europe-west2.run.app)

CampusStay is a student accommodation discovery and management platform. It helps students explore available hostels, apartments and other student-friendly stays, while giving landlords and administrators tools to manage property listings and enquiries.

> The repository name is **CampuStay**. The product name displayed in the application is **CampusStay**.

## What the platform provides

### For students
- Explore accommodation listings and view property details.
- Search and filter properties by location, university, property type, price and amenities.
- Save properties to a personal shortlist.
- Send enquiries about accommodation.
- Use the housing concierge for accommodation-related assistance.

### For landlords
- Access a landlord workspace.
- Submit and manage accommodation information.
- Review property enquiries and listing activity.

### For administrators
- Access administration and compliance tools.
- Review platform activity and support listing oversight.

Property availability and verification depend on the data and review workflows configured for the deployment. Do not treat sample or development data as confirmed real-world accommodation.

## Technology

The repository currently includes:

- **Frontend:** React, TypeScript, Vite and Tailwind CSS
- **Backend:** Node.js and Express
- **Database:** PostgreSQL with Drizzle ORM
- **Authentication and platform services:** Firebase packages are included
- **Maps and location:** Geolocation-related API routes
- **AI assistance:** Google Gemini integration for the housing concierge
- **Testing:** Node.js test runner through `tsx`

See `package.json` for the current dependency and script definitions.

## Run locally

### Requirements

- Node.js 20 or later
- npm
- A PostgreSQL database
- The environment credentials required by the services you enable

### Setup

1. Clone the repository:

   ```bash
   git clone https://github.com/jacksonr-cell/CampuStay.git
   cd CampuStay
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a local `.env` file using `.env.example` as a reference. Add valid credentials for the services configured in your environment. Never commit real API keys, database passwords, SMTP credentials or other secrets.

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open the local address printed by the server. The default port in the server configuration is `3000`.

## Available commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Starts the Express server with Vite development middleware |
| `npm run build` | Builds the frontend into `dist/` |
| `npm run preview` | Previews the Vite production build |
| `npm start` | Starts the server in production mode |
| `npm test` | Runs the tests in `src/tests/` |
| `npm run lint` | Runs TypeScript type-checking |

## Environment configuration

The `.env.example` file lists the configuration keys currently used or anticipated by the project, including:

- Application URL and database connection settings
- Gemini API key for the AI concierge
- Resend email delivery settings
- Optional SMTP and notification webhook settings

Use deployment-provider environment settings for production secrets. Keep `.env` files containing real credentials out of Git.

## API health checks

When the server is running, these endpoints report application health:

- `/api/health`
- `/api/v1/health`

The application API routes are mounted under `/api/v1/`. See `server.ts` and the route files in `src/campus-connect/server/routes/` for the current endpoints.

## Project structure

```text
.
├── src/
│   └── campus-connect/
│       ├── components/     # CampusStay interface and dashboards
│       ├── context/        # Authentication context
│       ├── api/            # API client
│       └── server/
│           └── routes/     # Express API routes
├── public/                 # Static public assets
├── server.ts               # Express and Vite server entry point
├── vite.config.ts          # Vite configuration
├── netlify.toml            # Netlify configuration
└── package.json            # Dependencies and scripts
```

## Security notes

- Never publish secrets, private keys, passwords or live database connection strings.
- Configure production CORS, authentication, database access and email sending for the actual deployment domain.
- Use verified production data before presenting a property as available or verified.
- Review the security and privacy requirements applicable to personal information before launch.

## Status

CampusStay is under active development. Features, integrations and deployment configuration may change as the platform is completed and tested.
