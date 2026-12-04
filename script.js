
// SAI NATH RESTAURANT MANAGER

const pageTitle = document.getElementById("page-title");
const pageContent = document.getElementById("page-content");
const navButtons = document.querySelectorAll(".sidebar button");

const categories = [
  "Bhaji Pav",
  "Basmati Dehradun",
  "Cheesy Cheese Special",
  "Paneer Special",
  "Side Dish"
];

// Restaurant tables
let tables = JSON.parse(localStorage.getItem("restaurantTables")) ||
  Array.from({ length: 26 }, (_, i) => ({
    id: i + 1,
    name: `Table ${i + 1}`,
    status: "Available"
  }));

// Original restaurant menu
const originalMenu = [
  ["Pav Bhaji",120,0],
  ["Green Pav Bhaji",140,0],
  ["Cheese Pav Bhaji",150,0],
  ["Paneer Pav Bhaji",150,0],
  ["Jain Pav Bhaji",140,0],
  ["Khada Pav Bhaji",150,0],
  ["Only Bhaji",100,0],
  ["Masala Pav Gravy",120,0],
  ["Cheese Butter Masala Pav",150,0],
  ["Masala Pav Dry",70,0],
  ["Extra Pav",40,0],

  ["Veg. Pulav",120,1],
  ["Green Pulav",140,1],
  ["Cheese Pulav",150,1],
  ["Paneer Pulav",150,1],
  ["Sp. Pulav",180,1],
  ["Sp. Gravy Pulav",200,1],
  ["Rabadi Pulav",250,1],

  ["Cheese Angoori",200,2],
  ["Cheese Rabadi",200,2],
  ["Kaju Paneer",200,2],
  ["Kaju Lasan Bhaji",200,2],
  ["Cocktail Bhaji",200,2],
  ["Cheese Paneer Tukda",200,2],
  ["Sp. PPC Pav",150,2],
  ["Cheese Laziz",250,2],

  ["Cheese Paneer Gotala Bhaji Green Gravy",180,3],
  ["Cheese Paneer Gotala Bhaji Red Gravy",180,3],
  ["Pulav Bhaji",130,3],
  ["Cheese Pulav Bhaji",150,3],
  ["Cheese Papad Bhaji",150,3],
  ["Sp. Khada Bhaji",180,3],
  ["Dudhsav Bhaji",150,3],
  ["Dudhsav Bhaji Cheese",180,3],

  ["Papad",10,4],
  ["Lasan Chutney",50,4],
  ["Kathiyawadi Gorvu",20,4]
].map((item, index) => ({
  id: index + 1,
  name: item[0],
  price: item[1],
  category: categories[item[2]]
}));

// Load saved menu, or use original menu
let menu = JSON.parse(localStorage.getItem("restaurantMenu")) || originalMenu;

function saveTables() {
  localStorage.setItem("restaurantTables", JSON.stringify(tables));
}

function saveMenu() {
  localStorage.setItem("restaurantMenu", JSON.stringify(menu));
}

// Dashboard
function showDashboard() {
  pageContent.innerHTML = `
    <section class="page-section">
      <h2>Restaurant Overview</h2>
      <p>Total Tables: ${tables.length}</p>
      <p>Available Tables: ${tables.filter(t => t.status === "Available").length}</p>
      <p>Occupied Tables: ${tables.filter(t => t.status === "Occupied").length}</p>
      <p>Food Menu Items: ${menu.length}</p>
    </section>
  `;
}

// Table Management
function showTables() {
  pageContent.innerHTML = `
    <section class="page-section">
      <h2>Table Management</h2>
      <div class="table-grid">
        ${tables.map(table => `
          <div class="table-card ${table.status === "Available" ? "available" : "occupied"}">
            <h3>${table.name}</h3>
            <p>${table.status}</p>
            <select onchange="changeTableStatus(${table.id}, this.value)">
              <option value="Available" ${table.status === "Available" ? "selected" : ""}>Available</option>
              <option value="Occupied" ${table.status === "Occupied" ? "selected" : ""}>Occupied</option>
            </select>
          </div>
        `).join("")}
      </div>
    </section>
  `;
}

