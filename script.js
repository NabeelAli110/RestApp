const DEFAULT_MENU = [
  { id: "D-101", name: "Zinger Burger", category: "Burgers", price: 550, emoji: "🍔" },
  { id: "D-102", name: "Beef Smash Burger", category: "Burgers", price: 780, emoji: "🍔" },
  { id: "D-103", name: "Chicken Tikka", category: "BBQ & Grill", price: 450, emoji: "🍗" },
  { id: "D-104", name: "Malai Boti Plate", category: "BBQ & Grill", price: 850, emoji: "🍢" },
  { id: "D-105", name: "Chicken Karahi (Half)", category: "Karahi & Handi", price: 1450, emoji: "🥘" },
  { id: "D-106", name: "Makhni Handi", category: "Karahi & Handi", price: 1650, emoji: "🍲" },
  { id: "D-107", name: "Loaded Cheese Fries", category: "Fast Food", price: 420, emoji: "🍟" },
  { id: "D-108", name: "Club Sandwich", category: "Fast Food", price: 520, emoji: "🥪" },
  { id: "D-109", name: "Mint Margarita", category: "Drinks", price: 280, emoji: "🍹" },
  { id: "D-110", name: "Cold Drink (500ml)", category: "Drinks", price: 160, emoji: "🥤" },
  { id: "D-111", name: "Molten Lava Cake", category: "Desserts", price: 490, emoji: "🍰" },
  { id: "D-112", name: "Kulfi Falooda", category: "Desserts", price: 380, emoji: "🍨" }
];

let menuItems = JSON.parse(localStorage.getItem("dinepro_menu")) || DEFAULT_MENU;
let pendingOrders = JSON.parse(localStorage.getItem("dinepro_pending")) || [];
let completedOrders = JSON.parse(localStorage.getItem("dinepro_completed")) || [];
let cart = [];
let activeCategory = "All";
let orderType = "Dine-In";
let posPayMethod = "Cash";
let selectedOrderId = null;
let selectedPayMethod = "Cash";

function saveState() {
  localStorage.setItem("dinepro_menu", JSON.stringify(menuItems));
  localStorage.setItem("dinepro_pending", JSON.stringify(pendingOrders));
  localStorage.setItem("dinepro_completed", JSON.stringify(completedOrders));
}

