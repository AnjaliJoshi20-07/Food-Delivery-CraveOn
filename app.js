// ---------- Helpers ----------
const $ = id => document.getElementById(id);
const rupee = n => "₹" + n;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem("craveon-" + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("craveon-" + k, JSON.stringify(v)); } catch { toast("Browser storage is unavailable, so changes won't be saved.", "error"); } },
};
function toast(msg, type = "ok") {
  const t = document.createElement("div");
  t.className = "t " + type;
  t.textContent = (type === "error" ? "⚠ " : "✓ ") + msg;
  $("toasts").appendChild(t);
  setTimeout(() => t.remove(), 2800);
}

// ---------- Data ----------
const RESTS = [
  [1, "Spice Route", "North Indian, Biryani", 4.5], [2, "Slice House", "Pizza", 4.2],
  [3, "Wok Wonders", "Chinese", 4.0], [4, "Burger Barn", "Burgers", 4.3],
  [5, "Marwar Rasoi", "Rajasthani", 4.6], [6, "Sweet Tooth Café", "Desserts, Drinks", 4.4],
].map(([id, name, cuisine, rating]) => ({ id, name, cuisine, rating }));
const restOf = id => RESTS.find(r => r.id === id);
const BG = { "North Indian": "#ffe8d6", Biryani: "#fff3c4", Pizza: "#ffdede", Chinese: "#e4f5e8", Burgers: "#ffe9cc", Rajasthani: "#f3e6ff", Desserts: "#ffe1ec", Drinks: "#dff1ff" };
const DISHES = [
  [1, "Paneer Butter Masala", "North Indian", 260, "🍛", "30 min", 1, 4.4], [2, "Chicken Biryani", "Biryani", 320, "🍚", "35 min", 1, 4.6],
  [3, "Veg Dum Biryani", "Biryani", 240, "🥘", "35 min", 1, 4.2], [4, "Margherita Pizza", "Pizza", 299, "🍕", "25 min", 2, 4.3],
  [5, "Peppy Paneer Pizza", "Pizza", 349, "🍕", "25 min", 2, 4.1], [6, "Steamed Veg Momos", "Chinese", 120, "🥟", "20 min", 3, 4.0],
  [7, "Hakka Noodles", "Chinese", 180, "🍜", "25 min", 3, 3.9], [8, "Classic Cheeseburger", "Burgers", 199, "🍔", "20 min", 4, 4.3],
  [9, "Crispy Chicken Burger", "Burgers", 229, "🍔", "20 min", 4, 4.4], [10, "Dal Baati Churma", "Rajasthani", 280, "🍲", "40 min", 5, 4.7],
  [11, "Gatte ki Sabzi", "Rajasthani", 220, "🥣", "35 min", 5, 4.5], [12, "Gulab Jamun (2 pcs)", "Desserts", 90, "🍮", "15 min", 6, 4.5],
  [13, "Chocolate Brownie", "Desserts", 130, "🍫", "15 min", 6, 4.4], [14, "Masala Chai", "Drinks", 50, "☕", "10 min", 6, 4.3],
  [15, "Mango Lassi", "Drinks", 90, "🥤", "10 min", 6, 4.6],
].map(([id, name, cat, price, emoji, time, rest, rating]) => ({ id, name, cat, price, emoji, time, rest, rating, bg: BG[cat] }));
const dishOf = id => DISHES.find(d => d.id === id);
const NONVEG = [2, 9];
const CATEGORIES = ["All", ...new Set(DISHES.map(d => d.cat))];
const PRICE = { any: () => true, lt150: p => p < 150, mid: p => p >= 150 && p <= 300, gt300: p => p > 300 };
const SORTS = { rel: () => 0, rating: (a, b) => b.rating - a.rating, plh: (a, b) => a.price - b.price, phl: (a, b) => b.price - a.price, time: (a, b) => parseInt(a.time) - parseInt(b.time) };
const COUPONS = {
  WELCOME20: { label: "20% off up to ₹80", min: 200, calc: s => Math.min(Math.round(s * 0.2), 80) },
  CRAVE50: { label: "₹50 off", min: 300, calc: () => 50 },
  FREEDEL: { label: "Free delivery", min: 0, freeDel: true, calc: () => 0 },
};
const DELIVERY_FEE = 40, FREE_DELIVERY_ABOVE = 500, GST = 0.05;
const STAGES = ["Placed", "Confirmed", "Preparing", "Out for Delivery", "Delivered"], STAGE_AT = [0, 10, 25, 50, 90];

