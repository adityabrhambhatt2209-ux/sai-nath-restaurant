
// SAI NATH RESTAURANT MANAGER
// ===================================
// FIREBASE LOGIN AND ROLE CHECK
// ===================================

const auth = window.firebaseAuth;
const db = window.firebaseDB;
const api = window.firebaseApi;
let unsubscribeTables = null;
let unsubscribeMenu = null;
let unsubscribeOrders = null;
let unsubscribeCompletedOrders = null;
async function startTablesSync() {
  if (unsubscribeTables) {
    unsubscribeTables();
  }

  const tablesRef = api.collection(
    db, "restaurants", "sai-nath", "tables"
  );

  try {
    const snapshot = await api.getDocs(tablesRef);

    // Create missing tables, without overwriting existing ones
    const existingIds = new Set(
      snapshot.docs.map(doc => Number(doc.id))
    );

    const createMissingTables = [];

    for (let i = 1; i <= 26; i++) {
      if (!existingIds.has(i)) {
        createMissingTables.push(
          api.setDoc(
            api.doc(tablesRef, String(i)),
            {
              id: i,
              name: `Table ${i}`,
              status: "Available"
            }
          )
        );
      }
    }

    await Promise.all(createMissingTables);

    // Listen for live changes from every device
    unsubscribeTables = api.onSnapshot(
      tablesRef,
      snapshot => {
        tables = snapshot.docs
          .map(document => ({
            id: Number(document.id),
            ...document.data()
          }))
          .sort((a, b) => a.id - b.id);

        saveTables();

        if (
          document.querySelector(
            '[data-page="tables"].active'
          )
        ) {
          showTables();
        }

        console.log("Tables synced with Firebase.");
      },
      error => {
        console.error("Table sync error:", error);
      }
    );

  } catch (error) {
    console.error("Could not initialize tables:", error);
  }
}

async function startMenuSync() {
  if (unsubscribeMenu) {
    unsubscribeMenu();
  }

  const menuRef = api.collection(
    db, "restaurants", "sai-nath", "menu"
  );

  try {
    const snapshot = await api.getDocs(menuRef);

    // Add the original 36 items only if Firestore is empty
    if (snapshot.empty) {
      await Promise.all(
        originalMenu.map(item =>
          api.setDoc(
            api.doc(menuRef, String(item.id)),
            item
          )
        )
      );
    }

    // Listen for menu changes across all devices
    unsubscribeMenu = api.onSnapshot(
      menuRef,
      snapshot => {
        menu = snapshot.docs
          .map(document => ({
            id: Number(document.id),
            ...document.data()
          }))
          .sort((a, b) => a.id - b.id);

        saveMenu();

        if (
          document.querySelector(
            '[data-page="menu"].active'
          )
        ) {
          showMenu();
        }

        console.log("Menu synced with Firebase.");
      },
      error => {
        console.error("Menu sync error:", error);
      }
    );

  } catch (error) {
    console.error("Could not initialize menu:", error);
  }
}

async function startOrdersSync() {
  if (unsubscribeOrders) {
    unsubscribeOrders();
  }

  const ordersRef = api.collection(
    db, "restaurants", "sai-nath", "orders"
  );

  try {
    const snapshot = await api.getDocs(ordersRef);

    // Preserve existing local orders if the cloud is empty
    if (snapshot.empty) {
      const uploads = Object.entries(tableOrders)
        .filter(([tableId, items]) =>
          Array.isArray(items) && items.length > 0
        )
        .map(([tableId, items]) =>
          api.setDoc(
            api.doc(ordersRef, String(tableId)),
            {
              tableId: Number(tableId),
              tableName:
                tables.find(t => t.id === Number(tableId))?.name ||
                `Table ${tableId}`,
              items: items.map(item => ({
                ...item,
                prepared: false
              })),
              updatedAt: api.serverTimestamp()
            }
          )
        );

      await Promise.all(uploads);
    }

    unsubscribeOrders = api.onSnapshot(
      ordersRef,
      snapshot => {
        const syncedOrders = {};

        snapshot.docs.forEach(document => {
          const data = document.data();
          syncedOrders[data.tableId] = data.items || [];
        });

        tableOrders = syncedOrders;

        localStorage.setItem(
          "restaurantOrders",
          JSON.stringify(tableOrders)
        );

        if (
  document.querySelector('[data-page="orders"].active')
) {
  showOrders();
}

if (
  document.querySelector('[data-page="kot"].active')
) {
  showKOT();
}
if (
  document.querySelector('[data-page="tables"].active')
) {
  showTables();
}
        console.log("Orders synced with Firebase.");
      },
      error => {
        console.error("Order sync error:", error);
      }
    );

  } catch (error) {
    console.error("Could not initialize order sync:", error);
  }
}

