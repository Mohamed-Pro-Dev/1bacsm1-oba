# OBA.01 — 1BACSM1 Academic Command Center
**Lycée Qualifiant Omar Ibn Abdellaziz, Oujda · 1 ع ر 1 · 2026–2027**

Seven independent HTML pages, one CSS theme, modular JavaScript, zero build steps. The supplied timetable is the source of truth (25 séances, 32 hours per week, no Sunday classes). All teacher names start blank. The vacation data uses the 15 entries supplied in the project brief; the three lunar holidays remain estimated until Moroccan authorities confirm the dates. Starter chapter titles are editable suggestions, and the coefficients are exactly the requested defaults, not independently verified school policy.

## Current configured project (9 December 2026)

The Firebase app `oba-1bacsm1-2026-2027` is already registered. The web configuration and admin UID are already included. Cloud Firestore is on the free Spark plan (Madrid, europe-southwest1), and the included Firestore rules were published. Both Email/Password and Google sign-in providers are enabled. Rules simulator confirmed public test reads, visitor and other-UID delete denial, and admin-UID delete permission.

After publishing to GitHub Pages, add its hostname to Firebase Authentication → Settings → Authorized domains. For local testing, add localhost if needed. Open the website's Tests page, sign in with the existing admin email/password, then click **Link Google account** and choose your own Google account. This links both methods to the same UID. Afterwards, **Continue with Google** can be used directly. If Google login returns a different UID, the site signs that account out; it never grants admin permissions by email alone. Popup sign-in requires a browser allowing the Google popup. No password is included in the files.

The Firebase setup steps below are retained for reference; do not repeat project creation or replace the correct UID. GitHub Pages is not yet published. Test actual login, account linking, and test creation from the deployed website before sharing it with the class.

## 1 — Run locally

Extract this archive. Open a terminal in the folder containing `index.html`. On Athena OS / Arch Linux:

```bash
python3 -m http.server 8000
```

Open http://localhost:8000/ in your browser. Avoid double-clicking HTML files (ES modules need an HTTP server). All personal tools work immediately without Firebase. The shared test board intentionally displays a configuration notice until connected; it does not invent fake tests.

## 2 — Create Firebase project

1. Visit https://console.firebase.google.com/ and create a project (Analytics is optional).
2. Project Overview → Add app → Web (the `</>` icon). Register a web app.
3. Copy the **web configuration object** provided by Firebase (not Admin SDK credentials).
4. Open `js/config.js`, locate `FIREBASE_CONFIG`, and replace its empty values with the supplied web configuration. Do not remove the export.
5. Build → Firestore Database → Create database. Choose a region, then start in production mode.
6. Build → Authentication → Get started → Sign-in method → Email/Password → Enable.
7. Authentication → Users → Add user. Enter your own admin email and a strong unique password. Copy that user's UID.
8. Replace `ADMIN_UID` (in `js/config.js`) with this UID.
9. Firestore Database → Rules. Copy the full contents of `firestore.rules`, replacing **REPLACE_WITH_ADMIN_UID** with the SAME UID. Publish the rules. Do not use permissive test-mode rules.
10. Authentication → Settings → Authorized domains. Add your GitHub Pages host (e.g. `YOUR-USERNAME.github.io`) and, if needed, `localhost` for local testing. No URL path.

The Firebase SDK is loaded from Google's CDN at the pinned version in `config.js`. The config and UID are public identifiers, not secrets. Never paste your password, service-account JSON, or private API keys into GitHub. Set or reset your admin password in the Firebase console, not in JavaScript. Browser UI restrictions are not the security boundary: Firestore enforces the UID rule even if someone modifies JavaScript or creates their own account.

The `tests` collection is created automatically by the first successful test publication. Test records contain only subject, title, chapters, date, time, and room. Anyone who knows the project can read the public test collection; avoid names, grades, personal details, or private information there. All other collections are denied. Check Firestore usage and quotas in the Firebase console.

## 3 — Verify Firebase before sharing