// ---------- State ----------
const f = { cat: "All", rest: 0, price: "any", rating: 0, q: "", saved: false, veg: false, sort: "rel" };
let cart = store.get("cart", []), coupon = store.get("coupon", null), favs = store.get("favs", []);

// ---------- Home: search, filters, grid ----------
function qtyCtl(id) {
  const q = cart.find(i => i.id === id)?.qty;
  return q ? `<div class="qty step"><button data-dec="${id}" aria-label="Remove one">−</button><span>${q}</span><button data-inc="${id}" aria-label="Add one">+</button></div>`
           : `<button class="add" data-add="${id}">Add</button>`;
}
function renderHome() {
  $("chips").innerHTML = CATEGORIES.map(c => `<button class="chip ${c === f.cat ? "active" : ""}" data-cat="${c}">${c}</button>`).join("");
  const q = f.q.trim().toLowerCase();
  const rl = RESTS.filter(r => r.rating >= f.rating && (!q || (r.name + r.cuisine).toLowerCase().includes(q)));
  $("rests").innerHTML = rl.map(r => `<button class="chip ${r.id === f.rest ? "active" : ""}" data-rest="${r.id}">${esc(r.name)} ★${r.rating}</button>`).join("");
  const list = DISHES.filter(d => {
    const r = restOf(d.rest);
    return (f.cat === "All" || d.cat === f.cat) && (!f.rest || d.rest === f.rest) && (!f.saved || favs.includes(d.id)) &&
      d.rating >= f.rating && PRICE[f.price](d.price) && (!f.veg || !NONVEG.includes(d.id)) && (!q || (d.name + d.cat + r.name + r.cuisine).toLowerCase().includes(q));
  }).sort(SORTS[f.sort]);
  $("gridTitle").textContent = f.saved ? "Saved dishes" : f.rest ? restOf(f.rest).name : f.cat === "All" ? "All dishes" : f.cat;
  $("empty").hidden = list.length > 0;
  $("empty").textContent = f.saved && !favs.length ? "You haven't saved any dishes yet. Tap the ♡ on a dish to save it." : "No dishes match your filters. Try clearing them or searching something else.";
  $("grid").innerHTML = list.map(d => `
    <article class="card">
      <button class="heart ${favs.includes(d.id) ? "on" : ""}" data-fav="${d.id}" aria-label="${favs.includes(d.id) ? "Remove from" : "Save to"} favourites">${favs.includes(d.id) ? "♥" : "♡"}</button>
      <div class="pic" style="background:radial-gradient(circle at 30% 25%, #fff9 0, ${d.bg} 70%)" aria-hidden="true"><span class="emo">${d.emoji}</span><span class="rate">★ ${d.rating}</span></div>
      <div class="body">
        <h3><i class="vd ${NONVEG.includes(d.id) ? "nv" : ""}" title="${NONVEG.includes(d.id) ? "Non-veg" : "Veg"}"></i>${d.name}</h3>
        <span class="meta">${esc(restOf(d.rest).name)} · ${d.cat}</span>
        <span class="meta">⏱ ${d.time}</span>
        <div class="foot"><span class="price">${rupee(d.price)}</span>${qtyCtl(d.id)}</div>
      </div>
    </article>`).join("");
  $("savedBtn").setAttribute("aria-pressed", f.saved);
  $("savedBtn").classList.toggle("on", f.saved);
}

function toggleFav(id) {
  const had = favs.includes(id);
  favs = had ? favs.filter(x => x !== id) : [...favs, id];
  store.set("favs", favs);
  toast(`${dishOf(id).name} ${had ? "removed from" : "saved to"} favourites`);
  renderHome();
}

