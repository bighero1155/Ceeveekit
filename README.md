# Ceeveekit

Build resumes with a live preview, pick a template, and download them as PDF or Word.

## What it does

- **Resume types**: New resume offers ready-made starters (ATS-friendly, Professional,
  Fresh graduate, Creative, and the plain Classic / Modern / Minimal looks) with example text in
  `[square brackets]` to type over. Starters live in `frontend/src/lib/resume-types.ts`.
- **Sections**: summary, experience, education, skills, projects, certifications, awards,
  languages, volunteering, references, plus custom sections. Each can be reordered, hidden
  or renamed (Sections panel in the editor).
- **Editing**: month/year date pickers, **bold** and links in descriptions
  (`**bold**`, `[label](https://…)`, `- ` bullets), autosave, undo/redo (Ctrl+Z / Ctrl+Shift+Z),
  and version history (a copy is kept when each editing session starts; the last 30 are kept).
  On phones the editor switches between Edit and Preview.
- **Download**: a real PDF (built in the browser with @react-pdf/renderer, same font as the
  preview), a Word file (one clean column, easy to edit), or Print. Before downloading, it
  warns about leftover `[brackets]`, a missing email or summary, jobs without dates, and
  resumes longer than one page.
- **Paper size**: A4, Letter (short bond), Folio (long bond, 8.5 × 13 in) or Legal (8.5 × 14 in),
  picked per resume in the editor. The preview, PDF, Word file, printing and the one-page check
  all follow it (`frontend/src/lib/paper.ts`).
- **Find jobs** (`/jobs`): where to apply once the resume is ready. A directory of job sites
  (JobStreet, LinkedIn, Indeed, Google Jobs, Kalibrr, Bossjob, PhilJobNet, OnlineJobs.ph, Upwork,
  Glassdoor). The job title and location come from the newest resume, so the big boards open
  matching results in one click. Only links: nothing is fetched from those sites. The list is in
  `frontend/src/lib/job-sites.ts`.
- **Training** (`/training`): getting ready for those jobs. Government programs (TESDA, TESDA Online
  Program, Civil Service Commission, DOLE), online courses with certificates (Google, Coursera,
  LinkedIn Learning, Microsoft Learn, Cisco, HubSpot), free practice (freeCodeCamp, YouTube) and
  seminars (web search, Eventbrite, Meetup). Searches are filled in from the newest resume, like
  Find jobs. The list is in `frontend/src/lib/training-sites.ts`.
- **Start without an account** (`/try`): a guest can build one resume with the full editor and download
  or print it 3 times. It lasts until they close the tab; signing in saves it to their account and
  removes the limits. The limits are counted in the browser (`frontend/src/lib/guest-limits.ts`), so
  they are a nudge, not a lock. A photo is left out of a guest's PDF, since `/api/drive-photos` needs
  a sign-in.
- **Share**: a public read-only link (`/r/<token>`) that can be turned off again.
- **Import**: start from an existing PDF or Word (.docx) resume. The text is read in the
  browser and sorted into sections by best guess; anything it can't place goes under "Other".
- **Photos** are Google Drive links. The image is never stored; the PDF download fetches it
  through the backend (`/api/drive-photos/{id}`) because Drive doesn't allow the browser to.

```
Ceeveekit/
├── backend/    Laravel 12 JSON API (PHP), MySQL database, sign-in with Google only (Sanctum tokens)
└── frontend/   React 19 + TypeScript app (Vite, Tailwind CSS, React Router)
```

## Running it

You need two terminals.

