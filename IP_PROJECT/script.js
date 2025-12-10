// script.js - enhanced cart + product interactions

/* -------- Storage helpers -------- */
function getCart() {
  try {
    return JSON.parse(localStorage.getItem("cart")) || [];
  } catch (e) {
    console.error("Cart parse error:", e);
    return [];
  }
}
function saveCart(cart) {
  localStorage.setItem("cart", JSON.stringify(cart));
}
function formatMoney(n) {
  return Number(n).toFixed(2);
}
function updateCartCountBadge() {
  const el = document.getElementById("cart-count");
  if (!el) return;
  el.innerText = getCart().reduce((sum, item) => sum + (item.quantity || 0), 0);
}

/* -------- Add product from index page -------- */
document.addEventListener("DOMContentLoaded", function () {
  updateCartCountBadge();

  // attach listeners to product "Add to Cart" buttons
  document.querySelectorAll(".product-card").forEach(card => {
    const addBtn = card.querySelector(".add-btn");
    if (!addBtn) return;

    addBtn.addEventListener("click", () => {
      const name = card.dataset.name;
      const basePrice = Number(card.dataset.price) || 0;
      const image = card.dataset.image || (card.querySelector("img") ? card.querySelector("img").src : "");
      const sizeSelect = card.querySelector(".size-select");
      const qtyInput = card.querySelector(".qty");
      const sizeMultiplier = sizeSelect ? Number(sizeSelect.selectedOptions[0].dataset.mult || 1) : 1;
      const sizeName = sizeSelect ? sizeSelect.value : "";

      const quantity = Math.max(1, Number(qtyInput ? qtyInput.value : 1));
      const unitPrice = Math.round((basePrice * sizeMultiplier + Number.EPSILON) * 100) / 100; // rounded to cents

      // cart item object (includes image, size, qty)
      const item = { name, unitPrice, quantity, size: sizeName, image };

      // merge with existing identical item (same name & size)
      const cart = getCart();
      const existingIndex = cart.findIndex(ci => ci.name === item.name && ci.size === item.size);
      if (existingIndex >= 0) {
        cart[existingIndex].quantity += item.quantity;
      } else {
        cart.push(item);
      }
      saveCart(cart);
      updateCartCountBadge();

      // small feedback
      addBtn.innerText = "Added ✓";
      setTimeout(() => { addBtn.innerText = "Add to Cart"; }, 900);
    });
  });

  // If on the cart page, render cart
  if (window.location.pathname.endsWith("cart.html") || window.location.pathname.endsWith("/cart")) {
    renderCartPage();
  }
});

/* -------- Render cart page -------- */
function renderCartPage() {
  const cart = getCart();
  const container = document.getElementById("cart-items");
  const subtotalEl = document.getElementById("subtotal");
  const taxEl = document.getElementById("tax");
  const totalEl = document.getElementById("total-price");
  const pm = document.getElementById("purchase-message");

  container.innerHTML = "";
  if (!cart || cart.length === 0) {
    container.innerHTML = "<p>Your cart is empty. Head over to the shop to add something tasty!</p>";
    if (subtotalEl) subtotalEl.innerText = "0.00";
    if (taxEl) taxEl.innerText = "0.00";
    if (totalEl) totalEl.innerText = "0.00";
    return;
  }

  // create items
  let subtotal = 0;
  cart.forEach((item, idx) => {
    const itemTotal = Number(item.unitPrice) * Number(item.quantity);
    subtotal += itemTotal;

    const div = document.createElement("div");
    div.className = "cart-item";
    div.dataset.index = idx;

    div.innerHTML = `
      <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" />
      <div class="info">
        <div><strong>${escapeHtml(item.name)}</strong> ${item.size ? `<small>(${escapeHtml(item.size)})</small>` : ""}</div>
        <div>$${formatMoney(item.unitPrice)} &times; <input type="number" min="1" value="${item.quantity}" class="cart-qty" data-index="${idx}" style="width:64px;"/></div>
      </div>
      <div class="controls">
        <div><strong>$${formatMoney(itemTotal)}</strong></div>
        <div><button class="btn remove-item" data-index="${idx}">Remove</button></div>
      </div>
    `;
    container.appendChild(div);
  });

  // totals
  const tax = subtotal * 0.06;
  const total = subtotal + tax;

  if (subtotalEl) subtotalEl.innerText = formatMoney(subtotal);
  if (taxEl) taxEl.innerText = formatMoney(tax);
  if (totalEl) totalEl.innerText = formatMoney(total);

  // attach handlers for qty changes and remove
  container.querySelectorAll(".cart-qty").forEach(input => {
    input.addEventListener("change", (e) => {
      const newQty = Math.max(1, Number(e.target.value));
      const index = Number(e.target.dataset.index);
      const c = getCart();
      if (index >= 0 && index < c.length) {
        c[index].quantity = newQty;
        saveCart(c);
        renderCartPage();
        updateCartCountBadge();
      }
    });
  });

  container.querySelectorAll(".remove-item").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const index = Number(e.target.dataset.index);
      removeFromCart(index);
    });
  });

  if (pm) pm.innerText = "";
}

/* -------- Remove / Clear / Buy -------- */
function removeFromCart(index) {
  const cart = getCart();
  if (index < 0 || index >= cart.length) return;
  cart.splice(index, 1);
  saveCart(cart);
  renderCartPage();
  updateCartCountBadge();
}

function clearCart() {
  localStorage.removeItem("cart");
  renderCartPage();
  updateCartCountBadge();
}

function buyNow() {
  const cart = getCart();
  if (!cart || cart.length === 0) {
    const pm = document.getElementById("purchase-message");
    if (pm) pm.innerText = "Your cart is empty.";
    return;
  }

  // Demo purchase flow: record a simple order object in localStorage orders (so UX shows it's kept)
  const orders = JSON.parse(localStorage.getItem("orders") || "[]");
  orders.push({ id: Date.now(), items: cart, createdAt: new Date().toISOString() });
  localStorage.setItem("orders", JSON.stringify(orders));

  // clear cart and show message
  localStorage.removeItem("cart");
  updateCartCountBadge();
  renderCartPage();
  const pm = document.getElementById("purchase-message");
  if (pm) pm.innerText = "Purchase successful! Thank you — your order is being prepared.";
}

/* -------- Login (same as before, small UX) -------- */
function login() {
  const user = document.getElementById("username").value.trim();
  const pass = document.getElementById("password").value;
  const message = document.getElementById("login-message");
  if (!message) return;

  if (user === "admin" && pass === "123") {
    message.innerText = "Login Successful!";
    message.style.color = "green";
    document.getElementById("username").value = "";
    document.getElementById("password").value = "";
    setTimeout(() => { window.location.href = "index.html"; }, 700);
  } else {
    message.innerText = "Invalid username or password";
    message.style.color = "red";
  }
}

/* -------- small helpers -------- */
function escapeHtml(str) {
  if (!str) return "";
  return String(str).replace(/[&<>"']/g, function (m) {
    return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m];
  });
}