// ---------- Cart ----------
function totals() {
  const subtotal = cart.reduce((s, i) => s + dishOf(i.id).price * i.qty, 0);
  const c = COUPONS[coupon];
  const valid = c && subtotal >= c.min;
  const discount = valid ? Math.min(c.calc(subtotal), subtotal) : 0;
  const delivery = !subtotal || subtotal >= FREE_DELIVERY_ABOVE || (valid && c.freeDel) ? 0 : DELIVERY_FEE;
  const gst = Math.round((subtotal - discount) * GST);
  return { subtotal, discount, delivery, gst, code: valid ? coupon : null, total: subtotal - discount + delivery + gst };
}
const rows = t =>
  `<div class="row"><span>Subtotal</span><span>${rupee(t.subtotal)}</span></div>` +
  (t.discount ? `<div class="row ok"><span>Coupon ${t.code}</span><span>−${rupee(t.discount)}</span></div>` : "") +
  `<div class="row"><span>Delivery</span><span>${t.delivery ? rupee(t.delivery) : "Free"}</span></div>` +
  `<div class="row"><span>GST (5%)</span><span>${rupee(t.gst)}</span></div>` +
  `<div class="row total"><span>Total</span><span>${rupee(t.total)}</span></div>`;

function addToCart(id) {
  const it = cart.find(i => i.id === id);
  it ? it.qty++ : cart.push({ id, qty: 1 });
  toast(`${dishOf(id).name} added to cart`);
  const b = $("openCart"); b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump");
  renderCart();
}
function changeQty(id, d) {
  const it = cart.find(i => i.id === id);
  if (!it) return;
  it.qty += d;
  if (it.qty <= 0) cart = cart.filter(i => i.id !== id);
  renderCart();
}
function removeItem(id) { cart = cart.filter(i => i.id !== id); toast(`${dishOf(id).name} removed`); renderCart(); }

function renderCart() {
  store.set("cart", cart);
  if (coupon && !COUPONS[coupon]) coupon = null;
  const t = totals();
  if (coupon && !t.code && cart.length) toast(`Coupon ${coupon} needs a higher order value and was removed`, "error"), (coupon = null);
  store.set("coupon", coupon);
  $("cartCount").textContent = cart.reduce((s, i) => s + i.qty, 0);
  $("cartList").innerHTML = cart.length ? cart.map(i => {
    const d = dishOf(i.id);
    return `<li class="cart-item"><span class="ico">${d.emoji}</span>
      <div><strong>${d.name}</strong><br><small>${rupee(d.price)} each · <button class="link-btn" data-rm="${d.id}">Remove</button></small></div>
      <div class="qty"><button data-dec="${d.id}" aria-label="Remove one">−</button><span>${i.qty}</span><button data-inc="${d.id}" aria-label="Add one">+</button></div></li>`;
  }).join("") : `<li class="none">Your cart is empty. Add a dish to get started.</li>`;
  const t2 = totals();
  $("cartTotals").innerHTML = rows(t2) + (coupon ? `<p class="applied">${coupon}: ${COUPONS[coupon].label} <button class="link-btn" id="rmCoupon">Remove</button></p>` : "");
  $("checkout").disabled = !cart.length;
  const n = cart.reduce((s, i) => s + i.qty, 0);
  $("cartBar").hidden = !n;
  $("cartBar").textContent = `🛒 ${n} item${n > 1 ? "s" : ""} · ${rupee(t2.total)} — View cart`;
  if (!$("home").hidden) renderHome();
  if (location.hash === "#/checkout") pageCheckout();
}
function applyCoupon(e) {
  e.preventDefault();
  const code = $("couponInput").value.trim().toUpperCase(), c = COUPONS[code], s = totals().subtotal;
  if (!code) return toast("Enter a coupon code", "error");
  if (!c) return toast("That coupon code isn't valid", "error");
  if (s < c.min) return toast(`Add ${rupee(c.min - s)} more to use ${code}`, "error");
  coupon = code; $("couponInput").value = "";
  toast(`${code} applied: ${c.label}`); renderCart();
}
function toggleCart(open) {
  $("drawer").classList.toggle("open", open);
  $("drawer").setAttribute("aria-hidden", String(!open));
  $("overlay").hidden = !open;
}

