// ---------- Data ----------
const DISHES = [
  { id: 1,  name: "Paneer Butter Masala", cat: "North Indian", price: 260, emoji: "🍛", time: "30 min", bg: "#ffe8d6" },
  { id: 2,  name: "Chicken Biryani",      cat: "Biryani",      price: 320, emoji: "🍚", time: "35 min", bg: "#fff3c4" },
  { id: 3,  name: "Veg Dum Biryani",      cat: "Biryani",      price: 240, emoji: "🥘", time: "35 min", bg: "#fff3c4" },
  { id: 4,  name: "Margherita Pizza",     cat: "Pizza",        price: 299, emoji: "🍕", time: "25 min", bg: "#ffdede" },
  { id: 5,  name: "Peppy Paneer Pizza",   cat: "Pizza",        price: 349, emoji: "🍕", time: "25 min", bg: "#ffdede" },
  { id: 6,  name: "Steamed Veg Momos",    cat: "Chinese",      price: 120, emoji: "🥟", time: "20 min", bg: "#e4f5e8" },
  { id: 7,  name: "Hakka Noodles",        cat: "Chinese",      price: 180, emoji: "🍜", time: "25 min", bg: "#e4f5e8" },
  { id: 8,  name: "Classic Cheeseburger", cat: "Burgers",      price: 199, emoji: "🍔", time: "20 min", bg: "#ffe9cc" },
  { id: 9,  name: "Crispy Chicken Burger",cat: "Burgers",      price: 229, emoji: "🍔", time: "20 min", bg: "#ffe9cc" },
  { id: 10, name: "Dal Baati Churma",     cat: "Rajasthani",   price: 280, emoji: "🍲", time: "40 min", bg: "#f3e6ff" },
  { id: 11, name: "Gatte ki Sabzi",       cat: "Rajasthani",   price: 220, emoji: "🥣", time: "35 min", bg: "#f3e6ff" },
  { id: 12, name: "Gulab Jamun (2 pcs)",  cat: "Desserts",     price: 90,  emoji: "🍮", time: "15 min", bg: "#ffe1ec" },
  { id: 13, name: "Chocolate Brownie",    cat: "Desserts",     price: 130, emoji: "🍫", time: "15 min", bg: "#ffe1ec" },
  { id: 14, name: "Masala Chai",          cat: "Drinks",       price: 50,  emoji: "☕", time: "10 min", bg: "#dff1ff" },
  { id: 15, name: "Mango Lassi",          cat: "Drinks",       price: 90,  emoji: "🥤", time: "10 min", bg: "#dff1ff" },
];
const CATEGORIES = ["All", ...new Set(DISHES.map(d => d.cat))];
const DELIVERY_FEE = 40;
const FREE_DELIVERY_ABOVE = 500;

// ---------- State ----------
let activeCat = "All";
let query = "";
let cart = JSON.parse(localStorage.getItem("craveon-cart") || "[]"); // [{id, qty}]

// ---------- Helpers ----------
const $ = id => document.getElementById(id);
const rupee = n => "₹" + n;
const save = () => localStorage.setItem("craveon-cart", JSON.stringify(cart));
let toastTimer;
function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 1800);
}

// ---------- Render menu ----------
function renderChips() {
  $("chips").innerHTML = CATEGORIES.map(c =>
    `<button class="chip ${c === activeCat ? "active" : ""}" data-cat="${c}">${c}</button>`
  ).join("");
}

function renderGrid() {
  const q = query.trim().toLowerCase();
  const list = DISHES.filter(d =>
    (activeCat === "All" || d.cat === activeCat) &&
    (!q || d.name.toLowerCase().includes(q) || d.cat.toLowerCase().includes(q))
  );
  $("gridTitle").textContent = activeCat === "All" ? "All dishes" : activeCat;
  $("empty").hidden = list.length > 0;
  $("grid").innerHTML = list.map(d => `
    <article class="card">
      <div class="pic" style="background:${d.bg}" aria-hidden="true">${d.emoji}</div>
      <div class="body">
        <h3>${d.name}</h3>
        <span class="meta">${d.cat} · ${d.time}</span>
        <div class="foot">
          <span class="price">${rupee(d.price)}</span>
          <button class="add" data-add="${d.id}">Add</button>
        </div>
      </div>
    </article>`).join("");
}

