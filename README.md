# KinKit

KinKit is a neighbourhood sharing application for lending and borrowing useful
everyday items. Neighbours can list things they already own, find items nearby,
request dates to borrow them, and coordinate a return. Listings can be free or
include a refundable deposit.

The application is designed around local discovery, clear handoffs, and keeping
personal contact details private until a lending request is approved.

## Contents

- [Features](#features)
- [Technology](#technology)
- [Requirements](#requirements)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Using KinKit](#using-kinkit)
- [Application structure](#application-structure)
- [Supabase requirements](#supabase-requirements)
- [Development commands](#development-commands)
- [Responsive design and accessibility](#responsive-design-and-accessibility)
- [Known implementation notes](#known-implementation-notes)

## Features

### Public experience

- Home page with featured categories, an explanation of how sharing works,
  privacy and trust information, community stories, and calls to action.
- Item catalog with title search, category and locality filters, and sorting by
  newest, free-to-borrow first, or lowest deposit.
- About, community guidelines, and contact pages.
- Responsive navigation, including a right-side mobile/tablet drawer.
- Animated page transitions and content reveals powered by GSAP.

### Account and lending

- Email and password sign-up and sign-in through Supabase Auth.
- Email confirmation flow where enabled by the Supabase project.
- Forgot-password email request.
- Account page for editing profile information, locality, bio, a required
  phone number, and preferred handoff/contact details.
- Item listings with a description, category, condition, locality, deposit,
  maximum borrow duration, optional pickup information, and optional photo.
- Listing owners can remove their own listings.
- Item photos are uploaded to Supabase Storage.

### Borrow requests

- Signed-in neighbours can request an item for a start and return date and
  include a message to its owner.
- The requests dashboard separates incoming requests from requests the member
  has sent.
- Request statuses used by the interface include pending, approved, active,
  rejected, cancelled, returned, completed, and disputed.
- Approving a request records the requested date range as item unavailability.
- Borrowers can mark an item returned; owners can complete the handoff.
- The account page shows listing and request activity counts.

## Technology

- React 19
- Vite 8
- Tailwind CSS 4
- Supabase JavaScript client for authentication, database access, and storage
- GSAP and ScrollTrigger for interface animation
- React Icons
- ESLint

## Requirements

- Node.js and npm versions supported by the installed Vite release.
- A Supabase project configured with the tables, policies, and storage bucket
  described in [Supabase requirements](#supabase-requirements).
- A modern browser with JavaScript enabled.

## Getting started

1. Clone the repository and change into the project directory.
2. Install dependencies:

   ```sh
   npm install
   ```

3. Create a local environment file named `.env.local` in the project root and
   configure the variables described below.
4. Start the development server:

   ```sh
   npm run dev
   ```

5. Open the local URL printed by Vite.

To create and preview a production build:

```sh
npm run build
npm run preview
```

The app is a client-rendered single-page application. Its page navigation is
managed in React state rather than through a URL router.

## Environment variables

The Supabase client in `src/lib/supabaseClient.js` requires:

| Variable | Description |
| --- | --- |
| `VITE_SUPABASE_URL` | The URL of the Supabase project. |
| `VITE_SUPABASE_ANON_KEY` | The project's publishable/anonymous client key. |

Example `.env.local` (replace the placeholder values with your own project
configuration):

```dotenv
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

Vite exposes variables prefixed with `VITE_` to browser code. Do not put a
Supabase service-role key, database password, or other server secret in these
variables. The project ignores `*.local` files; do not commit local credentials.

## Using KinKit

### Browse the catalog

The catalog is available without signing in. Search by item title, narrow the
results by category or locality, and choose a sort order. Opening a borrow
request requires an authenticated account.

### Create a listing

Sign in and choose the option to list an item. Provide its name, category,
condition, locality, and description. A refundable deposit and maximum borrowing
duration can also be set. A photo is optional.

### Request and lend an item

Select an item, choose the requested dates, and optionally send a note to its
owner. Owners review incoming requests in the Requests dashboard. Approval
records a date lock in the database; a conflicting or unavailable date range
cannot be approved. The borrower can mark the item returned, after which the
owner can mark the request complete.

Contact information is intended to remain private until approval. Enforce that
expectation with database access policies; hiding information in the interface
alone is not a security boundary.

### Update account details

The Account page provides editable profile and handoff fields, plus summary
counts for listed items and incoming/outgoing borrowing activity. A valid phone
number must be saved in the profile before a member can create a listing or
send a borrow request.

## Application structure

```text
src/
├── App.jsx
├── App.css
├── index.css
├── main.jsx
├── lib/
│   └── supabaseClient.js
├── context/
│   └── AuthContext.jsx
└── components/
    ├── AboutPage.jsx
    ├── AccountPage.jsx
    ├── AddItemModal.jsx
    ├── AuthForm.jsx
    ├── BorrowRequestModal.jsx
    ├── ItemCatalog.jsx
    └── RequestsDashboard.jsx
```

### Main files

- `src/main.jsx` mounts the React application and imports the global stylesheet.
- `src/App.jsx` provides the application shell, page selection, header and
  responsive navigation, home page, footer, and modal coordination.
- `src/context/AuthContext.jsx` initializes and observes the Supabase session
  and exposes the current user, profile, loading state, sign-out action, and a
  profile refresh function.
- `src/lib/supabaseClient.js` creates the Supabase client from Vite environment
  variables.
- `src/index.css` imports Tailwind CSS and defines global typography,
  animations, and small-screen behavior.

### Page and workflow components

- `AboutPage.jsx` renders the About, Guidelines, and Contact sections.
- `ItemCatalog.jsx` loads, filters, sorts, and displays active listings, and
  provides the borrow and owner-delete entry points.
- `AccountPage.jsx` edits a member's profile and contact preferences and shows
  activity counts.
- `RequestsDashboard.jsx` displays incoming and outgoing requests and supports
  the request status transitions used by the interface.
- `AuthForm.jsx` handles sign-in, sign-up, and password reset requests.
- `AddItemModal.jsx` creates item listings and optionally uploads item photos.
- `BorrowRequestModal.jsx` validates and submits borrow date requests.

## Supabase requirements

The application source expects the following Supabase resources. The repository
does not include a database bootstrap script; configure the schema and access
policies in the Supabase project. Apply
Apply the migrations in `supabase/migrations/` to add the `phone_number` and
`home_place` profile fields before deploying this version.

### Tables and fields referenced by the client

| Table | Fields and relationships referenced |
| --- | --- |
| `profiles` | `id`, `full_name`, `avatar_url`, `locality_id`, `home_place`, `phone_number`, `contact_preference`, `contact_details`, `bio`, `is_suspended`, `is_admin`. The profile ID is matched to the authenticated user ID. |
| `localities` | `id`, `name`, `city`. Used to populate locality selectors. |
| `items` | `id`, `owner_id`, `locality_id`, `title`, `description`, `category`, `condition`, `deposit_amount`, `max_borrow_days`, `borrowing_conditions`, `is_active`, `created_at`. |
| `item_photos` | `id`, `item_id`, `storage_path`, `display_order`. The catalog reads photos associated with listings. |
| `borrow_requests` | `id`, `item_id`, `borrower_id`, `start_date`, `end_date`, `due_date`, `status`, `deposit_agreed`, `borrower_message`, `created_at`, `returned_by_borrower_at`, `completed_at`. |
| `item_unavailability` | `item_id`, `start_date`, `end_date`, `reason`. An `item_id`/date-range conflict is treated as an unavailable booking during approval. |

The client uses Supabase relationship aliases for item owners and borrowers.
Relationships and foreign-key names need to match those queries, including
`items_owner_id_fkey` and `borrow_requests_borrower_id_fkey`.

### Storage

Create a Storage bucket named `item-photos`. Uploaded files use paths shaped
like:

```text
<owner-user-id>/<item-id>/<timestamp>.<extension>
```

The catalog obtains public photo URLs from this bucket. Bucket visibility and
upload/remove policies should be configured deliberately for the deployment.

### Access control

Configure Row Level Security and storage policies before making the app
available to users. At a minimum, policies should:

- Allow public catalog reads only for active listings and only expose profile
  fields appropriate for public display.
- Restrict listing creation, editing, and deletion to the authenticated owner.
- Restrict profile updates to the profile owner.
- Keep `phone_number` private and expose it to the other party only after a
  borrow request is approved.
- Expose a member's `home_place` to the other party in the borrow request form
  and request dashboard; members should enter an area or residence rather than
  a full street address.
- Restrict borrow request creation to the authenticated borrower and protect
  status transitions so only the relevant borrower or item owner can perform
  them.
- Ensure contact details are not exposed to unauthorized users before an
  approved request.
- Protect photo uploads and removals to the appropriate authenticated owner.
- Prevent overlapping approvals at the database level, rather than relying
  only on client-side checks.

The anonymous key is intended for browser use only when these server-side
policies are correctly configured.

## Development commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite's development server with hot reload. |
| `npm run build` | Create the optimized production build in `dist/`. |
| `npm run preview` | Serve the built output locally for a production preview. |
| `npm run lint` | Run ESLint across the project. |

No test script is currently defined in `package.json`.

## Responsive design and accessibility

- Tailwind responsive breakpoints adapt layouts across mobile, tablet, and
  desktop screen sizes.
- Below the desktop navigation breakpoint, the hamburger opens a right-side
  drawer with a dimmed, blurred backdrop.
- The drawer locks background page scrolling while open and closes when a
  destination or backdrop is selected.
- Forms use native controls and labels; modal/drawer UI includes dialog and
  accessible-name attributes.
- Global styles include reduced-motion handling.

## Known implementation notes

- Supabase schema, RLS policy definitions, and storage policies are external
  setup requirements; they are not provisioned by this frontend repository.
- Images and web fonts are loaded from external Unsplash and Google Fonts URLs,
  so those visual assets require network access.
- The password reset request uses the redirect URL
  `${window.location.origin}/reset-password`. Configure the matching recovery
  behavior and redirect allow-list in Supabase for the deployed domain.
- The catalog currently searches item titles and uses localities and categories
  as filters.
