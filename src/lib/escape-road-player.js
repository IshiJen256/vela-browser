const PLAYER = {
  src: "https://escaperoad.io/escape-road-3.embed2",
  title: "Escape Road 3",
};

export function escapeRoadPlayer(value) {
  try {
    const url = new URL(value);
    if (!/^https?:$/.test(url.protocol)) return null;
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    const path = url.pathname.replace(/\/$/, "");
    if (host === "escaperoad.io" && /^\/(?:escape-road-3|escaperoad3)(?:\.embed2?)?$/.test(path)) return PLAYER;
    if (host === "gamea.azgame.io" && path === "/escape-road-3") return PLAYER;
    return null;
  } catch {
    return null;
  }
}