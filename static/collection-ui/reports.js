// This shell applies to rendered HTML only. The report generator owns its contents.
const body = document.body;
if (!body.querySelector('.report-mast')) {
  body.classList.add('parallax-report');
  const localNav = body.querySelector('nav.nav');
  if (localNav && getComputedStyle(localNav).position === 'fixed') {
    body.classList.add('report-dark');
  }
  const banner = document.createElement('header');
  banner.className = 'report-mast';
  banner.innerHTML = '<a class="report-home" href="https://zorrozou.online/"><i lang="en">Parallax</i><span>视差手记</span></a><a class="report-back" href="https://zorrozou.online/demos/">返回实验室 ↗</a>';
  body.prepend(banner);
  if (!document.title.includes('视差手记')) document.title += ' · 视差手记';
}