// ---------- Checkout ----------
const selAddr = () => { const a = store.get("addresses", []); return a.find(x => x.id === store.get("addrSel")) || a[0]; };
function pageCheckout() {
  const t = totals(), addrs = store.get("addresses", []), sel = selAddr();
  if (!cart.length) { $("page").innerHTML = `<div class="panel"><h2>Your cart is empty</h2><p>Add a dish before checking out.</p><a class="primary link" href="#/">Browse dishes</a></div>`; return; }
  $("page").innerHTML = `<h2>Checkout</h2><div class="co"><div class="co-main">
    <div class="panel"><h3>1. Delivery address</h3>
      ${addrs.map(a => `<label class="opt"><input type="radio" name="addr" value="${a.id}" ${sel && a.id === sel.id ? "checked" : ""}><span><b>${esc(a.name)}</b> · ${esc(a.phone)}<br>${esc(a.line)} – ${esc(a.pin)}</span><button class="link-btn" data-deladdr="${a.id}">Delete</button></label>`).join("")}
      <details ${addrs.length ? "" : "open"}><summary>Add a new address</summary>
        <form id="addrForm" novalidate>
          <input name="name" placeholder="Full name" autocomplete="name"><input name="phone" placeholder="10-digit mobile number" inputmode="numeric" autocomplete="tel">
          <input name="line" placeholder="House no., street, area, city" autocomplete="street-address"><input name="pin" placeholder="6-digit pincode" inputmode="numeric" autocomplete="postal-code">
          <p class="err" id="addrErr"></p><button class="primary">Save address</button>
        </form></details></div>
    <div class="panel"><h3>2. Payment method</h3>
      <label class="opt"><input type="radio" name="pay" checked><span><b>Cash on delivery</b><br>Pay when your order arrives.</span></label>
      <label class="opt off"><input type="radio" disabled><span><b>UPI / Card</b><br>Not available. Online payments need a payment gateway, which isn't connected yet.</span></label></div>
  </div><aside class="panel"><h3>Order summary</h3>
    <ul class="mini">${cart.map(i => `<li><span>${dishOf(i.id).emoji} ${dishOf(i.id).name} × ${i.qty}</span><span>${rupee(dishOf(i.id).price * i.qty)}</span></li>`).join("")}</ul>
    ${rows(t)}<button class="primary" id="placeOrder" ${sel ? "" : "disabled"}>Place order · ${rupee(t.total)}</button>
    ${sel ? "" : `<p class="err">Add a delivery address to continue.</p>`}</aside></div>`;
}
function saveAddress(e) {
  e.preventDefault();
  const v = Object.fromEntries(new FormData(e.target)), err = $("addrErr");
  const msg = v.name.trim().length < 2 ? "Enter your full name." : !/^[6-9]\d{9}$/.test(v.phone.trim()) ? "Enter a valid 10-digit mobile number." :
    v.line.trim().length < 10 ? "Enter your full address (at least 10 characters)." : !/^\d{6}$/.test(v.pin.trim()) ? "Enter a valid 6-digit pincode." : "";
  if (msg) { err.textContent = msg; return; }
  const a = { id: Date.now(), name: v.name.trim(), phone: v.phone.trim(), line: v.line.trim(), pin: v.pin.trim() };
  store.set("addresses", [...store.get("addresses", []), a]); store.set("addrSel", a.id);
  toast("Address saved"); pageCheckout();
}
function placeOrder() {
  const a = selAddr(), t = totals();
  if (!cart.length) return toast("Your cart is empty", "error");
  if (!a) return toast("Select a delivery address", "error");
  const o = { id: "CO" + Date.now().toString().slice(-7), at: Date.now(), address: a, pay: "Cash on delivery", t,
    items: cart.map(i => ({ name: dishOf(i.id).name, emoji: dishOf(i.id).emoji, price: dishOf(i.id).price, qty: i.qty })) };
  store.set("orders", [o, ...store.get("orders", [])]);
  cart = []; coupon = null; renderCart();
  toast(`Order ${o.id} placed`); location.hash = "#/track/" + o.id;
}

