// 共用 UI 小工具：頁首標題、導覽、Tabbar 高亮
export function setHeader(title, { showBack = false } = {}) {
  const titleEl = document.getElementById("header-title");
  const backBtn = document.getElementById("header-back");
  if (titleEl) titleEl.textContent = title;
  if (backBtn) backBtn.style.visibility = showBack ? "visible" : "hidden";
}

export function setActiveTab(tab) {
  document.querySelectorAll("#tabbar button").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tab);
  });
}

export function navigate(hash) {
  location.hash = hash;
}

export function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[c]);
}
