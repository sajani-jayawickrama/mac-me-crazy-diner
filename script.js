// Mac Me Crazy Diner
// The menu, cart and navigation work on their own. Firebase is loaded
// separately, so a network or Firebase problem can't break the whole page.

const FIREBASE = "https://www.gstatic.com/firebasejs/12.19.0";

const firebaseConfig = {
    apiKey: "AIzaSyBnTukIamSWwMywOxtd2wdnkomh7HyuT40",
    authDomain: "mac-me-crazy-diner-6e1f3.firebaseapp.com",
    projectId: "mac-me-crazy-diner-6e1f3",
    storageBucket: "mac-me-crazy-diner-6e1f3.firebasestorage.app",
    messagingSenderId: "580263298224",
    appId: "1:580263298224:web:616f6fbf631715f42a6775",
    measurementId: "G-JE25ZX7VN7"
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

// Browser storage can be blocked or contain bad data, so always guard it
const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch { /* ignore */ } },
    remove(key) { try { localStorage.removeItem(key); } catch { /* ignore */ } }
};

let toastTimer;
function showToast(text) {
    const toast = $("#toast");
    toast.textContent = text;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function setMessage(element, base, text, type = "") {
    element.textContent = text;
    element.className = `${base} ${type}`.trim();
}

// ---------- Navigation ----------

const nav = $("#mainNav");
const toggle = $("#mobileToggle");

function setNav(open) {
    nav.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
}

toggle.addEventListener("click", () => setNav(!nav.classList.contains("open")));
$$("nav a").forEach((link) => link.addEventListener("click", () => setNav(false)));

// ---------- Menu filter ----------

$$(".filter").forEach((button) => {
    button.addEventListener("click", () => {
        $$(".filter").forEach((item) => item.classList.toggle("active", item === button));
        const category = button.dataset.filter;
        $$(".dish-card").forEach((card) => {
            card.classList.toggle("hidden", category !== "all" && card.dataset.category !== category);
        });
    });
});

// ---------- Cart ----------

// Names and prices always come from the menu on the page, not from storage
const menu = new Map(
    [...$$(".add-cart")].map((b) => [b.dataset.name, Number(b.dataset.price)])
);

function loadCart() {
    try {
        const saved = JSON.parse(store.get("macCrazyCart") || "[]");
        return saved
            .filter((i) => menu.has(i?.name) && Number.isInteger(i.qty) && i.qty > 0)
            .map((i) => ({ name: i.name, price: menu.get(i.name), qty: Math.min(i.qty, 50) }));
    } catch {
        return [];
    }
}

let cart = loadCart();

const rupees = (value) => "Rs. " + value.toLocaleString("en-LK");
const cartTotal = () => cart.reduce((sum, i) => sum + i.price * i.qty, 0);

function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
}

function changeQty(name, step) {
    const item = cart.find((i) => i.name === name);
    if (!item) return;
    item.qty = Math.min(item.qty + step, 50);
    cart = cart.filter((i) => i.qty > 0);
    renderCart();
}

function renderCart() {
    $("#cartCount").textContent = cart.reduce((n, i) => n + i.qty, 0);
    $("#cartTotal").textContent = rupees(cartTotal());
    store.set("macCrazyCart", JSON.stringify(cart));

    const list = $("#cartItems");
    list.replaceChildren();

    if (!cart.length) {
        list.append(element("p", "Your cart is empty. Add something delicious.", "empty"));
        return;
    }

    cart.forEach((item) => {
        const row = element("div", "", "cart-item");
        const info = element("div");
        info.append(element("h4", item.name), element("p", `${rupees(item.price)} × ${item.qty}`));

        const controls = element("div", "", "qty");
        [["−", -1, "Remove one"], ["+", 1, "Add one"], ["Remove", -item.qty, "Remove all"]]
            .forEach(([label, step, title]) => {
                const button = element("button", label);
                button.type = "button";
                button.setAttribute("aria-label", `${title}: ${item.name}`);
                if (label === "Remove") button.style.cssText = "width:auto;border:0;color:#a34d3b";
                button.addEventListener("click", () => changeQty(item.name, step));
                controls.append(button);
            });

        row.append(info, controls);
        list.append(row);
    });
}