// ---------- Cart ----------
function addToCart(id) {
  const item = cart.find(i => i.id === id);
  item ? item.qty++ : cart.push({ id, qty: 1 });
  const dish = DISHES.find(d => d.id === id);
  toast(`${dish.name} added`);
  const btn = $("openCart");
  btn.classList.remove("bump"); void btn.offsetWidth; btn.classList.add("bump");
  renderCart();
}

function changeQty(id, delta) {
  const item = cart.find(i => i.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cart = cart.filter(i => i.id !== id);
  renderCart();
}

function totals() {
  const subtotal = cart.reduce((s, i) => s + DISHES.find(d => d.id === i.id).price * i.qty, 0);
  const delivery = subtotal === 0 || subtotal >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE;
  return { subtotal, delivery, total: subtotal + delivery };
}

function renderCart() {
  save();
  $("cartCount").textContent = cart.reduce((s, i) => s + i.qty, 0);
  $("cartList").innerHTML = cart.length
    ? cart.map(i => {
        const d = DISHES.find(x => x.id === i.id);
        return `<li class="cart-item">
          <span class="ico">${d.emoji}</span>
          <div><strong>${d.name}</strong><br><small>${rupee(d.price)} each</small></div>
          <div class="qty">
            <button data-dec="${d.id}" aria-label="Remove one">−</button>
            <span>${i.qty}</span>
            <button data-inc="${d.id}" aria-label="Add one">+</button>
          </div>
        </li>`;
      }).join("")
    : `<li class="none">Your cart is empty. Add a dish to get started.</li>`;
  const t = totals();
  $("subtotal").textContent = rupee(t.subtotal);
  $("delivery").textContent = t.delivery ? rupee(t.delivery) : (t.subtotal ? "Free" : rupee(0));
  $("total").textContent = rupee(t.total);
  $("checkout").disabled = cart.length === 0;
}

function toggleCart(open) {
  $("drawer").classList.toggle("open", open);
  $("drawer").setAttribute("aria-hidden", String(!open));
  $("overlay").hidden = !open;
}

// ---------- Checkout & tracking ----------
function placeOrder() {
  const { total } = totals();
  cart = [];
  renderCart();
  toggleCart(false);
  toast(`Order placed · ${rupee(total)}`);
  trackOrder();
}

function trackOrder() {
  const labels = ["Order placed", "Preparing your food", "On the way", "Delivered. Enjoy your meal!"];
  const steps = [...$("steps").children];
  $("tracker").hidden = false;
  let n = 0;
  const advance = () => {
    steps.forEach((s, i) => s.classList.toggle("done", i <= n));
    $("trackTitle").textContent = labels[n];
    if (n < 3) { n++; setTimeout(advance, 3000); }
    else setTimeout(() => ($("tracker").hidden = true), 5000);
  };
  advance();
}

// ---------- Events ----------
$("chips").addEventListener("click", e => {
  const c = e.target.dataset.cat;
  if (!c) return;
  activeCat = c;
  renderChips();
  renderGrid();
});
$("grid").addEventListener("click", e => {
  const id = e.target.dataset.add;
  if (id) addToCart(Number(id));
});
$("cartList").addEventListener("click", e => {
  if (e.target.dataset.inc) changeQty(Number(e.target.dataset.inc), 1);
  if (e.target.dataset.dec) changeQty(Number(e.target.dataset.dec), -1);
});
$("search").addEventListener("input", e => { query = e.target.value; renderGrid(); });
$("openCart").addEventListener("click", () => toggleCart(true));
$("closeCart").addEventListener("click", () => toggleCart(false));
$("overlay").addEventListener("click", () => toggleCart(false));
$("checkout").addEventListener("click", placeOrder);
document.addEventListener("keydown", e => { if (e.key === "Escape") toggleCart(false); });

// ---------- Init ----------
renderChips();
renderGrid();
renderCart();