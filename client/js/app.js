const loginView = document.getElementById("login-view");
const dashboardView = document.getElementById("dashboard-view");
const userBox = document.getElementById("user-box");
const userEmail = document.getElementById("user-email");
const loginForm = document.getElementById("login-form");
const loginError = document.getElementById("login-error");
const dashboardError = document.getElementById("dashboard-error");
const productsBody = document.getElementById("products-body");
const emptyProducts = document.getElementById("empty-products");

function money(n) {
  return "$" + Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 });
}

const STATUS_LABELS = {
  OK: "OK",
  ORDER_NOW: "Order now",
  OUT_OF_STOCK: "Out of stock",
  SLOW_MOVER: "Slow mover",
};

function renderProducts(state) {
  const term = state.search.trim().toLowerCase();
  const visible = state.items.filter(
    (item) =>
      item.name.toLowerCase().includes(term) ||
      item.sku.toLowerCase().includes(term)
  );

  productsBody.innerHTML = "";
  emptyProducts.hidden = visible.length > 0;

  visible.forEach((item) => {
    const row = document.createElement("tr");
    const cells = [
      item.sku,
      `${item.name}${item.color ? " (" + item.color + (item.size ? " / " + item.size : "") + ")" : ""}`,
      item.stock,
      item.soldLast30Days,
      item.daysLeft === null ? "-" : item.daysLeft,
    ];

    cells.forEach((value) => {
      const td = document.createElement("td");
      td.textContent = value;
      row.appendChild(td);
    });

    const statusTd = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = `badge badge-${item.status}`;
    badge.textContent = STATUS_LABELS[item.status] || item.status;
    badge.title = item.message;
    statusTd.appendChild(badge);
    row.appendChild(statusTd);

    const orderTd = document.createElement("td");
    orderTd.textContent = item.suggestedOrder > 0 ? `Order ${item.suggestedOrder}` : "-";
    row.appendChild(orderTd);

    productsBody.appendChild(row);
  });
}

function fillProductSelect(state) {
  const select = document.getElementById("mv-product");
  const current = select.value;
  select.innerHTML = "";
  state.items.forEach((item) => {
    const option = document.createElement("option");
    option.value = item._id;
    option.textContent = `${item.sku} - ${item.name}`;
    select.appendChild(option);
  });
  if (current) select.value = current;
}

function renderMovements(state) {
  const body = document.getElementById("movements-body");
  const empty = document.getElementById("empty-movements");

  body.innerHTML = "";
  empty.hidden = state.movements.length > 0;

  state.movements.slice(0, 15).forEach((m) => {
    const row = document.createElement("tr");

    const values = [
      new Date(m.date).toLocaleString(),
      m.product ? `${m.product.sku} - ${m.product.name}` : "(deleted product)",
    ];
    values.forEach((value) => {
      const td = document.createElement("td");
      td.textContent = value;
      row.appendChild(td);
    });

    const typeTd = document.createElement("td");
    typeTd.textContent = m.type;
    typeTd.className = `type-${m.type}`;
    row.appendChild(typeTd);

    const qtyTd = document.createElement("td");
    qtyTd.textContent = m.quantity;
    row.appendChild(qtyTd);

    const noteTd = document.createElement("td");
    noteTd.textContent = m.note || "-";
    row.appendChild(noteTd);

    body.appendChild(row);
  });
}

// One render function: the page is always drawn from the state
function render(state) {
  const loggedIn = Boolean(state.token);

  loginView.hidden = loggedIn;
  dashboardView.hidden = !loggedIn;
  userBox.hidden = !loggedIn;
  userEmail.textContent = state.email || "";
  dashboardError.textContent = state.error;

  const s = state.summary;
  document.getElementById("stat-products").textContent = s ? s.totalProducts : 0;
  document.getElementById("stat-units").textContent = s ? s.totalUnits : 0;
  document.getElementById("stat-value").textContent = money(s && s.totalValue);
  document.getElementById("stat-reorder").textContent = s ? s.toReorder : 0;
  document.getElementById("stat-slow").textContent = s ? s.slowMovers : 0;

  document.getElementById("product-card").hidden = state.role !== "admin";

  fillProductSelect(state);
  renderMovements(state);
  renderProducts(state);
}

async function loadDashboard() {
  try {
    const [data, movements] = await Promise.all([fetchOverview(), fetchMovements()]);
    store.setState({
      summary: data.summary,
      items: data.items,
      movements,
      error: "",
    });
  } catch (err) {
    store.setState({ error: err.message });
  }
}

function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("email");
  localStorage.removeItem("role");
  store.setState({
    token: null,
    email: null,
    role: null,
    summary: null,
    items: [],
    movements: [],
    error: "",
  });
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  loginError.textContent = "";

  try {
    const data = await loginRequest(
      document.getElementById("email").value,
      document.getElementById("password").value
    );
    localStorage.setItem("token", data.token);
    localStorage.setItem("email", data.email);
    localStorage.setItem("role", data.role);
    loginForm.reset();
    store.setState({ token: data.token, email: data.email, role: data.role });
    loadDashboard();
  } catch (err) {
    loginError.textContent = err.message;
  }
});

document.getElementById("logout-btn").addEventListener("click", logout);

document.getElementById("search").addEventListener("input", (event) => {
  store.setState({ search: event.target.value });
});

document.getElementById("movement-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const msg = document.getElementById("movement-msg");
  msg.className = "error";
  msg.textContent = "";

  try {
    await createMovement({
      product: document.getElementById("mv-product").value,
      type: document.getElementById("mv-type").value,
      quantity: Number(document.getElementById("mv-quantity").value),
      note: document.getElementById("mv-note").value,
    });
    document.getElementById("mv-quantity").value = "";
    document.getElementById("mv-note").value = "";
    msg.className = "success";
    msg.textContent = "Movement saved";
    loadDashboard();
  } catch (err) {
    msg.textContent = err.message;
  }
});

document.getElementById("product-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const msg = document.getElementById("product-msg");
  msg.className = "error";
  msg.textContent = "";

  try {
    await createProduct({
      sku: document.getElementById("pr-sku").value,
      name: document.getElementById("pr-name").value,
      color: document.getElementById("pr-color").value,
      size: document.getElementById("pr-size").value,
      cost: Number(document.getElementById("pr-cost").value),
      price: Number(document.getElementById("pr-price").value),
      leadTimeDays: Number(document.getElementById("pr-lead").value),
      minStock: Number(document.getElementById("pr-min").value),
    });
    event.target.reset();
    msg.className = "success";
    msg.textContent = "Product added";
    loadDashboard();
  } catch (err) {
    msg.textContent = err.message;
  }
});

store.subscribe(render);
render(store.getState());

if (store.getState().token) {
  loadDashboard();
}