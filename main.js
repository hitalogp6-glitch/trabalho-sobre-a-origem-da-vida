export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function qs(sel, root = document) {
  return root.querySelector(sel);
}

export function toast(msg, ms = 2200) {
  const el = document.getElementById("toast");
  if (!el) {
    console.log(msg);
    return;
  }
  el.textContent = msg;
  el.classList.add("show");
  window.clearTimeout(toast.__t);
  toast.__t = window.setTimeout(() => el.classList.remove("show"), ms);
}