function changeTableStatus(id, status) {
  const table = tables.find(t => t.id === id);
  if (table) {
    table.status = status;
    saveTables();
    showTables();
  }
}

// Protect text entered into the menu
function safeText(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// Food Menu
function showMenu() {
  pageContent.innerHTML = `
    <section class="page-section">
      <h2>Food Menu</h2>
      <p>${menu.length} food items</p>

      <div class="menu-controls">
        <input id="menu-search" placeholder="Search food items...">
        <select id="menu-category">
          <option value="All">All Categories</option>
          ${categories.map(c => `<option value="${safeText(c)}">${safeText(c)}</option>`).join("")}
        </select>
      </div>

      <form id="add-menu-form" class="menu-form">
        <h3>Add New Food Item</h3>
        <input id="food-name" placeholder="Food name" required>
        <input id="food-price" type="number" min="0" step="0.01" placeholder="Price in ₹" required>
        <select id="food-category" required>
          ${categories.map(c => `<option value="${safeText(c)}">${safeText(c)}</option>`).join("")}
        </select>
        <button type="submit">+ Add Food Item</button>
      </form>

      <div id="menu-list"></div>
    </section>
  `;

  document.getElementById("menu-search").addEventListener("input", renderMenuItems);
  document.getElementById("menu-category").addEventListener("change", renderMenuItems);

  document.getElementById("add-menu-form").addEventListener("submit", event => {
    event.preventDefault();

    const name = document.getElementById("food-name").value.trim();
    const price = Number(document.getElementById("food-price").value);
    const category = document.getElementById("food-category").value;

    if (!name || !Number.isFinite(price) || price < 0) return;

    menu.push({
      id: Date.now(),
      name,
      price,
      category
    });

    saveMenu();
    showMenu();
  });

  renderMenuItems();
}

function renderMenuItems() {
  const search = document.getElementById("menu-search").value.toLowerCase();
  const category = document.getElementById("menu-category").value;

  const filtered = menu.filter(item =>
    item.name.toLowerCase().includes(search) &&
    (category === "All" || item.category === category)
  );

  document.getElementById("menu-list").innerHTML = filtered.length
    ? filtered.map(item => `
      <div class="menu-item">
        <div>
          <strong>${safeText(item.name)}</strong>
          <p>${safeText(item.category)}</p>
          <b>₹${Number(item.price).toFixed(2)}</b>
        </div>
        <div class="menu-actions">
          <button type="button" onclick="editMenuItem(${item.id})">Edit</button>
          <button type="button" onclick="deleteMenuItem(${item.id})">Delete</button>
        </div>
      </div>
    `).join("")
    : "<p>No food items found.</p>";
}

function editMenuItem(id) {
  const item = menu.find(i => i.id === id);
  if (!item) return;

  const name = prompt("Enter food name:", item.name);
  if (name === null) return;

  const price = prompt("Enter food price:", item.price);
  if (price === null) return;

  const category = prompt(
    "Enter category exactly as shown:\n" + categories.join("\n"),
    item.category
  );
  if (category === null) return;

  const newName = name.trim();
  const newPrice = Number(price);
  const newCategory = category.trim();

  if (!newName || !Number.isFinite(newPrice) || newPrice < 0 ||
      !categories.includes(newCategory)) {
    alert("Please enter a valid name, price and category.");
    return;
  }

  item.name = newName;
  item.price = newPrice;
  item.category = newCategory;

  saveMenu();
  showMenu();
}

function deleteMenuItem(id) {
  const item = menu.find(i => i.id === id);
  if (!item) return;

  if (confirm(`Delete ${item.name} from the menu?`)) {
    menu = menu.filter(i => i.id !== id);
    saveMenu();
    showMenu();
  }
}

//
// TABLE-WISE ORDER MANAGEMENT

let tableOrders = JSON.parse(
  localStorage.getItem("restaurantOrders")
) || {};

let selectedTable = 1;
// COMPLETED ORDER HISTORY

let completedOrders = JSON.parse(
  localStorage.getItem("completedOrders")
) || [];
let waitingCustomers = JSON.parse(
  localStorage.getItem("waitingCustomers")
) || [];

function saveWaitingCustomers() {
  localStorage.setItem(
    "waitingCustomers",
    JSON.stringify(waitingCustomers)
  );
}
function saveCompletedOrders() {
  localStorage.setItem(
    "completedOrders",
    JSON.stringify(completedOrders)
  );
}
function saveOrders() {
  localStorage.setItem(
    "restaurantOrders",
    JSON.stringify(tableOrders)
  );
}

function showOrders() {
  const currentOrder = tableOrders[selectedTable] || [];

  pageContent.innerHTML = `
    <section class="page-section">
      <h2>Create Table Order</h2>

      <label>Select Table</label>
      <select id="order-table">
        ${tables.map(t => `
          <option value="${t.id}" ${t.id === selectedTable ? "selected" : ""}>
            ${safeText(t.name)}
          </option>
        `).join("")}
      </select>

      <h3 style="margin-top:25px">Add Food Item</h3>

      <select id="order-food">
        ${menu.map(item => `
          <option value="${item.id}">
            ${safeText(item.name)} - ₹${Number(item.price).toFixed(2)}
          </option>
        `).join("")}
      </select>

      <button onclick="addOrderItem()">Add Item</button>

      <h3 style="margin-top:25px">Current Order</h3>

      <div id="order-items"></div>
      <h2 id="order-total">Total: ₹0.00</h2>
    </section>
  `;

  document.getElementById("order-table").addEventListener("change", e => {
    selectedTable = Number(e.target.value);
    showOrders();
  });

  renderOrderItems();

}

function addOrderItem() {
  const foodId = Number(document.getElementById("order-food").value);
  const food = menu.find(item => item.id === foodId);

  if (!food) return;

  if (!tableOrders[selectedTable]) {
    tableOrders[selectedTable] = [];
  }

  const existing = tableOrders[selectedTable].find(
    item => item.foodId === foodId
  );

  if (existing) {
    existing.quantity++;
  } else {
    tableOrders[selectedTable].push({
      foodId: food.id,
      name: food.name,
      price: Number(food.price),
      quantity: 1
    });
  }

 const table = tables.find(t => t.id === selectedTable);
if (table) {
  table.status = "Occupied";
  saveTables();
}

saveOrders();
showOrders();
}

function renderOrderItems() {
  const items = tableOrders[selectedTable] || [];

  document.getElementById("order-items").innerHTML =
    items.length ? items.map(item => `
      <div class="menu-item">
        <div>
          <strong>${safeText(item.name)}</strong>
          <p>₹${Number(item.price).toFixed(2)} × ${item.quantity}</p>
          <b>₹${(item.price * item.quantity).toFixed(2)}</b>
        </div>

        <div class="menu-actions">
          <button onclick="changeOrderQuantity(${item.foodId}, 1)">+</button>
          <button onclick="changeOrderQuantity(${item.foodId}, -1)">−</button>
          <button onclick="removeOrderItem(${item.foodId})">Remove</button>
        </div>
      </div>
    `).join("") : "<p>No items added yet.</p>";

  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity, 0
  );

  document.getElementById("order-total").textContent =
    `Total: ₹${total.toFixed(2)}`;
}

