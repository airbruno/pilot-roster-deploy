import { readFile } from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const appPath = path.join(repoRoot, "frontend", "app.js");

let appSource = null;

function createStorage({ failOnSet = false } = {}) {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => {
      if (failOnSet) {
        const error = new Error("QuotaExceededError");
        error.name = "QuotaExceededError";
        throw error;
      }
      map.set(key, String(value));
    },
    removeItem: (key) => map.delete(key),
    clear: () => map.clear(),
    _map: map,
  };
}

function createElement(selector) {
  const element = {
    selector,
    value: "",
    textContent: "",
    innerHTML: "",
    className: "",
    hidden: false,
    disabled: false,
    dataset: {},
    attributes: {},
    listeners: {},
    classList: {
      _set: new Set(),
      add(name) { this._set.add(name); },
      remove(name) { this._set.delete(name); },
      toggle(name, force) {
        const next = force === undefined ? !this._set.has(name) : force;
        if (next) this._set.add(name); else this._set.delete(name);
        return next;
      },
      contains(name) { return this._set.has(name); },
    },
    addEventListener(type, handler) {
      (this.listeners[type] ||= []).push(handler);
    },
    dispatch(type, event = {}) {
      (this.listeners[type] || []).forEach((handler) => handler({ preventDefault: () => {}, target: this, ...event }));
    },
    setAttribute(name, value) { this.attributes[name] = String(value); },
    getAttribute(name) { return this.attributes[name] ?? null; },
    removeAttribute(name) { delete this.attributes[name]; },
    insertAdjacentHTML(_position, html) { this.innerHTML += html; },
    closest: () => null,
    contains: () => false,
    focus: () => {},
    scrollCalls: [],
    scrollIntoView(options) { this.scrollCalls.push(options || {}); },
  };
  return element;
}

export async function loadApp({
  pathname = "/",
  search = "",
  hostname = "localhost",
  localStorageOptions = {},
  now = null,
} = {}) {
  if (!appSource) {
    appSource = (await readFile(appPath, "utf8")).replace(/\ninit\(\);\s*$/, "\n");
  }

  const elements = new Map();
  const querySelector = (selector) => {
    if (!elements.has(selector)) elements.set(selector, createElement(selector));
    return elements.get(selector);
  };

  const localStorage = createStorage(localStorageOptions);
  const sessionStorage = createStorage();
  const FakeDate = now
    ? new Proxy(Date, {
      construct(target, args) {
        return args.length ? new target(...args) : new target(now);
      },
      apply() { return new Date(now).toString(); },
      get(target, prop) {
        if (prop === "now") return () => new Date(now).getTime();
        return target[prop];
      },
    })
    : Date;

  const sandbox = {
    console,
    crypto: { randomUUID: () => crypto.randomUUID() },
    localStorage,
    sessionStorage,
    window: {
      APP_CONFIG: {},
      location: { search, pathname, hostname, origin: `http://${hostname}` },
      addEventListener: () => {},
      firebase: null,
    },
    document: {
      querySelector,
      addEventListener: () => {},
      readyState: "complete",
      body: { classList: createElement("body").classList },
    },
    navigator: { onLine: true, serviceWorker: { addEventListener: () => {} } },
    requestAnimationFrame: (fn) => fn(),
    URLSearchParams,
    Intl,
    Date: FakeDate,
    TextEncoder,
    TextDecoder,
    atob: (value) => Buffer.from(value, "base64").toString("binary"),
    btoa: (value) => Buffer.from(value, "binary").toString("base64"),
  };

  vm.createContext(sandbox);
  const exposeRefs = "\n;this.state = state; this.els = els; this.firebaseState = firebaseState; this.syncState = syncState; this.loadingState = loadingState;\n";
  vm.runInContext(appSource + exposeRefs, sandbox);
  return { app: sandbox, elements, querySelector, localStorage, sessionStorage };
}