async function startCompletedOrdersSync() {
  if (unsubscribeCompletedOrders) {
    unsubscribeCompletedOrders();
    unsubscribeCompletedOrders = null;
  }

  const isOwner = window.currentUserRole === "owner";

  const collectionName = isOwner
    ? "completedOrders"
    : "recentCompletedOrders";

  const historyRef = api.collection(
    db,
    "restaurants",
    "sai-nath",
    collectionName
  );

  try {
    // Migrate existing local bills to Firebase if the owner's
    // full cloud history is still empty.
    if (isOwner) {
      const existingSnapshot = await api.getDocs(historyRef);

      if (existingSnapshot.empty && completedOrders.length > 0) {
        const uploads = completedOrders.map((bill, index) => {
          const billId =
            bill.billId || `old-${Date.now()}-${index}`;

          return api.setDoc(
            api.doc(historyRef, billId),
            { ...bill, billId }
          );
        });

        await Promise.all(uploads);
      }
    }

    // Listen for live history updates
    const historyQuery = isOwner
  ? api.query(
      historyRef,
      api.orderBy("createdAt", "desc")
    )
  : api.query(
      historyRef,
      api.orderBy("createdAt", "desc"),
      api.limit(30)
    );

    unsubscribeCompletedOrders = api.onSnapshot(
      historyQuery,
      snapshot => {
       completedOrders = snapshot.docs.map(document => ({
  ...document.data(),
  billId: document.id
}));

// Remove any duplicate bill IDs
const uniqueBills = new Map();

completedOrders.forEach(bill => {
  uniqueBills.set(bill.billId, bill);
});

completedOrders = Array.from(uniqueBills.values());

saveCompletedOrders();

// Refresh history immediately if it is currently open
if (
  document.querySelector('[data-page="history"].active')
) {
  showOrderHistory();
}

        console.log("Completed order history synced.");
      },
      error => {
        console.error("History sync error details:", {
  code: error.code,
  message: error.message,
  role: window.currentUserRole,
  user: auth.currentUser?.uid,
  collection: collectionName
});
        alert("Could not load completed order history.");
      }
    );

  } catch (error) {
    console.error("Could not start history sync:", error);
  }
}

const loginScreen = document.getElementById("login-screen");
const loginButton = document.getElementById("login-button");
const loginError = document.getElementById("login-error");

window.currentUserRole = null;

loginButton.addEventListener("click", async () => {
  const email = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;

  loginError.textContent = "";

  if (!email || !password) {
    loginError.textContent = "Please enter your email and password.";
    return;
  }

  loginButton.disabled = true;
  loginButton.textContent = "Logging in...";

  try {
    await api.signInWithEmailAndPassword(auth, email, password);
  } catch (error) {
    loginError.textContent = "Login failed. Please check your details.";
    loginButton.disabled = false;
    loginButton.textContent = "Login";
  }
});