function changeOrderQuantity(foodId, amount) {
  const items = tableOrders[selectedTable] || [];
  const item = items.find(i => i.foodId === foodId);

  if (!item) return;

  item.quantity += amount;

  if (item.quantity <= 0) {
    tableOrders[selectedTable] = items.filter(
      i => i.foodId !== foodId
    );
  }

if (tableOrders[selectedTable].length === 0) {
  const table = tables.find(t => t.id === selectedTable);

  if (table) {
    table.status = "Available";
    saveTables();
  }
}

saveOrders();
showOrders();
}

function removeOrderItem(foodId) {
  tableOrders[selectedTable] =
    (tableOrders[selectedTable] || []).filter(
      item => item.foodId !== foodId
    );

 if (tableOrders[selectedTable].length === 0) {
  const table = tables.find(t => t.id === selectedTable);

  if (table) {
    table.status = "Available";
    saveTables();
  }
}

saveOrders();
showOrders();
}

 
// BILLING AND CHECKOUT

function showBilling() {
  pageContent.innerHTML = `
    <section class="page-section">
      <h2>Billing & Checkout</h2>

      <label>Select Table</label>
      <select id="billing-table">
        ${tables.map(t => `
          <option value="${t.id}">
            ${safeText(t.name)}
          </option>
        `).join("")}
      </select>

      <h3 style="margin-top:25px">Order Summary</h3>

      <div id="billing-items"></div>

      <h2 id="billing-total">Total: ₹0.00</h2>

      <button id="checkout-button" disabled>
        Complete Checkout
      </button>
    </section>
  `;

  document.getElementById("billing-table")
    .addEventListener("change", event => {
      selectedTable = Number(event.target.value);
      renderBilling();
    });

  renderBilling();
document.getElementById("checkout-button")
  .addEventListener("click", completeCheckout);
}
function completeCheckout() {
  const items = tableOrders[selectedTable] || [];

  if (items.length === 0) {
    alert("There are no items to checkout.");
    return;
  }

  const total = items.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0
  );

  const table = tables.find(t => t.id === selectedTable);

  const bill = {
  tableName: table.name,
  items: items.map(item => ({ ...item })),
  total: total,
  date: new Date().toLocaleString(),
  createdAt: new Date().toISOString()
};
  completedOrders.push(bill);
  saveCompletedOrders();

  tableOrders[selectedTable] = [];
  localStorage.setItem("restaurantOrders", JSON.stringify(tableOrders));

  table.status = "Available";
  localStorage.setItem("restaurantTables", JSON.stringify(tables));

  renderBilling();

  alert("Checkout completed successfully!");
}
function renderBilling() {
  const items = tableOrders[selectedTable] || [];

  document.getElementById("billing-items").innerHTML =
    items.length ? items.map(item => `
      <div class="menu-item">
        <div>
          <strong>${safeText(item.name)}</strong>
          <p>₹${Number(item.price).toFixed(2)} × ${item.quantity}</p>
          <b>₹${(item.price * item.quantity).toFixed(2)}</b>
        </div>
      </div>
    `).join("") : "<p>No orders for this table.</p>";

  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity, 0
  );

  document.getElementById("billing-total").textContent =
    `Total: ₹${total.toFixed(2)}`;

 document.getElementById("checkout-button").disabled = false;
