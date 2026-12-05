MAC ME CRAZY DINER

Files: index.html, style.css, script.js, firestore.rules (keep the first three together).

RUN: do NOT double-click index.html. Use VS Code "Live Server" (right-click index.html
-> Open with Live Server) or run: python -m http.server 8000
then open http://localhost:8000

FIREBASE SETUP (required for sign in, bookings, orders and messages)
1. Authentication -> Sign-in method -> enable Email/Password.
2. Firestore Database -> Create database.
3. Firestore -> Rules -> replace everything with the contents of firestore.rules -> Publish.
4. If you host the site online: Authentication -> Settings -> Authorized domains -> add your domain.

FEATURES
- Menu filter and cart (add, remove, change quantity)
- Sign in / Create account / Forgot password / Sign out
- Signed-in users see their recent reservations and orders
- Reservations, orders and contact messages are saved to Firestore
  ("reservations", "orders", "messages"). Guests can send them too.
- View them in Firebase Console -> Firestore Database -> Data

BEFORE GOING LIVE
- No online payment: orders are pay-at-counter pickup.
- Check order totals against the menu: they are calculated in the browser.
- You get no email/SMS alert for new bookings or orders; check the console.
- Replace the placeholder phone, email and Instagram/Facebook/WhatsApp links.
- Anyone can submit the forms; consider enabling Firebase App Check against spam.
