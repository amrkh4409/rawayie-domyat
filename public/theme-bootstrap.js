(function () {
  try {
    var k = "rawaya-theme";
    var s = localStorage.getItem(k) || "system";
    var m = window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
    var r = s === "system" ? m : s;
    var d = document.documentElement;
    d.classList.toggle("dark", r === "dark");
    d.classList.toggle("light", r === "light");
    d.style.colorScheme = r;
  } catch {}
})();