document.getElementById("checkout-button").style.background = "green";
document.getElementById("checkout-button").style.color = "white";
}
function showOrderHistory() {
  pageContent.innerHTML = `
    <section class="page-section">
      <h2>Order History</h2>
      <div id="history-list"></div>
    </section>
  `;

  const historyList = document.getElementById("history-list");

  if (completedOrders.length === 0) {
    historyList.innerHTML = "<p>No completed orders yet.</p>";
    return;
  }

  historyList.innerHTML = [...completedOrders]
    .reverse()
    .map(bill => `
      <div class="menu-item">
        <div>
          <h3>${safeText(bill.tableName)}</h3>
          <p>${safeText(bill.date)}</p>
          ${bill.items.map(item => `
            <p>${safeText(item.name)} × ${item.quantity}</p>
          `).join("")}
          <b>Total: ₹${Number(bill.total).toFixed(2)}</b>
        </div>
      </div>
    `).join("");
}
function showWaitingList() {
  pageContent.innerHTML = `
    <section class="page-section">
      <h2>Waiting List</h2>

      <div class="menu-form">
        <h3>Add Customer</h3>

        <input id="customer-name" placeholder="Customer Name">

        <input id="customer-count"
          type="number"
          min="1"
          placeholder="Number of People">

        <button id="add-waiting-button">
  Add to Waiting List
</button>
      </div>

      <div id="waiting-list"></div>
    </section>
  `;

 renderWaitingList();

document.getElementById("add-waiting-button")
  .addEventListener("click", addWaitingCustomer);
}
function addWaitingCustomer() {
  const name = document.getElementById("customer-name").value.trim();
  const count = Number(document.getElementById("customer-count").value);

  if (!name || !Number.isInteger(count) || count < 1) {
    alert("Please enter a valid name and number of people.");
    return;
  }

  waitingCustomers.push({
    id: Date.now(),
    name: name,
    count: count,
    status: "Waiting",
    time: new Date().toLocaleTimeString()
  });

  saveWaitingCustomers();
  renderWaitingList();
}
function renderWaitingList() {
  const list = document.getElementById("waiting-list");

  if (waitingCustomers.length === 0) {
    list.innerHTML = "<p>No customers waiting.</p>";
    return;
  }

  list.innerHTML = waitingCustomers.map(customer => `
    <div class="menu-item">
      <div>
        <strong>${safeText(customer.name)}</strong>
        <p>People: ${customer.count}</p>
        <p>Arrival: ${safeText(customer.time)}</p>
        <b>${safeText(customer.status)}</b>
      </div>

      <button onclick="removeWaitingCustomer(${customer.id})">
        Remove
      </button>
    </div>
  `).join("");
}
function removeWaitingCustomer(id) {
  waitingCustomers = waitingCustomers.filter(
    customer => customer.id !== id
  );

  saveWaitingCustomers();
  renderWaitingList();
}
Navigation

