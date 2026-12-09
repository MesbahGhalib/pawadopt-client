export function returnLocation(from, fallback = "/dashboard") {
  if (!from || typeof from.pathname !== "string" || !/^\/(?!\/)[^\\?#]*$/.test(from.pathname) ||
      [...from.pathname].some((character) => character.charCodeAt(0) < 32)) return fallback;
  const search = typeof from.search === "string" && from.search.startsWith("?") ? from.search : "";
  const hash = typeof from.hash === "string" && from.hash.startsWith("#") ? from.hash : "";
  return from.pathname + search + hash;
}