// Check signed-in user and their role
api.onAuthStateChanged(auth, async (user) => {
  const appScreen = document.querySelector(".app");

  if (!user) {
    window.currentUserRole = null;
    if (unsubscribeTables) {
  unsubscribeTables();
  unsubscribeTables = null;
}
if (unsubscribeMenu) {
  unsubscribeMenu();
  unsubscribeMenu = null;
}
if (unsubscribeOrders) {
  unsubscribeOrders();
  unsubscribeOrders = null;
}
if (unsubscribeCompletedOrders) {
  unsubscribeCompletedOrders();
  unsubscribeCompletedOrders = null;
}
    appScreen.style.display = "none";
    loginScreen.style.display = "flex";
    loginButton.disabled = false;
    loginButton.textContent = "Login";
    return;
  }

  try {
    const userDoc = await api.getDoc(
      api.doc(db, "users", user.uid)
    );

    if (!userDoc.exists()) {
      throw new Error("User role not found.");
    }

    const role = userDoc.data().role;

    if (role !== "owner" && role !== "staff") {
      throw new Error("Invalid user role.");
    }

    window.currentUserRole = role;
    startTablesSync();
    startMenuSync();
    startOrdersSync();
    startCompletedOrdersSync();
// Show or hide navigation based on account role
const ownerOnlyPages = [
  "sales"
];

document.querySelectorAll(".sidebar nav button").forEach(button => {
  if (ownerOnlyPages.includes(button.dataset.page)) {
    button.style.display =
      role === "owner" ? "" : "none";
  }
});
    loginScreen.style.display = "none";
    appScreen.style.display = "flex";

    console.log("Logged in successfully as:", role);

  } catch (error) {
    loginError.textContent =
      "Account role could not be verified. Contact the owner.";

    await api.signOut(auth);
  }
});
// Logout button
document.getElementById("logout-button").addEventListener("click", async () => {
  try {
    await api.signOut(auth);
    console.log("Logged out successfully.");
  } catch (error) {
    alert("Could not log out. Please try again.");
    console.error(error);
  }
});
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
  const isOwner = window.currentUserRole === "owner";

  const availableTables = tables.filter(
    t => t.status === "Available"
  ).length;

  const occupiedTables = tables.filter(
    t => t.status === "Occupied"
  ).length;

  const activeOrders = Object.values(tableOrders)
    .filter(order => Array.isArray(order) && order.length > 0)
    .length;

  const waitingCount = waitingCustomers.reduce(
    (sum, customer) => sum + Number(customer.count || 0),
    0
  );

  const cards = (items) => items.map(item => `
    <div class="dashboard-card">
      <div class="dashboard-card-icon">${item.icon}</div>
      <div class="dashboard-card-title">${item.title}</div>
      <div class="dashboard-card-value">${item.value}</div>
      <div class="dashboard-card-note">${item.note}</div>
    </div>
  `).join("");

  if (!isOwner) {
    pageContent.innerHTML = `
      <section class="page-section dashboard-page">
        <h2>Restaurant Operations</h2>
        <p class="dashboard-subtitle">
          Welcome to Sai Nath Restaurant
        </p>

        <div class="dashboard-grid">
          ${cards([
            {
              icon: "🟢",
              title: "Available Tables",
              value: availableTables,
              note: "Ready for customers"
            },
            {
              icon: "🔴",
              title: "Occupied Tables",
              value: occupiedTables,
              note: "Currently in use"
            },
            {
              icon: "🍽️",
              title: "Active Orders",
              value: activeOrders,
              note: "Orders being prepared"
            },
            {
              icon: "👥",
              title: "People Waiting",
              value: waitingCount,
              note: "Customers in waiting list"
            }
          ])}
        </div>
      </section>
    `;
    return;
  }

  const now = new Date();
  const today = now.toDateString();

  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const todayBills = completedOrders.filter(bill =>
    bill.createdAt &&
    new Date(bill.createdAt).toDateString() === today
  );

  const monthBills = completedOrders.filter(bill => {
    if (!bill.createdAt) return false;

    const date = new Date(bill.createdAt);

    return date.getMonth() === currentMonth &&
           date.getFullYear() === currentYear;
  });

  const todayRevenue = todayBills.reduce(
    (sum, bill) => sum + Number(bill.total || 0), 0
  );

  const monthRevenue = monthBills.reduce(
    (sum, bill) => sum + Number(bill.total || 0), 0
  );

  const totalRevenue = completedOrders.reduce(
    (sum, bill) => sum + Number(bill.total || 0), 0
  );

  const averageBill = completedOrders.length
    ? totalRevenue / completedOrders.length
    : 0;

  const peopleServed = completedOrders.reduce(
    (sum, bill) => sum + Number(bill.customerCount || 0), 0
  );

  const money = amount =>
    "₹" + amount.toLocaleString("en-IN", {
      maximumFractionDigits: 2
    });

  const popularItems = {};

  completedOrders.forEach(bill => {
    (bill.items || []).forEach(item => {
      popularItems[item.name] =
        (popularItems[item.name] || 0) +
        Number(item.quantity || 0);
    });
  });

  const topItems = Object.entries(popularItems)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  pageContent.innerHTML = `
    <section class="page-section dashboard-page">
      <h2>Owner Dashboard</h2>
      <p class="dashboard-subtitle">
        Business overview and performance
      </p>

      <div class="dashboard-grid">
        ${cards([
          {
            icon: "💰",
            title: "Today's Revenue",
            value: money(todayRevenue),
            note: todayBills.length + " completed bills"
          },
          {
            icon: "📈",
            title: "This Month",
            value: money(monthRevenue),
            note: "Monthly earnings"
          },
          {
            icon: "🧾",
            title: "Total Orders",
            value: completedOrders.length,
            note: "Completed bills"
          },
          {
            icon: "🏆",
            title: "Total Revenue",
            value: money(totalRevenue),
            note: "All recorded bills"
          },
          {
            icon: "🧮",
            title: "Average Bill",
            value: money(averageBill),
            note: "Per completed order"
          },
          {
            icon: "👥",
            title: "People Served",
            value: peopleServed || "Not tracked",
            note: peopleServed
              ? "Recorded customer count"
              : "Available for future bills"
          }
        ])}
      </div>

      <div class="dashboard-panel">
        <h3>Table Overview</h3>
        <div class="dashboard-grid">
          ${cards([
            {
              icon: "🟢",
              title: "Available",
              value: availableTables,
              note: "Ready for customers"
            },
            {
              icon: "🔴",
              title: "Occupied",
              value: occupiedTables,
              note: "Currently in use"
            }
          ])}
        </div>
      </div>

      <div class="dashboard-panel">
        <h3>Most Popular Food Items</h3>
        ${
          topItems.length
            ? topItems.map(([name, quantity], index) => `
                <div class="dashboard-popular-item">
                  <strong>${index + 1}. ${safeText(name)}</strong>
                  <span>${quantity} sold</span>
                </div>
              `).join("")
            : "<p>No completed sales yet.</p>"
        }
      </div>
    </section>
  `;
}


