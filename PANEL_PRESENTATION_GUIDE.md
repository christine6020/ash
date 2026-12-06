# ASH NOVEL'S LIBRARY
## Beginner-Friendly Project and Panel Guide

This guide explains what the website does, how a reader uses it, how the frontend and backend work together, and how to present the project to a panel. It is written for someone who is new to web development.

> **Project in one sentence:** ASH NOVEL'S LIBRARY is a community directory for sharing links to novels on their original reading platforms. It stores novel information and links, not chapters or full books.

**Live website:** [https://ash-novel-library.pages.dev](https://ash-novel-library.pages.dev)

---

## 1. The idea, in everyday language

Imagine a community noticeboard for novels. Readers can browse a shared list, filter it by genre or platform, and save interesting entries to their personal reading lists. A signed-in reader can suggest a novel. A librarian (the admin) checks new suggestions before they become visible to everyone.

The site stores information such as:

- Novel title and author
- Original reading-platform link
- Genre, platform, and whether the novel is ongoing, completed, or on hiatus
- Optional cover-image URL
- Who submitted the entry and whether it is awaiting review, approved, or rejected

The site does **not** store or display novel chapters. The "Read" button sends the visitor to the original platform.

### A quick mental model

```text
The website is the noticeboard.
Supabase is the sign-in desk and filing cabinet.
Cloudflare Pages is the public building where the noticeboard is displayed.
```

---

## 2. What a visitor sees

The website is a single-page application: it changes the visible screen without loading a completely new website page for each section.

```text
+--------------------------------------------------------------------+
| ASH NOVEL'S LIBRARY      Browse       [Submit] [Archive] [Profile] |
+--------------------------------------------------------------------+
|                                                                    |
|                    Every Story Has a Place.                        |
|    A community directory for novel links, not hosted chapters.     |
|                                                                    |
|                 [ Add a novel ]       [ Browse ]                   |
|                                                                    |
| Latest submissions                                                 |
| +----------------------+  +----------------------+                 |
| | Cover / first letter |  | Cover / first letter |                 |
| | Novel title          |  | Novel title          |                 |
| | Author, genre        |  | Author, genre        |                 |
| | [Read on platform]   |  | [Read on platform]   |                 |
| +----------------------+  +----------------------+                 |
+--------------------------------------------------------------------+
```

The header changes depending on whether someone is signed in:

- **Signed out:** Home, Browse, and Log in.
- **Signed in as a reader:** Home, Browse, Submit, Archive, profile, and Log out.
- **Signed in as an admin:** The reader controls plus Admin.

The home and sign-in screens use a library-themed background image. The design uses a dark background, purple accent color, readable cards, and responsive layouts that adapt to smaller screens.

---

## 3. Main features and user journeys

### Browse the library

Anyone can browse approved entries. The search matches a novel's title or author. Filters narrow the list by:

- Genre
- Reading platform
- Novel progress: Ongoing, Completed, or Hiatus

Only approved novels appear in the public browse results and on the home page.

### Create an account and sign in

Supabase Auth handles email-and-password accounts. The sign-up form checks:

- Display name: 3 to 24 characters; starts with a letter; then letters, numbers, or underscores
- Email: a valid-looking address, with a maximum length of 254 characters
- Password: at least 8 characters, including an uppercase letter, lowercase letter, and number
- Confirmation: must match the password
- Display name: checked for an existing case-insensitive match

The browser shows validation feedback, but the database also has constraints. This matters because browser checks alone cannot protect data from every possible request.

**Current school-project setting:** Email confirmation is turned off in Supabase, so a newly registered account can be used without a confirmation email. If email confirmation is turned on later, Supabase Auth will require confirmation and the project will need working email delivery settings. Resend is not called directly by the website; it would only be involved if configured as Supabase's SMTP provider.

### Submit a novel link

1. A reader signs in and opens Submit.
2. They enter the title, original URL, author, genre, platform, progress status, and optionally a cover-image URL.
3. The browser checks that the title, author, and an `http://` or `https://` URL are present.
4. It checks for a likely duplicate using a normalized URL or the combination of normalized title and author.
5. Supabase receives the entry. A normal reader's submission starts as **pending**. An admin's submission is immediately **approved**.
6. A pending entry is not public yet. Its submitter can see it on their own profile.

The database has unique indexes to help prevent duplicate links and duplicate title/author combinations even if two submissions happen at nearly the same time.

### Review submissions as an admin

The Admin screen contains a moderation queue and user reports.

```mermaid
flowchart LR
    Reader["Signed-in reader"] -->|submits link| Pending["Pending entry"]
    Pending --> Queue["Admin review queue"]
    Queue -->|Approve| Public["Approved: visible in Browse"]
    Queue -->|Reject| Rejected["Rejected: retained for submitter"]
    Rejected --> Profile["Submitter's REJECTED tab"]
```

- **Approve:** changes the entry to approved so it can appear publicly.
- **Reject:** changes its state to rejected. It is retained rather than erased, and the original submitter can see it in the REJECTED tab.
- **Remove novel:** an admin can delete an entry from the report tools when removal is appropriate.
- **Dismiss report:** removes a report from the moderation list without deleting the novel.

The website's admin menu is a convenience, not the security boundary. Database policies check the signed-in user's admin role before allowing admin-only changes.

### Profile and rejected submissions

The profile displays the signed-in reader's name and submission count. Its two tabs are:

- **SUBMITTED:** the reader's approved and pending entries
- **REJECTED:** entries the admin rejected

Keeping rejected entries lets the submitter understand the status of their past submissions rather than having them disappear. The current project does not provide an edit-and-resubmit workflow.

### Personal reading archive

Signed-in readers can save approved novels to one of five reading statuses:

- Want to Read
- Currently Reading
- Completed
- On Hold
- Dropped

Readers can also create named collections, such as "Weekend Reads", and add novels to them. These are private to the account that created them.

There are two different meanings of "status" in the site:

1. **Novel progress** describes the work itself (Ongoing, Completed, or Hiatus).
2. **Reading-list status** describes one reader's relationship with that work (Want to Read, Currently Reading, and so on).

### Report a problem

A signed-in reader can report an approved entry as either **Broken link** or **Inappropriate**. Admins can review and dismiss reports, or remove the associated novel when necessary.

---

## 4. Visual: how the pieces connect

```mermaid
flowchart TB
    Browser["Reader's browser<br/>React user interface"]
    Pages["Cloudflare Pages<br/>serves the built website"]
    Client["Supabase JavaScript client<br/>uses project URL and public client key"]
    Auth["Supabase Auth<br/>sign-up, sign-in, session"]
    DB["Supabase Postgres database<br/>profiles, novels, lists, collections, reports"]
    RLS["Row Level Security policies<br/>decide which rows/actions are allowed"]
    Original["Original novel platform<br/>opened by the Read link"]

    Browser --> Pages
    Browser --> Client
    Client --> Auth
    Client --> DB
    DB --> RLS
    Browser -->|opens a novel link| Original
```

### What each service does

| Part | Simple explanation | Responsibility |
|---|---|---|
| React | The user interface library | Builds the screens and responds to clicks and form input |
| Vite | The development/build tool | Runs the local app and prepares optimized static files for deployment |
| Cloudflare Pages | The website host | Serves the built HTML, JavaScript, CSS, and image files |
| Supabase Auth | The account service | Creates accounts, signs users in, and maintains sessions |
| Supabase Postgres | The database | Stores profiles, novel links, personal lists, collections, and reports |
| Row Level Security (RLS) | Database access rules | Enforces which users may view or change each row |
| Lucide React | Icon library | Supplies small icons used by buttons and navigation |
| Tailwind CSS and `src/index.css` | Styling tools | Define the responsive layout, colors, buttons, cards, and typography |

### Is there a custom backend server?

There is **no separate custom Node.js or Express server** in this project. The browser app calls Supabase directly through the Supabase JavaScript client. Supabase provides the authentication service, database API, and database-side security policies.

This is a common small-project architecture. It means there is no server process for the project owner to run, but it also means that database security must be correctly enforced by Supabase policies. The app does not rely on hiding database permissions inside browser code.

---

## 5. The backend data model

An **ER diagram** shows how database tables relate to each other. A line means that one record refers to another record.

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "has profile"
    PROFILES ||--o{ NOVELS : "submits"
    PROFILES ||--o{ READING_LISTS : "saves"
    NOVELS ||--o{ READING_LISTS : "appears in"
    PROFILES ||--o{ COLLECTIONS : "creates"
    COLLECTIONS ||--o{ COLLECTION_NOVELS : "contains"
    NOVELS ||--o{ COLLECTION_NOVELS : "is collected"
    PROFILES ||--o{ REPORTS : "files"
    NOVELS ||--o{ REPORTS : "is reported"
```

| Table | What it stores |
|---|---|
| `auth.users` | Supabase-managed account identity and authentication data |
| `profiles` | Public app profile information: user ID, display name, and `user`/`admin` role |
| `novels` | Link-directory entries and their metadata, submitter, and moderation state |
| `reading_lists` | A reader's selected reading status for a novel |
| `collections` | A reader's named personal collections |
| `collection_novels` | The many-to-many link between collections and novels |
| `reports` | Reports submitted about a novel and the reporting user |

### Important novel fields

- `title`, `url`, `author`, `genre`, `platform`, `status`, and optional `cover` describe the directory entry.
- `submitted_by` links it to the profile that submitted it.
- `state` is the moderation state: `pending`, `approved`, or `rejected`.
- `created_at` records when the database entry was created.
- Generated normalized fields help the database compare URLs and title/author values for duplicates.

The schema also sets allowed values and length limits. For example, genre and platform must be selected from known options, and a URL must begin with `http://` or `https://`.

### What happens when someone registers?

```mermaid
sequenceDiagram
    actor Reader
    participant UI as React sign-up form
    participant Auth as Supabase Auth
    participant DB as Postgres trigger
    participant Profile as profiles table

    Reader->>UI: Enters name, email, password
    UI->>UI: Checks form rules
    UI->>Auth: Creates the account
    Auth->>DB: Adds the new auth user
    DB->>Profile: Trigger creates a profile row
    Profile-->>UI: Profile is available to the app
```

The database trigger creates a profile when an Auth user is created. It cleans the proposed display name, supplies a fallback if it is too short, and adjusts it if the name is already taken. This keeps the profile record linked to the Auth account.

---

## 6. Security, explained for a beginner

### Authentication answers: "Who are you?"

Supabase Auth handles sign-up and sign-in. After login, Supabase provides the app with a session and user ID. The app uses that ID to show the appropriate profile and personal data.

### Authorization answers: "What are you allowed to do?"

The database uses Row Level Security policies. These policies are evaluated by Supabase when a request reaches the database; a hidden button or a browser-side check is not enough on its own.

The schema's rules include:

- Anyone can read approved novels.
- A reader can also see their own submissions, including pending and rejected entries.
- A signed-in user can insert a submission for their own account, normally as pending.
- Only an admin can approve, reject, or delete novels.
- A reader can manage only their own reading lists and collections.
- A signed-in reader can submit a report for themselves.
- Admins can view and dismiss reports.

### What is the public client key?

The browser uses a Supabase publishable/anon key to identify the project when it calls Supabase. It is designed to be included in a frontend app, so it is **not** the same as an administrator password. RLS policies must still restrict what the key can access.

The **service-role key is different**: it bypasses normal row-level restrictions and must never be placed in frontend code, a public repository, or this guide.

Local configuration belongs in an ignored `.env` file. `.env.example` is only a placeholder template. This guide deliberately includes no environment-file values.

---

## 7. How the frontend is organized

```text
ash/
|-- index.html                    Browser document and app root
|-- src/
|   |-- main.jsx                  Starts React and mounts the app
|   |-- App.jsx                   Screens, navigation, forms, and app state
|   |-- supabase.js               Creates the Supabase client from environment config
|   |-- supabaseData.js           Database read/write functions
|   `-- index.css                 Global styles and design tokens
|-- background images/            Local image used on home and sign-in screens
|-- supabase/
|   |-- schema.sql                Tables, constraints, trigger, grants, and RLS policies
|   `-- migrations/               Changes for an already-created database
|-- .env.example                  Safe placeholder configuration template
|-- package.json                  Dependencies and run/build commands
|-- vite.config.js                Vite configuration
`-- dist/                         Generated website files after a production build
```

`src/App.jsx` contains the main React components. `src/supabaseData.js` keeps database operations in one place, so the screen components do not have to repeat raw database request code. `src/supabase.js` reads the configured project URL and public client key.

The app's current navigation is controlled by React state inside the app rather than a URL-routing library. Choosing Browse, Profile, or Admin changes the displayed view without a full-page navigation.

---

## 8. How the app gets and changes data

When the app starts:

1. It checks that the Supabase URL and public key are configured.
2. It restores any existing Supabase sign-in session.
3. It loads profiles and novel entries.
4. If a reader is signed in, it also loads that reader's lists, collections, collection membership, and available reports.
5. React uses this data to render the visible screen.

When a reader changes something:

1. The screen calls a named operation in `src/supabaseData.js`.
2. The Supabase client sends a request to the database.
3. Postgres checks constraints and RLS policies.
4. The app reports an error if the request fails.
5. After a successful action, the app reloads the relevant library data so the screen reflects the database.

The database is the source of truth. The website does not use browser local storage as the main shared database.

---

## 9. Development and deployment

### Run the project locally

Requirements: Node.js and npm.

In PowerShell, from the project folder:

```powershell
npm.cmd install
Copy-Item .env.example .env
```

Then set the local `.env` values using the project's Supabase settings. Do not copy real values into this guide or commit them to a repository. Start the development server:

```powershell
npm.cmd run dev
```

Vite prints a local address, usually `http://localhost:5173`.

### Build the production website

```powershell
npm.cmd run build
```

Vite writes the production-ready static site to `dist/`. Cloudflare Pages serves those files. In the current setup, production was deployed by uploading the built files to Cloudflare Pages. The live site is at `https://ash-novel-library.pages.dev`.

The frontend needs its Supabase project URL and public client key when it is built. Keep secret server-only keys out of frontend settings and source files.

### Database setup and migrations

- `supabase/schema.sql` describes the tables, indexes, trigger, permissions, and RLS policies for a new database.
- `supabase/migrations/20261204_add_rejected_novel_state.sql` updates an existing database so the novel state constraint accepts `rejected`.
- A migration changes the database structure; it does not deploy the website files.
- A frontend build/deployment changes the website files; it does not automatically apply database migrations.

Keeping these two deployment steps separate prevents a common beginner mistake: updating the screen but forgetting the database rule it depends on.

---

## 10. A simple demonstration plan for a panel

This order tells a complete story without requiring the panel to understand the code first.

1. **Introduce the purpose:** "This is a community directory of links to novels on their original platforms. We do not host the chapters."
2. **Show the home page:** Point out the library theme, featured/latest approved entries, and Browse action.
3. **Show Browse:** Search for a title or author, then filter by genre, platform, or novel progress.
4. **Explain reader accounts:** Show the sign-in screen and describe its validation. Avoid displaying real passwords, private email addresses, or local environment values.
5. **Explain submission moderation:** Describe how a reader's new entry becomes pending, and why it is not immediately public.
6. **Show the admin view if an admin account is available:** Approve one pending entry, then explain that rejection retains the entry.
7. **Show the profile:** Explain the SUBMITTED and REJECTED tabs and how they give feedback to the person who submitted the link.
8. **Show Archive:** Explain reading statuses and personal collections.
9. **Close with security:** Point out that Supabase RLS, not just the visible buttons, limits database actions.

### Short panel introduction

> "ASH NOVEL'S LIBRARY is a community-managed directory for discovering novels. Readers can browse approved links, save works to personal reading lists and collections, and submit new links. Admins review submissions and reader reports. The site stores metadata and links, while the actual novels remain on their original platforms. React and Vite provide the frontend, Cloudflare Pages hosts the static website, and Supabase provides authentication and the PostgreSQL database with row-level security."

### Questions a panel may ask

**Does this website host novel chapters?**  
No. It stores metadata and links to the original reading platform.

**Why does a submission need approval?**  
Review prevents unverified entries from appearing in the public directory immediately and gives administrators a way to handle broken or inappropriate links.

**What happens to rejected submissions?**  
They remain in the database with a rejected state. The original submitter can see them in the REJECTED tab on their profile.

**Where is the backend?**  
The project has no separate custom server. Supabase Auth, the Supabase database API, Postgres constraints, and RLS policies provide backend services.

**How do you stop a normal reader from approving their own submission?**  
The database checks the user's role through RLS policies. Hiding the Admin button in the frontend improves the interface, but the database policy is the important access-control check.

**What does the public Supabase key do?**  
It lets the frontend identify which Supabase project to contact. It does not replace database permissions. RLS must be enabled and configured correctly.

**Are confirmation emails sent right now?**  
Email confirmation is currently disabled for the school-project configuration. The app uses Supabase Auth; Resend is not directly called by the frontend. A production setup should enable confirmation and configure a verified email sender.

**What would you improve next?**  
Possible next steps include a password-reset flow, an edit-and-resubmit flow for rejected entries, stronger production email verification, moderation audit history, and automated tests for the most important user journeys.

---

## 11. Glossary

| Term | Plain-language meaning |
|---|---|
| Frontend | The part of the website a person sees and interacts with |
| Backend | Services that handle accounts, data, and rules behind the screens |
| React component | A reusable piece of the interface, such as a form or novel card |
| Single-page application | A website that switches views without reloading a whole document each time |
| Database | An organized place to save and retrieve records |
| Table | A group of similar database records, like a spreadsheet tab |
| Row | One record in a database table |
| Primary key | A unique ID for one database record |
| Foreign key | A reference connecting one table's record to another |
| Trigger | A database action that runs automatically when a database event occurs |
| RLS | Row Level Security; database rules that restrict which rows a user may access |
| Migration | A recorded SQL change that updates an existing database |
| Build | The process of turning development files into optimized files for hosting |
| Environment variable | A configuration value supplied outside the source code |
| Publishable/anon key | A frontend project identifier intended to be used with proper database policies |
| Service-role key | A highly privileged server key that must not be exposed in a browser |

---

## 12. One final takeaway

The project separates responsibilities:

```text
React makes the experience.
Cloudflare Pages delivers the website.
Supabase manages accounts and stores the shared data.
Postgres policies enforce who can do what.
Original reading platforms host the novels.
```

This makes the project easier to explain: the browser displays the library, Supabase protects and stores its data, and the original platforms remain responsible for the reading content.
