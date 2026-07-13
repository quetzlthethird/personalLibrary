# Co-Authored by Claude <noreply@anthropic.com>"

# Book List App - Setup

## Files
- `index.html` — page structure and Vue template
- `app.js` — all Vue + Firebase logic (auth, Firestore reads/writes)
- `firebase-config.js` — your Firebase project's config

## 1. Configure Firebase
Open `firebase-config.js` and replace the placeholder values with your
real Firebase project config (Firebase Console -> Project Settings ->
General -> Your apps -> SDK setup and config).

## 2. Run locally
Because this uses ES module `import`/`export`, opening `index.html`
directly by double-clicking it (file://) will fail due to browser
CORS restrictions on modules. You need to serve the folder over
http instead. From inside the `book-app` folder, run one of:

    npx serve .
    # or
    python3 -m http.server 8000

Then open the printed URL (e.g. http://localhost:8000) in your browser.

## 3. Deploy (optional)
Any static host works since there's no server-side code — Firebase
Hosting, Netlify, GitHub Pages, Vercel, etc. Just upload all three
files together (same folder).