- Open tests.html, click Admin / Add Test, enter your Firebase email/password.
- Publish a harmless test announcement, verify it appears on both dashboard and tests page.
- Open a separate private browsing window. Confirm the announcement is visible without a login and controls are locked.
- Edit the announcement in the admin window; verify the reader updates live. Delete the test announcement.
- In Firestore Rules Playground, simulate unauthenticated read on `/tests/sample` (allow), unauthenticated delete (deny), wrong authenticated UID delete (deny), and admin UID delete (allow). For create/update supply a valid six-field document. Do not share before rules are verified.

## 4 — Deploy to GitHub Pages

1. Create a public repository on GitHub, e.g. `1bacsm1-oba`.
2. Upload everything **inside** the extracted project folder to the root of that repository, keeping `css/` and `js/` intact. Include `.nojekyll`. Do not upload the ZIP itself as the website.
3. Commit to `main`.
4. In the repository, Settings → Pages → Build and deployment → Source: Deploy from a branch.
5. Select branch `main` and folder `/(root)`. Save.
6. Once published, open the URL shown in Pages. It will typically be `https://YOUR-USERNAME.github.io/1bacsm1-oba/`.
7. Test the seven navigation links on desktop and mobile; publish a test using Firebase admin and verify public read in a private browser. Share only the site URL.

Optional shell workflow for an empty repository (replace YOUR-USERNAME):

```bash
git init
git add .
git commit -m "Launch OBA 1BACSM1 command center"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/1bacsm1-oba.git
git push -u origin main
```

## 5 — Daily operations and ownership

- **Dashboard**: live Oujda date/time, current or next séance, upcoming DS, mastery and due reviews.
- **Timetable**: filter by day/subject; enable Edit Timetable to change local slots or enter teacher names. Permanent class-wide edits belong in `TIMETABLE_DATA` in config.js. Personal edits override the defaults until restored.
- **Vacances**: lunar holiday dates are editable locally or class-wide in `VACATION_DATA`. Overlapping holidays are all shown and alert suppression remains active until the latest end.
- **Preview**: use 2026-12-14 at 09:00 for a school day, 2026-12-09 for the second break, 2026-12-20 for Sunday Reset. All browser notifications are silenced during preview. Changes to school data in preview are still real local edits.
- **Subjects**: starter chapters are editable; set status, log a study date, or press Studied today. The next review is +1 day; then Reviewed advances by +3,+7,+14 days from the actual review date, continuing every 14 days thereafter. Custom review dates override the next due date. Mastery is the mean of the four equally spaced progress stages.
- **Planner**: create dated study blocks, optionally add start time, and check off finished blocks. Select any break for its individual days. Review alerts still work on breaks, but class alerts never fire during a vacation or Sunday.
- **Error Bank**: record exact corrections and track unresolved subjects/topics.
- **Moyenne**: equal weight for individual marks within each subject, or use a direct average if your teacher uses a different calculation. Overall = sum(average × coefficient) / sum(entered coefficients). Empty subjects are excluded, zeros included. A partial moyenne is provisional. Coefficients are editable.
- **Tests**: students can read upcoming tests without login; admin can create/edit/delete directly through Firebase. Archive switch includes historical tests. Firebase data is the only shared feature.
- **Privacy and reminders**: personal data persists via localStorage in the current browser/origin, not across devices. Clearing site data clears it. Preview, theme, notification settings and local timetable edits also persist. Alerts are best-effort while an app tab is open; this static app has no background push service. Browser permission is optional, in-app reminders work without it. Sunday and holidays suppress all classroom alerts; configured academic term is Sep 1, 2026–Jun 30, 2027 (guardrail, not a supplied official term boundary).

## 6 — Maintenance & verification

`js/config.js` exports TIMETABLE_DATA, VACATION_DATA, SUBJECTS_CONFIG, FIREBASE_CONFIG, ADMIN_UID, and the SDK version. `js/core.js` contains date handling, storage, notifications, grades, and review logic. Other modules correspond to the seven pages. CSS is responsive with light and dark themes. Relative paths support repository subdirectories on GitHub Pages.

If you have Node.js (optional; not needed to run or deploy the app), run:

```bash
npm test
```

## Official setup references