// ---------- Orders & tracking ----------
const stageOf = o => STAGE_AT.filter(s => (Date.now() - o.at) / 1000 >= s).length - 1;
function pageOrders() {
  const os = store.get("orders", []);
  $("page").innerHTML = `<h2>Your orders</h2>` + (os.length ? os.map(o => `<div class="panel order"><div><b>${o.id}</b> · ${new Date(o.at).toLocaleString()}<br>
    <small>${o.items.map(i => `${i.name} × ${i.qty}`).join(", ")}</small></div>
    <div class="r"><b>${rupee(o.t.total)}</b><br><span class="badge">${STAGES[stageOf(o)]}</span><br><a href="#/track/${o.id}">Track order</a> · <button class="link-btn" data-reorder="${o.id}">Order again</button></div></div>`).join("")
    : `<div class="panel"><p>No orders yet. Your placed orders will show up here.</p><a class="primary link" href="#/">Browse dishes</a></div>`);
}
let tick, lastStage;
function pageTrack(id) {
  const o = store.get("orders", []).find(x => x.id === id);
  if (!o) { $("page").innerHTML = `<div class="panel"><h2>Order not found</h2><p>We couldn't find order ${esc(id)} on this device.</p><a class="primary link" href="#/orders">View your orders</a></div>`; return; }
  $("page").innerHTML = `<h2>Order ${o.id}</h2><div class="co"><div class="co-main"><div class="panel"><h3 id="stLabel"></h3><ol class="steps" id="steps"></ol>
    <p class="note">Demo tracking: with no restaurant or rider backend connected, statuses advance automatically on a timer.</p></div>
    <div class="panel"><h3>Delivering to</h3><p>${esc(o.address.name)} · ${esc(o.address.phone)}<br>${esc(o.address.line)} – ${esc(o.address.pin)}</p><p>Payment: ${o.pay}</p></div></div>
    <aside class="panel"><h3>Items</h3><ul class="mini">${o.items.map(i => `<li><span>${i.emoji} ${i.name} × ${i.qty}</span><span>${rupee(i.price * i.qty)}</span></li>`).join("")}</ul>${rows(o.t)}</aside></div>`;
  const draw = () => {
    const n = stageOf(o);
    if (lastStage !== undefined && n !== lastStage) toast(`Order ${o.id}: ${STAGES[n]}`);
    lastStage = n;
    $("stLabel").textContent = n === 4 ? "Delivered. Enjoy your meal!" : STAGES[n];
    $("steps").innerHTML = STAGES.map((s, i) => `<li class="${i <= n ? "done" : ""} ${i === n ? "now" : ""}">${s}</li>`).join("");
    if (n === 4) clearInterval(tick);
  };
  lastStage = undefined; draw(); tick = setInterval(draw, 1000);
}

// ---------- Routing ----------
function route() {
  clearInterval(tick);
  const h = location.hash || "#/", home = h === "#/";
  $("home").hidden = !home; $("page").hidden = home; document.body.dataset.page = home ? "home" : "other";
  if (h === "#/checkout") pageCheckout();
  else if (h === "#/orders") pageOrders();
  else if (h.startsWith("#/track/")) pageTrack(h.slice(8));
  else if (!home) { location.hash = "#/"; return; }
  else renderHome();
  scrollTo(0, 0);
}

