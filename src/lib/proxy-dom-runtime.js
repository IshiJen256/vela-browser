export function installProxyDom() {
  const toProxy = window.__velaToProxy;
  for (const name of ["HTMLIFrameElement", "HTMLFrameElement", "HTMLScriptElement"]) {
    const prototype = window[name]?.prototype;
    const descriptor = prototype && Object.getOwnPropertyDescriptor(prototype, "src");
    if (descriptor?.set) Object.defineProperty(prototype, "src", {
      ...descriptor, set(value) { return descriptor.set.call(this, toProxy(value)); },
    });
  }
  const setAttribute = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (name, value) {
    if (String(name).toLowerCase() === "src" && /^(IFRAME|FRAME|SCRIPT)$/.test(this.tagName)) value = toProxy(value);
    return setAttribute.call(this, name, value);
  };
  for (const name of ["pushState", "replaceState"]) {
    const original = history[name];
    history[name] = function (state, title, url) {
      if (url == null) return original.call(this, state, title, url);
      const mapped = toProxy(url);
      const result = original.call(this, state, title, mapped);
      const match = /^\/api\/p\/(https?)\/([^/]+)(.*)$/.exec(new URL(mapped, location.origin).pathname);
      if (match) window.__velaOriginalUrl = match[1] + "://" + match[2] + (match[3] || "/") + new URL(mapped, location.origin).search;
      return result;
    };
  }
}