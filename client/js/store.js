const store = (() => {
  let state = {
    token: localStorage.getItem("token"),
    email: localStorage.getItem("email"),
    summary: null,
    items: [],
    movements: [],
    error: "",
    search: "",
     role: localStorage.getItem("role"),

  };

    

  const listeners = [];

  function getState() {
    return state;
  }

  function setState(patch) {
    state = { ...state, ...patch };
    listeners.forEach((fn) => fn(state));
  }

  function subscribe(fn) {
    listeners.push(fn);
  }

  return { getState, setState, subscribe };
})();