function formatPKR(val) {
  return "Rs. " + Number(val || 0).toLocaleString("en-PK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function getTodayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2600);
}

function updateClock() {
  document.getElementById("liveClock").textContent = new Date().toLocaleString("en-PK", {
    weekday: "short", day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", second: "2-digit"
  });
}
setInterval(updateClock, 1000);
updateClock();

function switchView(viewName) {
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
  document.getElementById(`view-${viewName}`).classList.add("active");
  const navBtn = document.querySelector(`.nav-btn[data-view="${viewName}"]`);
  if (navBtn) navBtn.classList.add("active");

  document.getElementById("pillPos").classList.toggle("active", viewName === "pos");
  document.getElementById("pillHistory").classList.toggle("active", viewName === "history");

  const titles = {
    pos: "Counter POS — Order, Pay & Dual Print",
    kitchen: "Held / Pending Orders",
    menu: "Menu Management",
    history: "Sales Reports & Export"
  };
  document.getElementById("pageTitle").textContent = titles[viewName] || "DINEPRO POS";

  if (viewName === "kitchen") renderPendingOrders();
  if (viewName === "menu") renderMenuTable();
  if (viewName === "history") renderHistory();
}

function setOrderType(type) {
  orderType = type;
  document.getElementById("orderTypeTag").textContent = type;
  document.getElementById("btnDineIn").classList.toggle("active", type === "Dine-In");
  document.getElementById("btnTakeaway").classList.toggle("active", type === "Takeaway");
  document.getElementById("btnDelivery").classList.toggle("active", type === "Delivery");
}

function setPosPayMethod(method) {
  posPayMethod = method;
  document.querySelectorAll(".pay-btn-sm").forEach(b => {
    b.classList.toggle("active", b.dataset.method === method);
  });
}

function renderCategories() {
  const cats = ["All", ...new Set(menuItems.map(i => i.category))];
  document.getElementById("categoryBar").innerHTML = cats.map(c => `
    <button class="cat-btn ${activeCategory === c ? "active" : ""}" onclick="setCategory('${c}')">${c}</button>
  `).join("");
}

function setCategory(cat) {
  activeCategory = cat;
  renderCategories();
  renderMenuGrid();
}

function renderMenuGrid() {
  const q = document.getElementById("menuSearch").value.trim().toLowerCase();
  const filtered = menuItems.filter(i => {
    const matchCat = activeCategory === "All" || i.category === activeCategory;
    const matchQ = i.name.toLowerCase().includes(q) || i.category.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  document.getElementById("menuGrid").innerHTML = filtered.map(item => `
    <div class="menu-card" onclick="addToCart('${item.id}')">
      <div class="menu-emoji">${item.emoji}</div>
      <h4>${item.name}</h4>
      <small>${item.category}</small>
      <div class="menu-price">${formatPKR(item.price)}</div>
    </div>
  `).join("");
}

function addToCart(itemId) {
  const item = menuItems.find(i => i.id === itemId);
  if (!item) return;
  const existing = cart.find(c => c.id === itemId);
  if (existing) existing.qty += 1;
  else cart.push({ ...item, qty: 1 });
  renderCart();
}

function changeQty(idx, delta) {
  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) cart.splice(idx, 1);
  renderCart();
}

function clearCart() {
  cart = [];
  document.getElementById("tableOrName").value = "";
  document.getElementById("custPhone").value = "";
  document.getElementById("discountPct").value = 0;
  document.getElementById("posPaidInput").value = "";
  document.getElementById("posChangeDue").textContent = "Change: Rs. 0";
  renderCart();
}

function getTotals() {
  const subtotal = cart.reduce((acc, i) => acc + i.price * i.qty, 0);
  const discPct = Math.min(100, Math.max(0, parseFloat(document.getElementById("discountPct").value) || 0));
  const discount = subtotal * (discPct / 100);
  const netPayable = subtotal - discount;
  return { subtotal, discount, discPct, netPayable };
}

function renderCart() {
  const box = document.getElementById("cartItems");
  if (cart.length === 0) {
    box.innerHTML = `<div class="empty-cart">Tap any menu item to add it to the order.</div>`;
  } else {
    box.innerHTML = cart.map((item, idx) => `
      <div class="cart-row">
        <div class="cart-row-info">
          <strong>${item.name}</strong>
          <small>${formatPKR(item.price)} × ${item.qty} = ${formatPKR(item.price * item.qty)}</small>
        </div>
        <div class="qty-controls">
          <button class="qty-btn" onclick="changeQty(${idx}, -1)">-</button>
          <strong>${item.qty}</strong>
          <button class="qty-btn" onclick="changeQty(${idx}, 1)">+</button>
        </div>
      </div>
    `).join("");
  }

  const t = getTotals();
  document.getElementById("subTotal").textContent = formatPKR(t.subtotal);
  document.getElementById("netPayable").textContent = formatPKR(t.netPayable);
  updatePosChange();
  updatePendingBadge();
}

function updatePosChange() {
  const t = getTotals();
  const paid = parseFloat(document.getElementById("posPaidInput").value) || 0;
  const change = Math.max(0, paid - t.netPayable);
  document.getElementById("posChangeDue").textContent = `Change: Rs. ${change.toFixed(0)}`;
}

function updatePendingBadge() {
  document.getElementById("pendingBadge").textContent = pendingOrders.length;
  const label = document.getElementById("pendingCountLabel");
  if (label) label.textContent = `${pendingOrders.length} Pending`;
}

// DIRECT PAY & PRINT 2 BILLS (1: Kitchen Copy, 2: Customer Copy)
function payAndPrintDualBills() {
  if (cart.length === 0) {
    showToast("Add at least one dish to the order.");
    return;
  }
  const totals = getTotals();
  const paidRaw = parseFloat(document.getElementById("posPaidInput").value);
  const paidAmount = isNaN(paidRaw) || paidRaw <= 0 ? totals.netPayable : paidRaw;
  const changeDue = Math.max(0, paidAmount - totals.netPayable);

  const now = new Date();
  const order = {
    orderId: "INV-" + String(Date.now()).slice(-6),
    dateISO: getTodayISO(),
    createdAt: now.toLocaleString("en-PK"),
    paidAt: now.toLocaleString("en-PK"),
    orderType,
    tableOrName: document.getElementById("tableOrName").value.trim() || (orderType === "Dine-In" ? "Walk-in Table" : "Walk-in Customer"),
    phone: document.getElementById("custPhone").value.trim() || "-",
    items: JSON.parse(JSON.stringify(cart)),
    totals,
    paymentMethod: posPayMethod,
    paidAmount,
    changeDue,
    status: "PAID"
  };

  completedOrders.unshift(order);
  saveState();
  printDualThermalSlip(order);
  clearCart();
  showToast(`Paid (${order.paymentMethod}) & 2 Bills Printed: ${order.orderId}`);
}

// Optional Hold Order
function holdOrder() {
  if (cart.length === 0) {
    showToast("Cart is empty.");
    return;
  }
  const totals = getTotals();
  const order = {
    orderId: "HLD-" + String(Date.now()).slice(-5),
    dateISO: getTodayISO(),
    createdAt: new Date().toLocaleString("en-PK"),
    orderType,
    tableOrName: document.getElementById("tableOrName").value.trim() || "Walk-in",
    phone: document.getElementById("custPhone").value.trim() || "-",
    items: JSON.parse(JSON.stringify(cart)),
    totals,
    status: "PENDING"
  };
  pendingOrders.unshift(order);
  saveState();
  clearCart();
  showToast(`Order ${order.orderId} saved to Pending.`);
}

function printDualThermalSlip(order) {
  const area = document.getElementById("printArea");
  const kotRows = order.items.map(i => `
    <tr><td>${i.name}</td><td style="text-align:right"><strong>× ${i.qty}</strong></td></tr>
  `).join("");

  const billRows = order.items.map(i => `
    <tr><td>${i.name} (${i.qty})</td><td style="text-align:right">${(i.price * i.qty).toFixed(0)}</td></tr>
  `).join("");

  area.innerHTML = `
    <!-- COPY 1: KITCHEN ORDER TICKET (GIVE TO KITCHEN) -->
    <div class="slip-header">
      <h2>DINEPRO RESTAURANT</h2>
      <div>*** KITCHEN COPY (1 OF 2) ***</div>
      <div>${order.orderId} | ${order.orderType}</div>
      <div>${order.tableOrName} | ${order.createdAt}</div>
    </div>
    <table class="slip-table">
      <thead><tr><th>Item</th><th style="text-align:right">Qty</th></tr></thead>
      <tbody>${kotRows}</tbody>
    </table>
    <div style="text-align:center;margin-top:6px;font-weight:bold;">PAID - PREPARE ORDER</div>

    <div class="slip-cut">✂ CUT HERE — GIVE TOP TO KITCHEN ✂</div>

    <!-- COPY 2: CUSTOMER BILL (KEEP WITH CUSTOMER) -->
    <div class="slip-header">
      <h2>DINEPRO RESTAURANT</h2>
      <div>--- CUSTOMER BILL (2 OF 2) ---</div>
      <div>${order.orderId} | ${order.orderType}</div>
      <div>${order.tableOrName} | ${order.paidAt || order.createdAt}</div>
    </div>
    <table class="slip-table">
      <thead><tr><th>Item</th><th style="text-align:right">PKR</th></tr></thead>
      <tbody>${billRows}</tbody>
    </table>
    <div class="slip-row" style="margin-top:4px;"><span>Subtotal:</span><span>${formatPKR(order.totals.subtotal)}</span></div>
    <div class="slip-row"><span>Discount:</span><span>${formatPKR(order.totals.discount)}</span></div>
    <div class="slip-row" style="font-weight:bold;font-size:13px;"><span>NET TOTAL:</span><span>${formatPKR(order.totals.netPayable)}</span></div>
    <div class="slip-row"><span>Paid (${order.paymentMethod || "Cash"}):</span><span>${formatPKR(order.paidAmount || order.totals.netPayable)}</span></div>
    <div class="slip-row"><span>Change:</span><span>${formatPKR(order.changeDue || 0)}</span></div>
    <div style="text-align:center;margin-top:6px;">Thank you for dining with us!</div>
  `;
  window.print();
}

// Pending Orders Settlement
function renderPendingOrders() {
  updatePendingBadge();
  const list = document.getElementById("pendingList");
  if (pendingOrders.length === 0) {
    list.innerHTML = `<div class="settlement-empty">No pending orders.</div>`;
    document.getElementById("settlementContent").innerHTML = `<div class="settlement-empty">All orders are settled.</div>`;
    document.getElementById("selectedOrderTag").textContent = "No order selected";
    return;
  }

  list.innerHTML = pendingOrders.map(o => `
    <div class="pending-item ${selectedOrderId === o.orderId ? "selected" : ""}" onclick="selectOrder('${o.orderId}')">
      <div class="pending-item-top">
        <span>${o.orderId} • ${o.orderType}</span>
        <span style="color:#ea580c">${formatPKR(o.totals.netPayable)}</span>
      </div>
      <small>${o.tableOrName} • ${o.items.length} item(s) • ${o.createdAt}</small>
    </div>
  `).join("");
}

function selectOrder(orderId) {
  selectedOrderId = orderId;
  const order = pendingOrders.find(o => o.orderId === orderId);
  if (!order) return;
  renderPendingOrders();
  document.getElementById("selectedOrderTag").textContent = `${order.orderId} (${order.orderType})`;

  const rows = order.items.map(i => `
    <tr>
      <td>${i.name}</td>
      <td>${i.qty}</td>
      <td>${formatPKR(i.price)}</td>
      <td>${formatPKR(i.price * i.qty)}</td>
    </tr>
  `).join("");

  document.getElementById("settlementContent").innerHTML = `
    <div style="margin-bottom:12px;font-size:13px;">
      <strong>Table / Customer:</strong> ${order.tableOrName} | <strong>Phone:</strong> ${order.phone}
    </div>
    <table class="data-table" style="margin-bottom:14px;">
      <thead><tr><th>Dish</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="total-row net-row">
      <span>Net Payable</span>
      <strong>${formatPKR(order.totals.netPayable)}</strong>
    </div>
    <div class="pay-methods">
      <button class="pay-btn ${selectedPayMethod === "Cash" ? "active" : ""}" onclick="setPayMethod('Cash')">💵 Cash</button>
      <button class="pay-btn ${selectedPayMethod === "Card" ? "active" : ""}" onclick="setPayMethod('Card')">💳 Card</button>
      <button class="pay-btn ${selectedPayMethod === "Online" ? "active" : ""}" onclick="setPayMethod('Online')">📱 Online</button>
    </div>
    <div style="display:flex;gap:10px;align-items:center;margin-bottom:14px;">
      <label style="font-size:13px;font-weight:600;">Received:</label>
      <input id="paidInput" type="number" value="${order.totals.netPayable}" oninput="calcChange(${order.totals.netPayable})"
        style="padding:8px 10px;border:1px solid #d6d3d1;border-radius:6px;width:150px;font-weight:700;" />
      <span id="changeDue" style="font-size:13px;color:#16a34a;font-weight:700;">Change: Rs. 0.00</span>
    </div>
    <div style="display:flex;gap:10px;">
      <button class="btn btn-primary btn-lg" style="flex:1;" onclick="completeOrder('${order.orderId}')">✅ Pay &amp; Print 2 Bills</button>
      <button class="btn btn-danger" onclick="cancelOrder('${order.orderId}')">Cancel</button>
    </div>
  `;
}

function setPayMethod(m) {
  selectedPayMethod = m;
  if (selectedOrderId) selectOrder(selectedOrderId);
}

function calcChange(net) {
  const paid = parseFloat(document.getElementById("paidInput").value) || 0;
  document.getElementById("changeDue").textContent = "Change: " + formatPKR(Math.max(0, paid - net));
}

function completeOrder(orderId) {
  const idx = pendingOrders.findIndex(o => o.orderId === orderId);
  if (idx === -1) return;
  const order = pendingOrders[idx];
  const paid = parseFloat(document.getElementById("paidInput").value) || order.totals.netPayable;
  order.status = "PAID";
  order.paymentMethod = selectedPayMethod;
  order.paidAmount = paid;
  order.changeDue = Math.max(0, paid - order.totals.netPayable);
  order.dateISO = order.dateISO || getTodayISO();
  order.paidAt = new Date().toLocaleString("en-PK");

  completedOrders.unshift(order);
  pendingOrders.splice(idx, 1);
  selectedOrderId = null;
  saveState();
  renderPendingOrders();
  printDualThermalSlip(order);
  showToast(`Order ${order.orderId} paid & 2 bills printed!`);
}

function cancelOrder(orderId) {
  pendingOrders = pendingOrders.filter(o => o.orderId !== orderId);
  selectedOrderId = null;
  saveState();
  renderPendingOrders();
  showToast(`Order ${orderId} cancelled.`);
}

// Menu Management
function renderMenuTable() {
  document.getElementById("menuTableBody").innerHTML = menuItems.map(i => `
    <tr>
      <td>${i.id}</td>
      <td>${i.emoji} <strong>${i.name}</strong></td>
      <td>${i.category}</td>
      <td>${formatPKR(i.price)}</td>
      <td><span class="status-pill status-ok">Available</span></td>
    </tr>
  `).join("");
}

function toggleAddItemForm() {
  const f = document.getElementById("addItemForm");
  f.style.display = f.style.display === "none" ? "grid" : "none";
}

function saveNewMenuItem() {
  const name = document.getElementById("newItemName").value.trim();
  const category = document.getElementById("newItemCat").value;
  const price = parseFloat(document.getElementById("newItemPrice").value) || 0;
  const emoji = document.getElementById("newItemEmoji").value.trim() || "🍽️";

  if (!name || price <= 0) {
    showToast("Enter valid dish name and price.");
    return;
  }
  menuItems.unshift({ id: "D-" + (100 + menuItems.length + 1), name, category, price, emoji });
  saveState();
  renderCategories();
  renderMenuGrid();
  renderMenuTable();
  toggleAddItemForm();
  showToast(`${name} added to menu!`);
}

// SALES REPORTS WITH DATE / MONTH / RANGE FILTER & CSV DOWNLOAD
function onFilterTypeChange() {
  const type = document.getElementById("filterType").value;
  document.getElementById("wrapDate").style.display = type === "date" ? "flex" : "none";
  document.getElementById("wrapMonth").style.display = type === "month" ? "flex" : "none";
  document.getElementById("wrapRange").style.display = type === "range" ? "flex" : "none";
  renderHistory();
}

function resetReportFilters() {
  document.getElementById("filterType").value = "all";
  document.getElementById("filterDate").value = "";
  document.getElementById("filterMonth").value = "";
  document.getElementById("filterFrom").value = "";
  document.getElementById("filterTo").value = "";
  onFilterTypeChange();
}

function getOrderDateISO(o) {
  if (o.dateISO) return o.dateISO;
  const parsed = new Date(o.paidAt || o.createdAt);
  if (!isNaN(parsed)) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, "0");
    const d = String(parsed.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  return getTodayISO();
}

function getFilteredOrders() {
  const type = document.getElementById("filterType").value;
  let label = "All Time";

  const filtered = completedOrders.filter(o => {
    const oDate = getOrderDateISO(o);
    if (type === "date") {
      const target = document.getElementById("filterDate").value;
      if (target) { label = `Date: ${target}`; return oDate === target; }
    } else if (type === "month") {
      const target = document.getElementById("filterMonth").value; // YYYY-MM
      if (target) { label = `Month: ${target}`; return oDate.startsWith(target); }
    } else if (type === "range") {
      const from = document.getElementById("filterFrom").value;
      const to = document.getElementById("filterTo").value;
      if (from && to) { label = `${from} to ${to}`; return oDate >= from && oDate <= to; }
      if (from) { label = `From ${from}`; return oDate >= from; }
      if (to) { label = `Up to ${to}`; return oDate <= to; }
    }
    return true;
  });

  document.getElementById("reportFilterLabel").textContent = `Showing: ${label}`;
  return { filtered, label };
}

function renderHistory() {
  const { filtered } = getFilteredOrders();
  let total = 0, cash = 0, digital = 0;
  filtered.forEach(o => {
    total += o.totals.netPayable;
    if (o.paymentMethod === "Cash") cash += o.totals.netPayable;
    else digital += o.totals.netPayable;
  });

  document.getElementById("histTotalSales").textContent = formatPKR(total);
  document.getElementById("histCount").textContent = filtered.length;
  document.getElementById("histCash").textContent = formatPKR(cash);
  document.getElementById("histDigital").textContent = formatPKR(digital);

  const tbody = document.getElementById("historyBody");
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="7">No completed bills found for this filter.</td></tr>`;
    return;
  }
  tbody.innerHTML = filtered.map(o => `
    <tr>
      <td><strong>${o.orderId}</strong></td>
      <td>${o.paidAt || o.createdAt}</td>
      <td>${o.orderType} / ${o.tableOrName}</td>
      <td>${o.items.length}</td>
      <td>${o.paymentMethod}</td>
      <td><strong>${formatPKR(o.totals.netPayable)}</strong></td>
      <td><button class="btn btn-outline btn-sm" onclick="reprintBill('${o.orderId}')">🖨️ Reprint</button></td>
    </tr>
  `).join("");
}

function reprintBill(orderId) {
  const order = completedOrders.find(o => o.orderId === orderId);
  if (order) printDualThermalSlip(order);
}

function downloadSalesCSV() {
  const { filtered, label } = getFilteredOrders();
  if (filtered.length === 0) {
    showToast("No sales data to download for this filter.");
    return;
  }

  const headers = ["Order ID", "Date (ISO)", "Date & Time", "Order Type", "Table / Customer", "Phone", "Items", "Subtotal (PKR)", "Discount (PKR)", "Net Total (PKR)", "Payment Method", "Paid Amount", "Change Due"];
  const csvEscape = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

  const rows = filtered.map(o => {
    const itemSummary = o.items.map(i => `${i.name} x${i.qty}`).join(" | ");
    return [
      o.orderId,
      getOrderDateISO(o),
      o.paidAt || o.createdAt,
      o.orderType,
      o.tableOrName,
      o.phone,
      itemSummary,
      o.totals.subtotal.toFixed(2),
      o.totals.discount.toFixed(2),
      o.totals.netPayable.toFixed(2),
      o.paymentMethod,
      (o.paidAmount ?? o.totals.netPayable).toFixed(2),
      (o.changeDue ?? 0).toFixed(2)
    ].map(csvEscape).join(",");
  });

  const totalSum = filtered.reduce((acc, o) => acc + o.totals.netPayable, 0);
  rows.push(`"","","","","","","TOTAL (${filtered.length} Bills)","","","${totalSum.toFixed(2)}","","",""`);

  const csvContent = "\uFEFF" + [headers.map(csvEscape).join(","), ...rows].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const safeLabel = label.replace(/[^a-zA-Z0-9_-]+/g, "_");
  a.href = url;
  a.download = `DINEPRO_Sales_Report_${safeLabel}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast(`Report downloaded (${filtered.length} bills)!`);
}

// Shortcuts
document.addEventListener("keydown", (e) => {
  if (e.key === "F1") { e.preventDefault(); switchView("pos"); }
  if (e.key === "F2") { e.preventDefault(); switchView("kitchen"); }
  if (e.key === "F3") { e.preventDefault(); switchView("menu"); }
  if (e.key === "F4") { e.preventDefault(); switchView("history"); }
  if (e.key === "F12") { e.preventDefault(); payAndPrintDualBills(); }
  if (e.key === "Escape") { clearCart(); }
});

renderCategories();
renderMenuGrid();
renderCart();