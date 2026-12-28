const API_BASE = "http://localhost:3000/api";

async function request(path, options = {}) {
  const { token } = store.getState();

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (response.status === 401 && token) {
    logout();
    throw new Error("Session expired, please log in again");
  }

  const data = response.status === 204 ? null : await response.json();

  if (!response.ok) {
    throw new Error((data && data.error) || "Something went wrong");
  }

  return data;
}

async function loginRequest(email, password) {
  return request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

async function fetchOverview() {
  return request("/products/overview");
}

async function createMovement(movement) {
  return request("/movements", { method: "POST", body: JSON.stringify(movement) });
}

async function createProduct(product) {
  return request("/products", { method: "POST", body: JSON.stringify(product) });
}

async function fetchMovements() {
  return request("/movements");
}