/* ===== THEME: light / dark (remembered in this browser; follows the device until you choose) ===== */
function themeNow(){var t=document.documentElement.getAttribute("data-theme");if(t==="dark"||t==="light")return t;return window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}
function themeBtn(){var b=$("thm");if(!b)return;var d=themeNow()==="dark";b.innerHTML=ic(d?"sun":"moon",18);b.title=d?"Switch to light mode":"Switch to dark mode";b.setAttribute("aria-label",b.title)}
function setTheme(t){var h=document.documentElement;h.classList.add("tx");h.setAttribute("data-theme",t);try{localStorage.setItem("ing4_theme",t)}catch(e){}themeBtn();setTimeout(function(){h.classList.remove("tx")},350)}
function togTheme(){setTheme(themeNow()==="dark"?"light":"dark")}
try{matchMedia("(prefers-color-scheme: dark)").addEventListener("change",themeBtn)}catch(e){}
themeBtn();
