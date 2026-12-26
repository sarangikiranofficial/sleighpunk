// Storage can be unavailable in embedded documents. Keep the current session
// working in memory when the browser refuses access.
const memory = new Map();
let persistentAvailable = true;

export const storage = {
  getItem(key) {
    key = String(key);
    if (persistentAvailable) {
      try {
        const value = window.localStorage.getItem(key);
        if (value === null) memory.delete(key);
        else memory.set(key, value);
        return value;
      } catch {
        persistentAvailable = false;
      }
    }
    return memory.get(key) ?? null;
  },

  setItem(key, value) {
    key = String(key);
    value = String(value);
    memory.set(key, value);
    if (persistentAvailable) {
      try {
        window.localStorage.setItem(key, value);
      } catch {
        persistentAvailable = false;
      }
    }
  },

  removeItem(key) {
    key = String(key);
    memory.delete(key);
    if (persistentAvailable) {
      try {
        window.localStorage.removeItem(key);
      } catch {
        persistentAvailable = false;
      }
    }
  },
};