$$(".add-cart").forEach((button) => {
    button.addEventListener("click", () => {
        const { name } = button.dataset;
        if (cart.some((i) => i.name === name)) {
            changeQty(name, 1);
        } else {
            cart.push({ name, price: menu.get(name), qty: 1 });
            renderCart();
        }
        $("#checkoutMessage").textContent = "";
        showToast(name + " added to cart");
    });
});

function setCart(open) {
    $("#cartPanel").classList.toggle("open", open);
    $("#backdrop").classList.toggle("show", open);
}

$("#cartOpen").addEventListener("click", () => { setNav(false); setCart(true); });
$("#cartClose").addEventListener("click", () => setCart(false));
$("#backdrop").addEventListener("click", () => setCart(false));
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { setCart(false); setNav(false); }
});

renderCart();

// ---------- Reservation date and time ----------

const rDate = $("#rDate");
const rTime = $("#rTime");

// Local date (toISOString() gives the UTC date, which is "yesterday"
// in Sri Lanka between midnight and 5:30 AM)
function today() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function minutesOf(label) {
    const [, h, m, half] = label.match(/(\d+):(\d+) (AM|PM)/);
    return (Number(h) % 12 + (half === "PM" ? 12 : 0)) * 60 + Number(m);
}

// Grey out times that have already passed today
function updateTimes() {
    rDate.min = today();
    const now = new Date();
    const current = now.getHours() * 60 + now.getMinutes();
    [...rTime.options].forEach((option) => {
        if (!option.value) return;
        option.disabled = rDate.value === today() && minutesOf(option.value) <= current;
    });
    if (rTime.selectedOptions[0]?.disabled) rTime.value = "";
}

rDate.addEventListener("change", updateTimes);
rTime.addEventListener("focus", updateTimes);
updateTimes();

// ---------- Password show / hide, remembered email ----------

const password = $("#signinPassword");

$("#togglePassword").addEventListener("click", (e) => {
    const show = password.type === "password";
    password.type = show ? "text" : "password";
    e.target.textContent = show ? "Hide" : "Show";
    e.target.setAttribute("aria-label", show ? "Hide password" : "Show password");
});

const savedEmail = store.get("macCrazyRememberEmail");
if (savedEmail) {
    $("#signinEmail").value = savedEmail;
    $("#rememberMe").checked = true;
}

// ---------- Firebase ----------

async function loadFirebase() {
    const [appMod, authMod, dbMod] = await Promise.all([
        import(`${FIREBASE}/firebase-app.js`),
        import(`${FIREBASE}/firebase-auth.js`),
        import(`${FIREBASE}/firebase-firestore.js`)
    ]);
    const app = appMod.initializeApp(firebaseConfig);
    return { auth: authMod.getAuth(app), db: dbMod.getFirestore(app), a: authMod, f: dbMod };
}

const firebaseReady = loadFirebase().catch((error) => {
    throw Object.assign(error, { code: "unavailable" });
});

// Firestore waits forever if it can't reach the server, so give up after 15s
function withTimeout(promise) {
    let timer;
    const limit = new Promise((_, reject) => {
        timer = setTimeout(() => reject(Object.assign(new Error("Timed out"), { code: "timeout" })), 15000);
    });
    return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
}

function explain(error) {
    const messages = {
        "auth/invalid-credential": "Incorrect email or password.",
        "auth/wrong-password": "Incorrect email or password.",
        "auth/user-not-found": "Incorrect email or password.",
        "auth/invalid-email": "Please enter a valid email address.",
        "auth/email-already-in-use": "That email already has an account. Try signing in.",
        "auth/weak-password": "Password is too weak. Use at least 6 characters.",
        "auth/too-many-requests": "Too many attempts. Please try again later.",
        "auth/network-request-failed": "No connection. Check your internet and try again.",
        "auth/operation-not-allowed": "Email sign-in is not enabled in Firebase yet.",
        "unavailable": "Online services are unavailable right now. Please check your connection or call us.",
        "permission-denied": "The database refused this. Publish firestore.rules in the Firebase Console.",
        "timeout": "This is taking too long. Check your connection, or call us to confirm."
    };
    return messages[error?.code] || "Something went wrong. Please try again.";
}