- Firebase web setup: https://firebase.google.com/docs/web/setup
- Firebase CDN modules: https://firebase.google.com/docs/web/alt-setup
- Firebase email/password authentication: https://firebase.google.com/docs/auth/web/password-auth
- Firestore security rules: https://firebase.google.com/docs/firestore/security/get-started
- Firestore realtime listeners: https://firebase.google.com/docs/firestore/query-data/listen
- GitHub Pages publishing: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

Timetable, vacation list, and coefficient data: user-provided 1BACSM1 2026–2027 project brief. Independent student project, not an official school website.

### Checks performed during creation

Core logic assertions passed for 25 sessions / 32 hours, 15 inclusive holidays, school-vs-Sunday behavior, overlapping holidays, revision stages, and weighted moyenne. All seven HTML files were checked for local asset paths and unique IDs. All application modules except the DOM bootstrap were imported successfully in a JavaScript runtime. A local browser-server test could not run because the creation environment disallowed opening a local socket. Live Firestore access, auth, and browser notification permission require your own project and browser; perform the launch checklist above.

## Mise à jour — Bibliothèque et espace enseignant

1. Dans la console du projet Firebase existant, ouvrez **Firestore Database → Rules**. Comparez les règles actuelles au fichier `firestore.rules` fourni. Conservez vos éventuelles règles personnalisées et publiez les nouvelles règles. Les règles des contrôles existants sont incluses.
2. Déposez le contenu décompressé à la racine de la branche publiée par GitHub Pages. Gardez le dossier `js` et le dossier `css`. Les données personnelles déjà enregistrées restent accessibles sur le même navigateur et à la même adresse.
3. Pour habiliter un enseignant : demandez-lui de se connecter une première fois avec Google, vérifiez son identité auprès de l’établissement et retrouvez son UID dans **Authentication → Users**. Dans **Firestore → Data**, créez un document dans la collection `teachers`, avec cet UID comme identifiant et un champ `approved` booléen égal à `true`. Seule la console du projet peut attribuer les rôles. Supprimez le document pour retirer l’accès enseignant.
4. Testez avec deux comptes : l’élève publie une question ou une photo, l’enseignant répond depuis **Espace enseignant**, puis l’élève retrouve la réponse dans la bibliothèque. Testez le changement Français / English et le retour à la page d’accueil.

Les utilisateurs connectés avec Google peuvent consulter et publier. L’accès étudiant est ouvert à tout compte Google disposant du lien. Le rôle enseignant nécessite une habilitation individuelle. Les publications et questions sont visibles par tous les utilisateurs connectés. Chaque auteur peut retirer ses publications, et l’administrateur peut modérer tout le catalogue. Les contrôles restent accessibles publiquement.

Les photos sont redimensionnées et réencodées en JPEG dans le navigateur, puis enregistrées séparément du catalogue dans Firestore. Elles sont chargées à la demande. Aucun service de stockage supplémentaire n’est requis. Les publications, les consultations et les photos consomment le quota Firestore du projet. Pour la présentation, utilisez une photo du tableau sans élèves, noms ni données personnelles.

Documentation Firebase : https://firebase.google.com/docs/firestore/manage-data/transactions et https://firebase.google.com/docs/firestore/security/rules-conditions

## Portail avec admissions et invitations (version actuelle)
Cette version remplace la procédure précédente utilisant la collection teachers. Publiez les règles incluses avec le nouveau site. Les anciens contrôles et publications restent dans leurs collections. Les comptes existants créent leur profil lors du premier accès. L’appartenance à l’ancienne collection teachers ne donne aucun rôle dans le nouveau portail.

L’administrateur se connecte avec son compte Firebase existant depuis Bibliothèque ou Espace enseignant. Il traite les demandes de la classe et génère une invitation individuelle à transmettre directement à chaque professeur. Chaque lien fonctionne une seule fois. L’enseignant choisit Google ou e-mail et mot de passe, renseigne son nom et sa matière, puis publie ses cours. Les numéros de liste sont visibles du seul élève concerné et de l’administration. Une demande refusée peut être réexaminée dans la file d’administration.

Les PDF et les fichiers audio sont limités à 640 Ko chacun. Le micro nécessite HTTPS et une autorisation du navigateur. Le tableau des contrôles reste public. Les échanges sont affichés dans les discussions du cours.
