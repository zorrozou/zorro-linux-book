// The helper can outlive its private report generator. Keep the public reader usable.
window.showReportArchive = function showReportArchive() {
  const status = document.querySelector("#status");
  if (!status) return;
  const panel = status.closest(".box");
  for (const box of document.querySelectorAll(".box")) {
    if (box !== panel) box.hidden = true;
  }
  status.textContent = "生成服务暂不可用，可以继续阅读已有日报。";
  if (!panel || panel.querySelector("a")) return;
  const archive = document.createElement("a");
  archive.href = "/weibo-helper/report.html";
  archive.textContent = "阅读已有日报 →";
  panel.append(archive);
};