// Table Management
function showTables() {
  pageContent.innerHTML = `
    <section class="page-section">
      <h2>Table Management</h2>
      <div class="table-grid">
        ${tables.map(table => {
          const hasActiveOrder =
            Array.isArray(tableOrders[table.id]) &&
            tableOrders[table.id].length > 0;

          const displayStatus = hasActiveOrder
            ? "Occupied"
            : table.status;

          return `
            <div class="table-card ${displayStatus === "Available" ? "available" : "occupied"}">
              <h3>${table.name}</h3>
              <p>${displayStatus}</p>
              <select onchange="changeTableStatus(${table.id}, this.value)">
                <option value="Available" ${displayStatus === "Available" ? "selected" : ""}>Available</option>
                <option value="Occupied" ${displayStatus === "Occupied" ? "selected" : ""}>Occupied</option>
              </select>
            </div>
          `;
        }).join("")}
      </div>
    </section>
  `;
}




async function changeTableStatus(id, status) {
  const table = tables.find(t => Number(t.id) === Number(id));

  if (!table) {
    console.error("Table not found:", id);
    return;
  }

  const previousStatus = table.status;

  // Update the local table immediately
  table.status = status;

  localStorage.setItem(
    "restaurantTables",
    JSON.stringify(tables)
  );

  try {
    await api.updateDoc(
      api.doc(
        db,
        "restaurants",
        "sai-nath",
        "tables",
        String(id)
      ),
      { status: status }
    );

    console.log("Table status updated:", id, status);

  } catch (error) {
    // Restore previous status if Firebase update fails
    table.status = previousStatus;

    localStorage.setItem(
      "restaurantTables",
      JSON.stringify(tables)
    );

    console.error("Table status update failed:", error);
    alert("Could not update table. Please try again.");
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

  // Add new food item to Firebase
  document.getElementById("add-menu-form").addEventListener("submit", async event => {
    event.preventDefault();

    const name = document.getElementById("food-name").value.trim();
    const price = Number(document.getElementById("food-price").value);
    const category = document.getElementById("food-category").value;

    if (!name || !Number.isFinite(price) || price < 0) return;

    const id = Date.now();

    try {
      await api.setDoc(
        api.doc(db, "restaurants", "sai-nath", "menu", String(id)),
        { id, name, price, category }
      );

      document.getElementById("add-menu-form").reset();

    } catch (error) {
      alert("Could not add food item. Please try again.");
      console.error(error);
    }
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

async function editMenuItem(id) {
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

  if (
    !newName ||
    !Number.isFinite(newPrice) ||
    newPrice < 0 ||
    !categories.includes(newCategory)
  ) {
    alert("Please enter a valid name, price and category.");
    return;
  }

  try {
    await api.updateDoc(
      api.doc(db, "restaurants", "sai-nath", "menu", String(id)),
      {
        name: newName,
        price: newPrice,
        category: newCategory
      }
    );

  } catch (error) {
    alert("Could not update food item. Please try again.");
    console.error("Menu update error:", error);
  }
}



async function deleteMenuItem(id) {
  const item = menu.find(i => i.id === id);
  if (!item) return;

  if (confirm(`Delete ${item.name} from the menu?`)) {
    try {
      await api.deleteDoc(
        api.doc(db, "restaurants", "sai-nath", "menu", String(id))
      );

    } catch (error) {
      alert("Could not delete food item. Please try again.");
      console.error("Menu delete error:", error);
    }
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

async function saveOrders(tableId = selectedTable) {
  localStorage.setItem(
    "restaurantOrders",
    JSON.stringify(tableOrders)
  );

  const items = tableOrders[tableId] || [];
  const orderRef = api.doc(
    db,
    "restaurants",
    "sai-nath",
    "orders",
    String(tableId)
  );

  try {
    if (items.length === 0) {
      await api.deleteDoc(orderRef);
    } else {
      const table = tables.find(t => t.id === Number(tableId));

      await api.setDoc(orderRef, {
        tableId: Number(tableId),
        tableName: table?.name || `Table ${tableId}`,
        items: items.map(item => ({ ...item })),
        updatedAt: api.serverTimestamp()
      });
    }

    console.log("Orders saved to Firebase.");
  } catch (error) {
    console.error("Order sync error:", error);
    alert("Order could not sync to the kitchen. Please check your connection.");
  }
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
  existing.prepared = false;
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
item.prepared = false;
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
          <option value="${t.id}" ${
            Number(t.id) === Number(selectedTable) ? "selected" : ""
          }>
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

  const billingTable = document.getElementById("billing-table");

  billingTable.addEventListener("change", event => {
    selectedTable = Number(event.target.value);
    renderBilling();
  });

  // Ensure the displayed table matches the selected table
  selectedTable = Number(billingTable.value);

  renderBilling();

  document.getElementById("checkout-button")
    .addEventListener("click", completeCheckout);
}
async function completeCheckout() {
  const currentTableId = Number(selectedTable);
  const items = tableOrders[currentTableId] || [];

  if (items.length === 0) {
    alert("There are no items to checkout.");
    return;
  }

  const table = tables.find(t => t.id === selectedTable);

  if (!table) {
    alert("Table not found.");
    return;
  }

  const total = items.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0
  );

  const bill = {
    tableName: table.name,
    items: items.map(item => ({ ...item })),
    total,
    date: new Date().toLocaleString(),
    createdAt: new Date().toISOString()
  };

  const isOwner = window.currentUserRole === "owner";

  try {
    // Create one unique bill ID
    const recentHistoryRef = api.doc(
      api.collection(
        db,
        "restaurants",
        "sai-nath",
        "recentCompletedOrders"
      )
    );

    const billId = recentHistoryRef.id;
    bill.billId = billId;

    // Every staff member and owner saves to recent history
    await api.setDoc(recentHistoryRef, bill);

    // Save every bill to the owner's full history
const fullHistoryRef = api.doc(
  db,
  "restaurants",
  "sai-nath",
  "completedOrders",
  billId
);

await api.setDoc(fullHistoryRef, bill);

// Only owner performs cleanup of old staff-visible bills
if (isOwner) {
  const recentCollection = api.collection(
    db,
    "restaurants",
    "sai-nath",
    "recentCompletedOrders"
  );

  const recentSnapshot = await api.getDocs(recentCollection);

  const sortedBills = recentSnapshot.docs.sort(
    (a, b) =>
      String(b.data().createdAt || "").localeCompare(
        String(a.data().createdAt || "")
      )
  );

  const oldBills = sortedBills.slice(30);

  await Promise.all(
    oldBills.map(document => api.deleteDoc(document.ref))
  );
}
    completedOrders.push(bill);
    saveCompletedOrders();

    if (
      document.querySelector('[data-page="history"].active')
    ) {
      showOrderHistory();
    }

    // Clear active order
tableOrders[currentTableId] = [];

try {
  await saveOrders(currentTableId);
  console.log("CHECKOUT TEST: Orders cleared successfully.");
} catch (error) {
  console.error("CHECKOUT TEST: Order clearing failed:", error);
  throw error;
}

// Make table available
try {
  await changeTableStatus(currentTableId, "Available");
  console.log("CHECKOUT TEST: Table updated successfully.");
} catch (error) {
  console.error("CHECKOUT TEST: Table update failed:", error);
  throw error;
}

    renderBilling();

    alert("Checkout completed successfully!");

  } catch (error) {
    console.error("Checkout error:", error);
    alert("Could not save the bill to the cloud. Please try again.");
  }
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
  const isOwner = window.currentUserRole === "owner";

  // Keep only one copy of each bill ID
  const uniqueBills = new Map();

  completedOrders.forEach((bill, index) => {
    const id = bill.billId || `local-${index}`;
    uniqueBills.set(id, bill);
  });

  const allBills = Array.from(uniqueBills.values())
    .sort((a, b) =>
      String(b.createdAt || "").localeCompare(
        String(a.createdAt || "")
      )
    );

  const visibleBills = isOwner
    ? allBills
    : allBills.slice(0, 30);

  pageContent.innerHTML = `
    <section class="page-section history-page">
      <h2>Completed Orders</h2>
      <p class="dashboard-subtitle">
        ${isOwner
          ? "View all completed restaurant bills"
          : "View the 30 most recent completed bills"}
      </p>

      ${isOwner ? `
        <div class="history-summary">
          <div class="history-summary-card">
            <span>Total Completed Bills</span>
            <strong>${allBills.length}</strong>
          </div>
          <div class="history-summary-card">
            <span>Total Recorded Revenue</span>
            <strong>₹${allBills.reduce(
              (sum, bill) => sum + Number(bill.total || 0), 0
            ).toLocaleString("en-IN", {
              minimumFractionDigits: 2
            })}</strong>
          </div>
        </div>
      ` : ""}

      <input
        type="search"
        id="history-search"
        placeholder="Search by table, date or food item..."
      >

      <div id="history-list"></div>
    </section>
  `;

  const historyList = document.getElementById("history-list");
  const searchInput = document.getElementById("history-search");

  function renderHistory(searchText = "") {
    const search = searchText.toLowerCase().trim();

    const filteredBills = visibleBills.filter(bill => {
      const searchableText = [
        bill.tableName || "",
        bill.date || "",
        ...(bill.items || []).map(item => item.name || "")
      ].join(" ").toLowerCase();

      return searchableText.includes(search);
    });

    if (filteredBills.length === 0) {
      historyList.innerHTML = `
        <p class="history-empty">
          No matching completed bills found.
        </p>
      `;
      return;
    }

    historyList.innerHTML = filteredBills.map(bill => `
      <details class="history-card">
        <summary>
          <div class="history-card-heading">
            <div>
              <h3>${safeText(bill.tableName || "Unknown Table")}</h3>
              <p>${safeText(bill.date || "Date unavailable")}</p>
            </div>
            <div class="history-total">
              ₹${Number(bill.total || 0).toLocaleString("en-IN", {
                minimumFractionDigits: 2
              })}
            </div>
          </div>
          <span class="history-expand">View bill details ▾</span>
        </summary>

        <div class="history-details">
          ${(bill.items || []).map(item => `
            <div class="history-item">
              <span>${safeText(item.name || "Item")}</span>
              <span>× ${Number(item.quantity || 0)}</span>
              <strong>
                ₹${(
                  Number(item.price || 0) *
                  Number(item.quantity || 0)
                ).toFixed(2)}
              </strong>
            </div>
          `).join("")}

          <div class="history-grand-total">
            <span>Final Bill Total</span>
            <strong>
              ₹${Number(bill.total || 0).toLocaleString("en-IN", {
                minimumFractionDigits: 2
              })}
            </strong>
          </div>
        </div>
      </details>
    `).join("");
  }

  searchInput.addEventListener("input", () => {
    renderHistory(searchInput.value);
  });

  renderHistory();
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
  // Keep Logout outside the sidebar
  const logoutButton = document.getElementById("logout-button");
  const logoutHolder = document.getElementById("logout-holder");

  if (logoutButton && logoutHolder) {
    logoutHolder.appendChild(logoutButton);
  }
  // Pages available to Staff
 const staffPages = [
  "dashboard",
  "waiting",
  "tables",
  "orders",
  "kot",
  "menu",
  "history",
  "settings",
  "billing"
];

  // Restrict Staff to operational pages
  
  if (
    window.currentUserRole !== "owner" &&
    !staffPages.includes(page)
  ) {
    alert("You do not have permission to access this section.");
    page = "dashboard";
  }

  navButtons.forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === page
    );
  });

  const titles = {
    dashboard: "Dashboard",
    waiting: "Waiting List",
    tables: "Table Management",
    orders: "Orders",
    kot: "Kitchen KOT",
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
    } else if (page === "kot") {
  showKOT();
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
  } else if (page === "settings") {
  showSettings();

 const logoutButton = document.getElementById("logout-button");

if (logoutButton) {
  logoutButton.style.marginTop = "24px";
  pageContent.appendChild(logoutButton);
}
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

function showSettings() {
    // Staff get limited account settings
  if (window.currentUserRole !== "owner") {
    pageContent.innerHTML = `
      <section class="page-section">
        <h2>Staff Settings</h2>
        <p>Your account information</p>

        <div class="settings-grid">
          <div class="settings-card">
            <h3>👤 Account Information</h3>
            <p id="settings-email"></p>
            <p id="settings-role"></p>
            <p><strong>Authentication:</strong> Firebase</p>
          </div>
        </div>
      </section>
    `;

    const user = auth.currentUser;

    document.getElementById("settings-email").textContent =
      "Email: " + (user?.email || "Not available");

    document.getElementById("settings-role").textContent =
      "Role: Staff";

    return;
  }
  pageContent.innerHTML = `
    <section class="page-section">
      <h2>Settings & Configuration</h2>
      <p>Manage your restaurant application and account.</p>

      <div class="settings-grid">

        <div class="settings-card">
          <h3>🍽️ Restaurant Information</h3>
          <p><strong>Name:</strong> Sai Nath Restaurant</p>
          <p><strong>Application:</strong> Restaurant Manager</p>
          <p><strong>Tables:</strong> 26</p>
        </div>

        <div class="settings-card">
          <h3>👤 Account Information</h3>
          <p id="settings-email"></p>
          <p id="settings-role"></p>
          <p><strong>Authentication:</strong> Firebase</p>
        </div>

        <div class="settings-card">
          <h3>☁️ Cloud Synchronization</h3>
          <p><strong>Database:</strong> Firebase Firestore</p>
          <p><strong>Table Sync:</strong> Active</p>
          <p><strong>Other Data:</strong> Sync setup pending</p>
        </div>

        <div class="settings-card">
          <h3>🔒 Security</h3>
          <p>Secure account authentication</p>
          <p>Owner and Staff access levels</p>
          <p>Database access restrictions</p>
        </div>

        <div class="settings-card">
          <h3>📱 Application</h3>
          <p><strong>Name:</strong> Sai Nath Restaurant Manager</p>
          <p><strong>Version:</strong> 1.0.0</p>
          <p><strong>Platform:</strong> Web App / PWA</p>
        </div>

        <div class="settings-card">
          <h3>ℹ️ Support</h3>
          <p>Restaurant Management System</p>
          <p>Application settings and information</p>
        </div>

      </div>
    </section>
  `;

  const user = auth.currentUser;

  document.getElementById("settings-email").textContent =
    "Email: " + (user?.email || "Not available");

  document.getElementById("settings-role").textContent =
    "Role: " + (window.currentUserRole || "Not available");
}


window.updateKOTStatus = async function(tableId, foodId, prepared) {
  const items = tableOrders[tableId] || [];

  const item = items.find(
    i => i.foodId === foodId
  );

  if (!item) return;

  item.prepared = prepared;

  await saveOrders(tableId);

  showKOT();
};


window.showKOT = function() {
  const activeOrders = Object.entries(tableOrders)
    .filter(([tableId, items]) =>
      Array.isArray(items) && items.length > 0
    )
    .sort((a, b) => Number(a[0]) - Number(b[0]));

  // Combine pending quantities across all tables
  const kitchenSummary = new Map();

  activeOrders.forEach(([tableId, items]) => {
    items.forEach(item => {
      if (item.prepared) return;

      const name = String(item.name).trim();
      const key = name.toLowerCase();
      const quantity = Number(item.quantity) || 0;

      if (kitchenSummary.has(key)) {
        kitchenSummary.get(key).quantity += quantity;
      } else {
        kitchenSummary.set(key, {
          name,
          quantity
        });
      }
    });
  });

  const summaryHTML = kitchenSummary.size
    ? Array.from(kitchenSummary.values())
        .map(item => `
          <div class="menu-item">
            <strong>${safeText(item.name)}</strong>
            <strong>× ${item.quantity}</strong>
          </div>
        `).join("")
    : "<p>All current items are prepared!</p>";

  pageContent.innerHTML = `
    <section class="page-section">
      <h2>🍳 Kitchen Order Tickets</h2>
      <p>Live orders from all restaurant tables</p>

      <div class="settings-card">
        <h3>📋 Kitchen Summary – Total Pending</h3>
        ${summaryHTML}
      </div>

      <div id="kot-orders">
        ${
          activeOrders.length
            ? activeOrders.map(([tableId, items]) => `
                <div class="settings-card kot-card">
                  <h3>Table ${safeText(String(tableId))}</h3>

                  ${items.map(item => `
                    <div class="menu-item">
                      <div>
                        <strong>${safeText(item.name)}</strong>
                        <p>Quantity: ${Number(item.quantity)}</p>
                      </div>

                      <button onclick="window.updateKOTStatus(${Number(tableId)}, ${Number(item.foodId)}, ${!item.prepared})">
                        ${item.prepared ? "✓ Prepared" : "Mark Prepared"}
                      </button>
                    </div>
                  `).join("")}
                </div>
              `).join("")
            : "<p>No active kitchen orders right now.</p>"
        }
      </div>
    </section>
  `;
};

