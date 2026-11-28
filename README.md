# Dr. Prabir Ghosh — Academic Portal, Blog & Teaching Repository

A complete academic website, educational engineering blog, lecture notes repository, student portal, and full-featured admin CMS dashboard built with React, TypeScript, Tailwind CSS v4, and Firebase (Authentication, Firestore, and Storage).

## Key Features

- **Public Academic Website**: Homepage with faculty profile, teaching subjects showcase, latest blog articles, course repository, announcements, and newsletter signup.
- **Teaching Subjects & Unit Curriculum**: Organized subjects (Control Systems, Mobile Communication and Networks, Internet of Things, Wireless Communication, Signals & Systems, Embedded Systems & Sensor Interfacing) with unit-level notes, syllabus, references, and linked documents.
- **Educational Blog**: Full Markdown + LaTeX-style equation rendering (`$$...$$` / `$...$`), code blocks, tables, YouTube embeds, image embeds, search, category/tag filtering, reading time, and table of contents.
- **Access-Controlled Document Repository**: Real backend enforcement via Firestore Security Rules (`public`, `login_required`, `group_restricted`, `admin_only`), document preview modal, and download/view counters.
- **Student Portal (`/portal`)**: Personalized course materials filtered by student group membership, downloadable notes, bookmarking, profile summary, and email verification status.
- **Comprehensive Admin Dashboard (`/admin`)**:
  - Overview & live content statistics + one-click Firestore starter seeding
  - Full Blog CMS with rich formatting toolbar, auto-slug, draft/publish workflow, and live SEO checklist
  - Subject & Unit Manager
  - Document Repository Manager with Firebase Storage upload + Firestore inline fallback (`<= 650 KB`)
  - Custom CMS Pages & Biography Editor (with CV upload)
  - Student Management, Group Management & Fine-Grained Access Control
  - Media Library & Announcements Manager
  - Theme & Layout Customizer (5 academic color presets, font pairings, light/dark toggle, max-width, card radius)
  - SEO Metadata, Contact Inbox & Newsletter Subscriber Export (CSV)

---

## Local Development

```bash
npm install
npm run dev
```

The development server runs on `http://localhost:3000`.

### Production Build & Lint Check

```bash
npm run lint
npm run build
```

---

## Firebase Setup & Configuration

This applet includes a provisioned `firebase-applet-config.json` and deployed `firestore.rules`.

### 1. First-Time Admin Setup
1. Visit `/admin-login` (`#/admin-login`).
2. Sign in using the authorized faculty Google account (`g.prabironly@gmail.com`).
3. Open **Admin Dashboard → Overview** and click **Initialize Firestore with Starter Content** to populate sample subjects, placeholder biography, demo blog articles, and starter documents into Firestore.
4. Customize or replace all `[Placeholder]` / `[Demo Article]` / `[Sample Document]` items directly inside the Admin Dashboard.

### 2. Optional: Enable Email/Password Student Sign-In
By default, Google Sign-In is enabled. To also allow Email/Password student registration and password resets:
1. Open the [Firebase Console](https://console.firebase.google.com/) for your project.
2. Navigate to **Authentication → Sign-in method**.
3. Enable **Email/Password** and save.

### 3. Deploy Firebase Storage Rules (`storage.rules`)
Document uploads first attempt Firebase Storage (`uploadBytesResumable`) and automatically fall back to access-controlled Firestore `documentBlobs/{docId}` (for files `<= 650 KB`) if Storage rules are not yet deployed. For larger files (up to several MBs), deploy `storage.rules`:

```bash
firebase deploy --only storage
```

### 4. Re-deploying Firestore Security Rules
If you edit `firestore.rules`, validate with ESLint and deploy:

```bash
npx eslint firestore.rules
firebase deploy --only firestore:rules
```

> **Security Note**: Always review `firestore.rules` and `storage.rules` in your Firebase project before sharing broadly in production, especially when adjusting student registration policies or adding multi-admin roles.

---

## GitHub & GitHub Pages Deployment

The app uses `HashRouter` (`react-router-dom`), includes `public/404.html` redirect support, `public/robots.txt`, and `.github/workflows/deploy.yml` so subroutes work cleanly on GitHub Pages without 404 errors.

### Setup Steps
1. Push this repository to GitHub (`main` branch).
2. In your GitHub repository, open **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions** (do **not** choose "Deploy from a branch" on `main / (root)`, because serving raw unbuilt `/src/main.tsx` results in a blank white page).
3. Production builds default to relative `./` asset paths (`vite.config.ts`), so both the included `.github/workflows/deploy.yml` workflow and `gh-pages` deployments of `dist/` work seamlessly on project subpaths (`https://<username>.github.io/<repo-name>/`) and root domains.
4. Add your exact GitHub Pages hostname (e.g., `<your-github-username>.github.io`, without `https://` or `/<repo-name>`) under **Firebase Console → Project `promising-deployment-vkpm1` → Authentication → Settings → Authorized domains** so Google Sign-In popups work on the live GitHub Pages URL.

---

## Troubleshooting

- **`auth/unauthorized-domain`**: Open the exact Firebase project **`promising-deployment-vkpm1`** in Firebase Console → **Authentication → Settings → Authorized domains** and add your exact hostname (e.g., `<your-github-username>.github.io` or custom domain, without `https://` or path segments; do **not** add just `github.io`).
- **`auth/operation-not-allowed`**: Enable the Email/Password provider in Firebase Console → Authentication → Sign-in method (or sign in with Google).
- **Newsletter Dispatch**: Subscribers are stored securely in Firestore `newsletterSubscribers` and exportable as CSV from **Admin Dashboard → SEO, Inbox & Newsletter**. Automated bulk email delivery requires connecting an external email provider (e.g., MailerLite, Resend, or Cloud Functions).
