const toastEl = document.getElementById("toast");
export function toast(msg, ms = 2200){
 if(!toastEl) return;
 toastEl.textContent = msg;
 toastEl.classList.add("show");
 window.clearTimeout(toastEl.__t);
 toastEl.__t = window.setTimeout(() => toastEl.classList.remove("show"), ms);
}
export function qs(sel, root=document){ return root.querySelector(sel); }
export function qsa(sel, root=document){ return [...root.querySelectorAll(sel)]; }
export function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }