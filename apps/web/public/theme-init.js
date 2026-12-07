// No-flash theme: apply the resolved theme class before first paint.
// Lives in its own file (not inline in index.html) so the CSP can stay
// script-src 'self' with no 'unsafe-inline' and no hashes to maintain.
(function () {
  try {
    var p = localStorage.getItem("codeapt.theme");
    var dark =
      p === "dark" ||
      ((p === "system" || !p) &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.add(dark ? "dark" : "light");
  } catch (e) {
    document.documentElement.classList.add("dark");
  }
})();
