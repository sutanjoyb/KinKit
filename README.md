# KinKit

KinKit is a privacy-first neighbourhood sharing platform where people can lend
and borrow useful items nearby.

- **Live demo:** [kin-kit.vercel.app](https://kin-kit.vercel.app)
- **Repository:** [github.com/sutanjoyb/KinKit](https://github.com/sutanjoyb/KinKit)

## Features

- Browse, search, filter, and sort neighbourhood item listings.
- Request items for selected dates and manage incoming and outgoing requests.
- Coordinate pickup and return details through a handoff confirmation.
- Manage account and preferred handoff times.
- Supabase authentication, database, storage, and row-level security.

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS
- **Motion & icons:** GSAP, ScrollTrigger, React Icons
- **Backend:** Supabase (PostgreSQL, Auth, Storage, RLS)
- **Deployment:** Vercel

## Run Locally

```bash
git clone https://github.com/sutanjoyb/KinKit.git
cd KinKit
npm install
```

Create `.env.local` in the project root and add your Supabase project settings:

```dotenv
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

Configure the Supabase database and storage bucket using the SQL files in
`supabase/migrations/`, then start the app:

```bash
npm run dev
```

Other useful commands:

```bash
npm run lint
npm run build
npm run preview
```

## GitHub Workflow

To publish changes to your own fork, create a feature branch, commit your work,
and push the branch:

```bash
git checkout -b feature/your-change
git add .
git commit -m "Describe your change"
git push -u origin feature/your-change
```

Then open a pull request on GitHub. Never commit `.env.local` or Supabase
service-role credentials.

## Project Structure

```text
KinKit/
├── public/                 # Static assets and icons
├── src/
│   ├── assets/             # Images and other imported assets
│   ├── components/         # Account, catalog, auth, and request UI
│   ├── context/            # Authentication and profile context
│   ├── lib/                # Supabase client and shared utilities
│   ├── App.jsx             # Application shell and page coordination
│   ├── App.css
│   ├── index.css
│   └── main.jsx            # React entry point
├── supabase/
│   └── migrations/         # Database schema, policies, and updates
├── index.html
└── package.json
```

## Author

**Sutanjoy Bhattacharjee**  
Assam, India