// ---------- Events ----------
const goHome = () => { if (location.hash && location.hash !== "#/") location.hash = "#/"; };
$("chips").addEventListener("click", e => { if (e.target.dataset.cat) { f.cat = e.target.dataset.cat; f.rest = 0; renderHome(); } });
$("rests").addEventListener("click", e => { if (e.target.dataset.rest) { const r = Number(e.target.dataset.rest); f.rest = f.rest === r ? 0 : r; renderHome(); } });
$("grid").addEventListener("click", e => {
  if (e.target.dataset.add) addToCart(Number(e.target.dataset.add));
  if (e.target.dataset.fav) toggleFav(Number(e.target.dataset.fav));
  if (e.target.dataset.inc) changeQty(Number(e.target.dataset.inc), 1);
  if (e.target.dataset.dec) changeQty(Number(e.target.dataset.dec), -1);
});
$("fPrice").addEventListener("change", e => { f.price = e.target.value; renderHome(); });
$("fRating").addEventListener("change", e => { f.rating = Number(e.target.value); renderHome(); });
$("vegOnly").addEventListener("change", e => { f.veg = e.target.checked; renderHome(); });
$("fSort").addEventListener("change", e => { f.sort = e.target.value; renderHome(); });
$("explore").addEventListener("click", () => $("chips").scrollIntoView({ behavior: "smooth" }));
$("cartBar").addEventListener("click", () => toggleCart(true));
$("promos").addEventListener("click", e => {
  const b = e.target.closest("[data-code]"); if (!b) return;
  if (!cart.length) return toast(`Add some dishes first, then apply ${b.dataset.code}`, "error");
  $("couponInput").value = b.dataset.code; applyCoupon({ preventDefault() {} });
});
$("clearF").addEventListener("click", () => { Object.assign(f, { cat: "All", rest: 0, price: "any", rating: 0, q: "", saved: false, veg: false, sort: "rel" }); $("vegOnly").checked = false; $("fSort").value = "rel"; $("fPrice").value = "any"; $("fRating").value = "0"; $("search").value = ""; renderHome(); });
$("search").addEventListener("input", e => { f.q = e.target.value; goHome(); renderHome(); });
$("savedBtn").addEventListener("click", () => { f.saved = !f.saved; goHome(); renderHome(); });
$("cartList").addEventListener("click", e => {
  const d = e.target.dataset;
  if (d.inc) changeQty(Number(d.inc), 1); if (d.dec) changeQty(Number(d.dec), -1); if (d.rm) removeItem(Number(d.rm));
});
$("cartTotals").addEventListener("click", e => { if (e.target.id === "rmCoupon") { coupon = null; toast("Coupon removed"); renderCart(); } });
$("couponForm").addEventListener("submit", applyCoupon);
$("openCart").addEventListener("click", () => toggleCart(true));
$("closeCart").addEventListener("click", () => toggleCart(false));
$("overlay").addEventListener("click", () => toggleCart(false));
$("checkout").addEventListener("click", () => { toggleCart(false); location.hash = "#/checkout"; });
$("page").addEventListener("submit", e => { if (e.target.id === "addrForm") saveAddress(e); });
$("page").addEventListener("click", e => {
  if (e.target.id === "placeOrder") placeOrder();
  if (e.target.dataset.reorder) {
    const o = store.get("orders", []).find(x => x.id === e.target.dataset.reorder); let n = 0;
    (o?.items || []).forEach(it => { const d = DISHES.find(x => x.name === it.name); if (d) { const c = cart.find(i => i.id === d.id); c ? (c.qty += it.qty) : cart.push({ id: d.id, qty: it.qty }); n++; } });
    renderCart();
    n ? (toast("Items added to your cart"), toggleCart(true)) : toast("Those dishes are no longer available", "error");
  }
  if (e.target.dataset.deladdr) { store.set("addresses", store.get("addresses", []).filter(a => a.id !== Number(e.target.dataset.deladdr))); toast("Address deleted"); pageCheckout(); }
});
$("page").addEventListener("change", e => { if (e.target.name === "addr") store.set("addrSel", Number(e.target.value)); });
document.addEventListener("keydown", e => { if (e.key === "Escape") toggleCart(false); });
window.addEventListener("hashchange", route);

// ---------- Init ----------
$("promos").innerHTML = Object.entries(COUPONS).map(([k, c]) => `<button class="promo" data-code="${k}"><b>${k}</b><span>${c.label}${c.min ? ` · min ₹${c.min}` : ""}</span></button>`).join("");
renderCart();
route();