**Terminal 1: backend** (http://127.0.0.1:8000)

```
cd backend
php artisan serve
```

**Terminal 2: frontend** (http://localhost:5173, open this one in the browser)

```
cd frontend
npm run dev
```

The frontend forwards every `/api/...` request to the backend (see `frontend/vite.config.ts`),
so start both.

### First-time setup

```
cd backend
composer install
copy .env.example .env
php artisan key:generate
php artisan migrate

cd ../frontend
npm install
```

Create an empty MySQL database called `ceeveekit` and put its username and password in
`backend/.env` (`DB_USERNAME`, `DB_PASSWORD`) before running `php artisan migrate`.

The backend tests use a throwaway in-memory SQLite database instead (see `phpunit.xml`),
so `php artisan test` needs PHP's SQLite driver. Either remove the `;` in front of
`extension=pdo_sqlite` and `extension=sqlite3` in your `php.ini` (`php --ini` shows where it is),
or load it just for one run:

```
php -d extension_dir="C:/Program Files/php/ext" -d extension=pdo_sqlite -d extension=sqlite3 vendor/bin/phpunit
```

The frontend tests (Vitest, files named `*.test.ts` next to the code) cover the import
parser, the checks before download, the Word export, dates and description formatting:

```
cd frontend
npm test
```

### Sign in with Google

PHP on Windows needs a certificate bundle to talk to Google over HTTPS. In `php.ini`, set
`curl.cainfo` and `openssl.cafile` to a `cacert.pem` file, or the sign-in fails with
"cURL error 60: SSL certificate problem".


Needs `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `GOOGLE_REDIRECT_URI` in `backend/.env`
(see `.env.example`). They come from Google Cloud console > Google Auth Platform > Clients,
where `http://localhost:5173` must be an authorized JavaScript origin and
`http://localhost:5173/api/auth/google/callback` an authorized redirect URI.

While the Google app is in "Testing" mode, only the accounts listed under
Audience > Test users can sign in. Publishing it needs a public homepage and privacy policy URL:
use `https://<your domain>/` (the homepage), `https://<your domain>/privacy` and
`https://<your domain>/terms`. Set `VITE_CONTACT_EMAIL` in `frontend/.env` first: those pages
show it as the address for questions, and Google wants one. The pages are in
`frontend/src/pages/legal.tsx`; keep them in step with what the app does.

A sign-in ends only after 30 days **without using the app** (`SANCTUM_EXPIRATION` in
`backend/.env`, in minutes; `0` = never); every visit restarts the count. The user then signs in
with Google again. Accounts and resumes are never deleted automatically, only unused sign-in
tokens are, at each sign-in and by a daily scheduled job (`php artisan tokens:prune-idle`).
Unsaved editor changes are kept in the browser until saved, and offered back if a save never
happened (for example after being signed out).

### Bot protection (Cloudflare Turnstile)

The sign-in page can show a Turnstile check, which the backend verifies before it sends anyone to
Google. In the Cloudflare dashboard > Turnstile, add a widget in Managed mode and list the
hostnames that show the sign-in page (without `https://`). It gives two keys:

- **Site key** (public): `VITE_TURNSTILE_SITE_KEY` in `frontend/.env`, or in Vercel's variables.
  It is built into the frontend, so rebuild or redeploy after changing it.
- **Secret key** (private): `TURNSTILE_SECRET_KEY` in `backend/.env`, or in Render's variables.

Set the site key and deploy the frontend **first**, then the secret key: with only the secret key
set, nobody can sign in. To turn the check off, remove the secret key first. With both empty it is
off. For local work, `.env.example` lists Cloudflare's test keys, which always pass.

## Deploying

In production there is one server and one domain: Laravel answers `/api/...` and also serves
the built frontend for every other page, so no CORS setup is needed. You need PHP 8.2+ with
the usual Laravel extensions, Composer, Node.js (only to build), MySQL, and HTTPS on the domain.

1. **Build the frontend into the backend.** This writes it to `backend/public/app`:

   ```
   cd frontend
   npm ci
   npm run build:deploy
   ```

2. **Set up the backend** on the server:

   ```
   cd backend
   composer install --no-dev --optimize-autoloader
   cp .env.production.example .env     # then fill in the blanks
   php artisan key:generate
   php artisan migrate --force
   php artisan config:cache
   php artisan route:cache
   ```

   `.env.production.example` has `APP_DEBUG=false`, HTTPS-only cookies and quieter logs.
   Replace `resumes.example.com` with your domain in it.

3. **Point the web server's document root at `backend/public`** (not at `backend`). Apache
   uses the included `public/.htaccess`. For nginx, the standard Laravel config is enough:
   `try_files $uri $uri/ /index.php?$query;`. The files in `public/app/assets` are served
   directly and can be cached for a long time, since their names change with each build.

4. **Run the scheduler** (it deletes sign-in tokens unused for 30 days; never accounts or resumes) with a cron entry:

   ```
   * * * * * cd /path/to/backend && php artisan schedule:run >> /dev/null 2>&1
   ```

5. **Google console:** add `https://<your domain>` as an authorized JavaScript origin and
   `https://<your domain>/api/auth/google/callback` as an authorized redirect URI. That must
   match `GOOGLE_REDIRECT_URI` exactly. If the server's PHP can't reach Google over HTTPS,
   see the certificate note above.

To update: pull the new code, repeat step 1, then run `composer install --no-dev`,
`php artisan migrate --force`, `php artisan config:cache` and `php artisan route:cache`.

If the app runs behind a load balancer or proxy that handles HTTPS, tell Laravel to trust it
(`$middleware->trustProxies(...)` in `backend/bootstrap/app.php`), or links it builds come out
as `http://`.

## Deploying on Vercel + Render

The other way to host it: the frontend on Vercel, the API on Render. The browser still talks
to one domain: Vercel forwards `/api/...` to Render (`frontend/vercel.json`), so no CORS setup
is needed and the Google sign-in goes through the Vercel address.

**Render (API)**: New > Web Service, pick this repo, Root Directory `backend`, Runtime Docker.
It builds `backend/Dockerfile`; each start runs the migrations (`backend/docker/start.sh`).
Health check path: `/up`. Environment variables (Vercel's address is `https://<app>.vercel.app`):

```
APP_NAME=Ceeveekit
APP_ENV=production
APP_DEBUG=false
APP_KEY=base64:...          # php artisan key:generate --show
APP_URL=https://<app>.vercel.app
FRONTEND_URL=https://<app>.vercel.app
LOG_CHANNEL=stderr
LOG_LEVEL=warning
DB_CONNECTION=mysql         # or pgsql
DB_URL=...                  # or DB_HOST, DB_PORT, DB_DATABASE, DB_USERNAME, DB_PASSWORD
SESSION_DRIVER=database
SESSION_ENCRYPT=true
SESSION_SECURE_COOKIE=true
CACHE_STORE=database
QUEUE_CONNECTION=database
SANCTUM_EXPIRATION=43200
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_REDIRECT_URI=https://<app>.vercel.app/api/auth/google/callback
```

**Vercel (frontend)**: Root Directory `frontend`. Put the Render address in the `/api/` rewrite
in `frontend/vercel.json`. Optional variables: `VITE_CONTACT_EMAIL`,
`VITE_TURNSTILE_SITE_KEY` (with `TURNSTILE_SECRET_KEY` on Render, see Bot protection above).

**Google console**: `https://<app>.vercel.app` as an authorized JavaScript origin and the
`GOOGLE_REDIRECT_URI` above as an authorized redirect URI.

Render's free plan sleeps after 15 minutes without visits, so the first request after that is
slow, and it has no cron: unused sign-in tokens are cleared at each start and at each sign-in.

The security headers (which scripts, images and frames the pages may load) are in
`frontend/vercel.json`. Loading something from a new site means adding it to
`Content-Security-Policy` there; the browser console names whatever gets blocked. When Laravel serves
the frontend instead, set the same headers in the web server.

## Where things are

| What | Where |
|---|---|
| API routes | `backend/routes/api.php` |
| Current user, logout | `backend/app/Http/Controllers/Api/AuthController.php` |
| Account settings (name, delete) | `backend/app/Http/Controllers/Api/ProfileController.php` |
| Sign in with Google | `backend/app/Http/Controllers/Auth/GoogleController.php` (routes in `backend/routes/web.php`) |
| Bot check at sign-in | `backend/app/Support/Turnstile.php`, `frontend/src/components/turnstile.tsx` |
| Resume API | `backend/app/Http/Controllers/Api/ResumeController.php` |
| Share links | `backend/app/Http/Controllers/Api/ShareController.php` |
| Version history | `backend/app/Http/Controllers/Api/ResumeVersionController.php`, `Resume::snapshot()` |
| Drive photo proxy | `backend/app/Http/Controllers/Api/DrivePhotoController.php` |
| Resume validation | `backend/app/Http/Requests/UpdateResumeRequest.php` |
| Resume model + empty structure | `backend/app/Models/Resume.php` |
| Backend tests | `backend/tests/Feature/` (`php artisan test`) |
| Frontend tests | `frontend/src/**/*.test.ts` (`npm test`) |
| Serving the built frontend | `backend/routes/web.php` |
| Pages | `frontend/src/pages/` |
| Privacy policy, terms | `frontend/src/pages/legal.tsx` |
| Resume templates (screen) | `frontend/src/components/resume/templates/` |
| Resume templates (PDF) | `frontend/src/components/resume/pdf/` |
| Sections, order, headings (shared by screen, PDF and Word) | `frontend/src/lib/sections.ts` |
| Description formatting (bold, links, bullets) | `frontend/src/lib/rich-text.ts` |
| Upgrading older saved resumes | `frontend/src/lib/content.ts` |
| Editor (shared by guests and saved resumes) | `frontend/src/components/resume/editor/resume-editor-form.tsx` |
| Making a resume without an account | `frontend/src/pages/try.tsx`, `frontend/src/pages/try-preview.tsx`, `frontend/src/lib/guest-resume.ts` |
| Editor sections | `frontend/src/components/resume/editor/` |
| Checks before download | `frontend/src/lib/checks.ts` |
| Word export | `frontend/src/lib/word/` |
| Import from PDF / Word | `frontend/src/lib/import/` |
| API client | `frontend/src/lib/api.ts` |
| Login state | `frontend/src/lib/auth.tsx` |
| Resume data types | `frontend/src/types/resume.ts` |
| Ready-made resume types | `frontend/src/lib/resume-types.ts` |

## API

Users sign in only with Google: the browser goes to `/api/auth/google/redirect`, and the
backend sends it back to the frontend at `/auth/callback#token=...`. All endpoints below are
under `/api` and need an `Authorization: Bearer <token>` header, except the two shared-link ones.

| Method | Path | |
|---|---|---|
| POST | `/logout` | revokes the current token |
| GET | `/user` | the signed-in user |
| GET | `/resumes` | list your resumes |
| POST | `/resumes` | create a resume (blank, or with title, template, accent_color, content) |
| GET | `/resumes/{id}` | one resume |
| PUT | `/resumes/{id}` | save title, template, accent_color, content |
| POST | `/resumes/{id}/duplicate` | copy a resume (the copy isn't shared) |
| POST | `/resumes/{id}/share` | turn on the public link → `share_token` |
| DELETE | `/resumes/{id}/share` | turn the public link off |
| GET | `/resumes/{id}/versions` | earlier versions (no content) |
| GET | `/resumes/{id}/versions/{versionId}` | one earlier version with its content |
| POST | `/resumes/{id}/versions` | keep a copy of the current state now |
| GET | `/drive-photos/{driveFileId}` | photo bytes for the PDF download |
| GET | `/shared/{token}` | **no sign-in**: a shared resume |
| GET | `/shared/{token}/photo` | **no sign-in**: its photo |
| DELETE | `/resumes/{id}` | delete a resume |
| PUT | `/user` | name (the email comes from Google) |
| DELETE | `/user` | email (typed to confirm) → deletes the account and all its resumes |
