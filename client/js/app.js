const loginView = document.getElementById("login-view");
const dashboardView = document.getElementById("dashboard-view");
const userBox = document.getElementById("user-box");
const userEmail = document.getElementById("user-email");
const loginForm = document.getElementById("login-form");
const loginError = document.getElementById("login-error");
const dashboardError = document.getElementById("dashboard-error");

function money(n) {
  return "$" + Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 });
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
}

async function loadDashboard() {
  try {
    const data = await fetchOverview();
    store.setState({ summary: data.summary, items: data.items, error: "" });
  } catch (err) {
    store.setState({ error: err.message });
  }
}

function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("email");
  store.setState({ token: null, email: null, summary: null, items: [], error: "" });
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
    loginForm.reset();
    store.setState({ token: data.token, email: data.email });
    loadDashboard();
  } catch (err) {
    loginError.textContent = err.message;
  }
});

document.getElementById("logout-btn").addEventListener("click", logout);

store.subscribe(render);
render(store.getState());

if (store.getState().token) {
  loadDashboard();
}