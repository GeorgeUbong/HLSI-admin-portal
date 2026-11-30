# Inventory Admin Dashboard

A responsive inventory-management frontend for administrators. It provides an admin login, a dashboard overview, catalog management, and product management through a separate REST API.

## Project Summary

The app is built with Next.js 16 App Router and React 19. It uses TanStack React Query for server-state caching and Axios for authenticated API requests.

Administrators can:

- Sign in and maintain an authenticated session
- View inventory totals and recent catalog activity
- Create, edit, activate, deactivate, and delete catalogs
- View products for a selected catalog or across all catalogs
- Create, edit, activate, deactivate, and delete products
- Upload, preview, replace, and remove product images
- Navigate the workspace through a responsive desktop sidebar or mobile drawer
- Use paginated tables with loading, empty, and error states

The backend is responsible for authentication, authorization, database access, and image storage. This frontend does not contain database or Supabase credentials.

## Routes

| Route | Description |
| --- | --- |
| `/` | Administrator login |
| `/dashboard` | Inventory statistics and five recently created catalogs |
| `/inventory` | Catalog list and catalog actions |
| `/products` | Products across all catalogs |
| `/products?catalogId=<id>` | Products belonging to one catalog |

## Tech Stack

| Area | Technology |
| --- | --- |
| Framework | Next.js 16, App Router |
| UI library | React 19 |
| Language | TypeScript |
| Styling | Tailwind CSS 4 and shadcn/ui |
| Components | Base UI, Lucide icons, Font Awesome |
| Server state | TanStack React Query |
| HTTP client | Axios |
| Notifications | React Toastify |

## Getting Started

### Prerequisites

- Node.js 20 or newer
- npm
- A running inventory REST API

### Installation

```bash
npm install
```

### API configuration

The API client reads `NEXT_PUBLIC_API_BASE_URL`. Create `.env.local` in the project root when the API does not run at the default URL:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:3000
```

The default is `http://localhost:3000`.

### Run locally

```bash
npm run dev
```

The development server is configured to run at:

```text
http://localhost:5173
```

### Other commands

```bash
npm run lint
npm run build
npm run start
```

## Project Structure

```text
app/
  page.tsx                 # Admin login
  layout.tsx               # Root layout and providers
  providers.tsx            # React Query and theme providers
  globals.css              # Tailwind and theme styles
  dashboard/
    layout.tsx             # Dashboard shell
    page.tsx               # Inventory statistics and recent catalogs
  inventory/
    layout.tsx             # Inventory shell
    page.tsx               # Catalog CRUD interface
  products/
    layout.tsx             # Products shell
    page.tsx               # Product CRUD and image management
  components/
    sidebar.tsx            # Desktop and mobile navigation
    action-menu.tsx        # Shared row action menu
    modals.tsx             # Shared modal component
  _api/
    axios.ts               # Axios instance, auth, and error handling
    api.routes.ts          # API endpoints and React Query hooks
    types.ts               # API request and response types
  _utils/
    fonts.ts               # Application font configuration
    themeContext.ts        # Theme context
components/
  ui/
    button.tsx             # Shared button component
    table-pagination.tsx   # Shared table pagination
lib/
  utils.ts                 # Shared utilities
public/                    # Static public assets
```

## Authentication and API Integration

The login page submits credentials to the admin login endpoint. On success, the JWT and administrator email are stored in browser local storage.

- The Axios request interceptor adds `Authorization: Bearer <token>` automatically
- API responses and Axios/network failures are normalized by `parseApiError`
- Validation responses provide field-level error messages for forms
- React Query caches and refreshes catalog, product, and dashboard data
- Mutations invalidate the relevant query keys after successful changes
- Image uploads use `FormData`; the browser sets the multipart content type

Stored values:

- `inventory_admin_token`
- `inventory_admin_email`

Logout clears both values and redirects to `/`.

## Data Management

Catalog and product lists support active and disabled states. Status changes can be made from row action menus.

Product creation and editing use the API through TanStack Query mutations. Image handling is performed separately from product fields, and failed image operations are reported as partial-save errors where applicable.

## Styling

The interface uses Tailwind CSS theme variables defined in `app/globals.css`, including primary green, secondary gold, muted, border, and destructive colors.

Shared UI primitives are located in `components/ui/`, while feature-specific navigation, menus, and modals are located in `app/components/`.