// Serialized into both website documents and network-loaded game workers.
export function installProxyNetwork(base, isAdUrl) {
  const scope = globalThis;
  if (scope.__velaNetworkInstalled) return;
  scope.__velaNetworkInstalled = true;
  scope.__velaOriginalUrl = base;
  const prefix = "/api/p/";
  function toProxy(value) {
    const raw = String(value);
    if (/^(?:#|data:|blob:|about:|javascript:|mailto:|tel:)/i.test(raw)) return raw;
    if (raw.startsWith(prefix) || raw.startsWith(scope.location.origin + prefix)) return raw;
    let url = new URL(raw, scope.__velaOriginalUrl);
    if (!/^https?:$/.test(url.protocol)) return raw;
    if (url.origin === scope.location.origin) {
      url = new URL(url.pathname + url.search + url.hash, new URL(scope.__velaOriginalUrl).origin);
    }
    return prefix + url.protocol.slice(0, -1) + "/" + url.host + url.pathname + url.search + url.hash;
  }
  scope.__velaToProxy = toProxy;
  const nativeFetch = scope.fetch;
  scope.fetch = function (input, init) {
    const requested = input instanceof Request ? input.url : String(input);
    if (isAdUrl(requested, scope.__velaOriginalUrl)) return Promise.resolve(new Response(null, { status: 204 }));
    const mapped = toProxy(requested);
    return nativeFetch.call(scope, input instanceof Request ? new Request(mapped, input) : mapped, init);
  };
  if (scope.XMLHttpRequest) {
    const open = scope.XMLHttpRequest.prototype.open;
    scope.XMLHttpRequest.prototype.open = function (method, url, ...rest) {
      return open.call(this, method, isAdUrl(url, scope.__velaOriginalUrl) ? "data:text/plain," : toProxy(url), ...rest);
    };
  }
  if (typeof scope.importScripts === "function") {
    const load = scope.importScripts;
    scope.importScripts = (...urls) => load.apply(scope, urls.map(toProxy));
  }
  for (const name of ["Worker", "SharedWorker"]) {
    const NativeWorker = scope[name];
    if (!NativeWorker) continue;
    scope[name] = new Proxy(NativeWorker, { construct(Target, args) {
      if (!/^(?:blob:|data:)/i.test(String(args[0]))) {
        const mapped = toProxy(args[0]);
        const hashAt = mapped.indexOf("#");
        const path = hashAt < 0 ? mapped : mapped.slice(0, hashAt);
        args[0] = path + (path.includes("?") ? "&" : "?") + "_vela_worker=1";
      }
      return Reflect.construct(Target, args);
    } });
  }
}