async function save(collectionName, data) {
    const { auth, db, f } = await withTimeout(firebaseReady);
    await withTimeout(f.addDoc(f.collection(db, collectionName), {
        ...data,
        uid: auth.currentUser?.uid ?? null,
        createdAt: f.serverTimestamp()
    }));
    if (auth.currentUser) showHistory(auth.currentUser);
}

// Disables the button while work is running, so nothing is sent twice
function onSubmit(form, handler) {
    let busy = false;
    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (busy) return;
        busy = true;
        const button = form.querySelector("[type=submit]");
        button.disabled = true;
        try { await handler(); }
        finally { busy = false; button.disabled = false; }
    });
}

// ---------- Reservation ----------

onSubmit($("#reservationForm"), async () => {
    const message = $("#reservationMessage");
    const name = $("#rName").value.trim();
    updateTimes();
    if (!name || !rTime.value || rDate.value < today()) {
        setMessage(message, "form-message full", "Please enter your name and choose a future date and time.", "error");
        return;
    }
    setMessage(message, "form-message full", "Sending...");
    try {
        await save("reservations", {
            name,
            guests: $("#rGuests").value,
            date: rDate.value,
            time: rTime.value,
            request: $("#rRequest").value,
            status: "pending"
        });
        $("#reservationForm").reset();
        updateTimes();
        setMessage(message, "form-message full", `Thanks ${name}! Your reservation request has been received.`);
        showToast("Reservation request sent");
    } catch (error) {
        console.error("Reservation error:", error);
        setMessage(message, "form-message full", explain(error), "error");
    }
});

// ---------- Contact ----------

onSubmit($("#contactForm"), async () => {
    const name = $("#cName").value.trim();
    const email = $("#cEmail").value.trim();
    const text = $("#cMessage").value.trim();
    if (!name || !text) {
        showToast("Please fill in your name and message.");
        return;
    }
    try {
        await save("messages", { name, email, message: text });
        $("#contactForm").reset();
        showToast(`Thanks ${name}! We'll get back to you soon.`);
    } catch (error) {
        console.error("Contact error:", error);
        showToast(explain(error));
    }
});

// ---------- Checkout (pickup order, pay at the counter) ----------

onSubmit($("#checkoutForm"), async () => {
    const message = $("#checkoutMessage");
    const name = $("#oName").value.trim();
    const phone = $("#oPhone").value.trim();
    if (!cart.length) {
        setMessage(message, "checkout-message", "Your cart is empty.", "error");
        return;
    }
    if (!name) {
        setMessage(message, "checkout-message", "Please enter your name.", "error");
        return;
    }
    setMessage(message, "checkout-message", "Placing your order...");
    const sent = cart.map((i) => ({ ...i }));
    try {
        await save("orders", { name, phone, items: sent, total: cartTotal(), status: "pending" });
        // Remove only what was ordered, in case more was added while sending
        sent.forEach((i) => changeQty(i.name, -i.qty));
                const summary = sent.map((i) => `${i.qty} × ${i.name}`).join(", ");
        const paid = sent.reduce((sum, i) => sum + i.price * i.qty, 0);
        setMessage(message, "checkout-message", `Thanks ${name}! Your order has been received: ${summary}. Total to pay at the counter: ${rupees(paid)}.`);
    } catch (error) {
        console.error("Order error:", error);
        setMessage(message, "checkout-message", explain(error), "error");
    }
});

// ---------- Accounts ----------

const signinMessage = $("#signinMessage");
const say = (text, type) => setMessage(signinMessage, "signin-message", text, type);

// A problem saving the profile must not make a successful sign-in look failed
async function saveProfile({ db, f }, user) {
    try {
        const ref = f.doc(db, "users", user.uid);
        const snapshot = await withTimeout(f.getDoc(ref));
        const data = { uid: user.uid, email: user.email, lastLogin: f.serverTimestamp(), loginCount: f.increment(1) };
        if (!snapshot.exists()) Object.assign(data, { role: "customer", createdAt: f.serverTimestamp() });
        await withTimeout(f.setDoc(ref, data, { merge: true }));
    } catch (error) {
        console.error("Profile save error:", error);
    }
}

