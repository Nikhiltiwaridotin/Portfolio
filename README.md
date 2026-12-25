# Portfolio Studio

Open https://nikhiltiwari.in/studio/ on a trusted device. The editor runs in your browser, without a Codespace. Use a fine-grained GitHub token limited to the Portfolio repository and Contents read/write. Keep it in a password manager. Never commit it. Choose Remember this device on each trusted browser to encrypt the token locally with a Studio password of at least 14 characters. Lock Studio when finished. Use Forgot password or changed token to replace a saved login. Forget this device removes the login and keeps drafts. Without Remember, reload or sign out to clear access.

Save draft stores work in IndexedDB on this device. Clearing browser storage removes local drafts. Export & backup transfers drafts and media between devices. Use the old private workspace only to retrieve an earlier backup. Do not publish from that workspace.

Prepare site validates the public entries and renders the portfolio in the browser. Preview is a layout check with scripts disabled. Publish creates a commit on main using the GitHub Git Data API. The update is non-forced and based on the last loaded revision. Published content, included files and Git history are public. The source of truth for future edits is main's studio/content.json and media folder.

Run npm ci and npm run build:studio using Node 22. The Studio build compiles the existing Astro components and packages the editor into dist/studio. When upgrading an installed editor, deploy index.html, editor.css and editor.js only. Do not overwrite studio/content.json with the bootstrap snapshot. Keep the fonts in assets. The main branch contains the static site and the studio branch contains the editor source.