function openPage(page) {
  navButtons.forEach(button => {
    button.classList.toggle("active", button.dataset.page === page);
  });

const titles = {
  dashboard: "Dashboard",
  waiting: "Waiting List",
  tables: "Table Management",
  orders: "Orders",
  billing: "Billing",
  history: "Order History",
  settings: "Settings",
  menu: "Food Menu",
  sales: "Daily Sales Report"
};

  pageTitle.textContent = titles[page] || "Dashboard";

 if (page === "dashboard") {
  showDashboard();
} else if (page === "tables") {
  showTables();
} else if (page === "orders") {
  showOrders();
} else if (page === "billing") {
  showBilling();
} else if (page === "history") {
  showOrderHistory();
} else if (page === "sales") {
  showDailySalesReport();
} else if (page === "waiting") {
  showWaitingList();
} else if (page === "menu") {
  showMenu();
} else {
  pageContent.innerHTML = `
    <section class="page-section">
      <h2>${titles[page]}</h2>
      <p>This section will be developed next.</p>
    </section>
  `;

}
}

// Add menu navigation button
const menuButton = document.createElement("button");
menuButton.textContent = "Food Menu";
menuButton.dataset.page = "menu";
document.querySelector(".sidebar nav").insertBefore(
  menuButton,
  document.querySelector('[data-page="orders"]')
);

menuButton.addEventListener("click", () => openPage("menu"));

navButtons.forEach(button => {
  button.addEventListener("click", () => openPage(button.dataset.page));
});

// Start application
saveTables();
saveMenu();
openPage("dashboard");
function showDailySalesReport() {
  const today = new Date().toLocaleDateString();

  const todaysOrders = completedOrders.filter(order => {
    const orderDate = order.createdAt
      ? new Date(order.createdAt).toLocaleDateString()
      : new Date(order.date).toLocaleDateString();

    return orderDate === today;
  });

  const totalSales = todaysOrders.reduce(
    (sum, order) => sum + Number(order.total || 0),
    0
  );

  const totalOrders = todaysOrders.length;

  const averageBill = totalOrders > 0
    ? totalSales / totalOrders
    : 0;

  const dishSales = {};

  todaysOrders.forEach(order => {
    order.items.forEach(item => {
      dishSales[item.name] =
        (dishSales[item.name] || 0) + item.quantity;
    });
  });

  const bestSellingDish = Object.entries(dishSales)
    .sort((a, b) => b[1] - a[1])[0];

  pageContent.innerHTML = `
    <section class="page-section">
      <h2>Daily Sales Report</h2>

      <div class="menu-item">
        <h3>Total Sales</h3>
        <h2>₹${totalSales.toFixed(2)}</h2>
      </div>

      <div class="menu-item">
        <h3>Completed Orders</h3>
        <h2>${totalOrders}</h2>
      </div>

      <div class="menu-item">
        <h3>Average Bill</h3>
        <h2>₹${averageBill.toFixed(2)}</h2>
      </div>

      <div class="menu-item">
        <h3>Best Selling Dish</h3>
        <h2>${bestSellingDish
          ? safeText(bestSellingDish[0]) + " (" + bestSellingDish[1] + ")"
          : "No sales yet"}
        </h2>
      </div>
    </section>
  `;
}