async function authenticate(create) {
    const email = $("#signinEmail").value.trim();
    if (!$("#signinForm").reportValidity()) return;
    say(create ? "Creating your account..." : "Signing in...");
    try {
        const fb = await withTimeout(firebaseReady);
        const remember = $("#rememberMe").checked;
        // "Remember me" keeps you signed in after the browser is closed
        await fb.a.setPersistence(fb.auth, remember ? fb.a.browserLocalPersistence : fb.a.browserSessionPersistence);
        const method = create ? fb.a.createUserWithEmailAndPassword : fb.a.signInWithEmailAndPassword;
        const { user } = await method(fb.auth, email, password.value);
        if (remember) store.set("macCrazyRememberEmail", email);
        else store.remove("macCrazyRememberEmail");
        password.value = "";
        say("");
        showToast(create ? "Welcome to Mac Me Crazy Diner!" : "Welcome back!");
        await saveProfile(fb, user);
    } catch (error) {
        console.error("Sign in error:", error);
        say(explain(error), "error");
    }
}

onSubmit($("#signinForm"), () => authenticate(false));

let creating = false;
$("#createAccountLink").addEventListener("click", async (event) => {
    event.preventDefault();
    if (creating) return;
    creating = true;
    await authenticate(true);
    creating = false;
});

$("#forgotPassword").addEventListener("click", async (event) => {
    event.preventDefault();
    const input = $("#signinEmail");
    if (!input.value.trim() || !input.checkValidity()) {
        say("Please enter your email address first.", "error");
        return;
    }
    try {
        const { auth, a } = await withTimeout(firebaseReady);
        await a.sendPasswordResetEmail(auth, input.value.trim());
        say("If that email has an account, a reset link is on its way.", "success");
    } catch (error) {
        console.error("Password reset error:", error);
        say(explain(error), "error");
    }
});

async function logout() {
    try {
        const { auth, a } = await firebaseReady;
        await a.signOut(auth);
        showToast("You have been signed out.");
    } catch (error) {
        console.error("Sign out error:", error);
        showToast("Sign out failed.");
    }
}

async function showHistory(user) {
    const { auth, db, f } = await firebaseReady;
    const sections = [
        ["reservations", "#myReservations", (r) => `${r.date} at ${r.time} · ${r.guests} · ${r.status}`],
        ["orders", "#myOrders", (o) => `${o.items.map((i) => `${i.qty} × ${i.name}`).join(", ")} · ${rupees(o.total)} · ${o.status}`]
    ];
    for (const [name, target, describe] of sections) {
        const list = $(target);
        let lines;
        try {
            const result = await withTimeout(f.getDocs(
                f.query(f.collection(db, name), f.where("uid", "==", user.uid))
            ));
            lines = result.docs.map((d) => d.data())
                .sort((x, y) => (y.createdAt?.seconds ?? 0) - (x.createdAt?.seconds ?? 0))
                .slice(0, 5)
                .map(describe);
            if (!lines.length) lines = ["Nothing yet."];
        } catch (error) {
            console.error(`Could not load ${name}:`, error);
            lines = ["Could not load. " + explain(error)];
        }
        if (auth.currentUser?.uid !== user.uid) return; // signed out meanwhile
        list.replaceChildren(...lines.map((line) => element("li", line)));
    }
}

const authLink = $("#authLink");

authLink.addEventListener("click", (event) => {
    if (authLink.dataset.signedIn) {
        event.preventDefault();
        logout();
    }
});
$("#signOutButton").addEventListener("click", logout);

firebaseReady.then(({ auth, a }) => {
    a.onAuthStateChanged(auth, (user) => {
        authLink.textContent = user ? "Sign Out" : "Sign In";
        authLink.title = user ? "Signed in as " + user.email : "";
        authLink.dataset.signedIn = user ? "yes" : "";
        $("#accountPanel").hidden = !user;
        $("#signinPanel").hidden = Boolean(user);
        $("#accountEmail").textContent = user?.email ?? "";
        $$(".account-list").forEach((list) => list.replaceChildren());
        if (user) showHistory(user);
    });
}).catch((error) => {
    console.error("Firebase failed to load:", error);
    showToast("Online booking and sign-in are unavailable right now.");
});
