const reader = document.querySelector('[data-reader]');
const books = new Map(
  Array.from(reader.querySelectorAll('[data-book]'), (link) => [link.dataset.book, link]),
);
const reading = reader.querySelector('.calligraphy-reading');
const title = reader.querySelector('#reader-title');
const fileInfo = reader.querySelector('[data-file-info]');
const openPdf = reader.querySelector('[data-open-pdf]');
const downloadPdf = reader.querySelector('[data-download-pdf]');
const previous = reader.querySelector('[data-prev]');
const next = reader.querySelector('[data-next]');
const jumpForm = reader.querySelector('[data-page-jump]');
const jump = jumpForm.elements.page;
const imageSlot = reader.querySelector('[data-page-image]');
const caption = reader.querySelector('[data-page-caption]');
const feedback = reader.querySelector('[data-page-error]');
const originalTitle = document.title;
let shown = null;

function pageLink(book, page) {
  return `#${book}/${page}`;
}

function setNavigation(link, book, page, total) {
  if (page < 1 || page > total) {
    link.removeAttribute('href');
    link.setAttribute('aria-disabled', 'true');
  } else {
    link.href = pageLink(book, page);
    link.removeAttribute('aria-disabled');
  }
}

function showPage() {
  const match = /^#([a-z0-9-]+)(?:\/(\d+))?$/.exec(location.hash);
  const book = match ? books.get(match[1]) : null;
  if (!book) {
    if (shown) shown.book.removeAttribute('aria-current');
    shown = null;
    reading.hidden = true;
    imageSlot.replaceChildren();
    document.title = originalTitle;
    return;
  }

  const key = book.dataset.book;
  const total = Number(book.dataset.pages);
  const page = Math.min(total, Math.max(1, Number(match[2] || 1)));
  const hash = pageLink(key, page);
  if (location.hash !== hash) history.replaceState(null, '', hash);
  if (shown?.book === book && shown.page === page) return;

  const newBook = shown?.book !== book;
  if (shown) shown.book.removeAttribute('aria-current');
  shown = { book, page };
  book.setAttribute('aria-current', 'true');
  reading.hidden = false;

  const name = book.textContent.trim();
  title.textContent = name;
  document.title = `${name} · 第 ${page} 页 · 视差手记`;
  fileInfo.textContent = `PDF 原件 · ${total} 页 · ${book.dataset.size}`;
  openPdf.href = book.dataset.original;
  downloadPdf.href = book.dataset.original;
  downloadPdf.download = book.dataset.filename;

  setNavigation(previous, key, page - 1, total);
  setNavigation(next, key, page + 1, total);
  jump.max = String(total);
  jump.value = String(page);
  caption.textContent = `第 ${page} 页，共 ${total} 页`;

  const image = new Image();
  image.alt = `《${name}》原件第 ${page} 页`;
  image.decoding = 'async';
  feedback.hidden = true;
  imageSlot.setAttribute('aria-busy', 'true');
  image.addEventListener('load', () => {
    if (image.isConnected) imageSlot.removeAttribute('aria-busy');
  });
  image.addEventListener('error', () => {
    if (!image.isConnected) return;
    imageSlot.removeAttribute('aria-busy');
    feedback.hidden = false;
  });
  imageSlot.replaceChildren(image);
  image.src = `${reader.dataset.pageRoot}${key}/${page}.webp`;

  if (newBook) {
    reading.scrollIntoView({block: 'start'});
    title.focus({preventScroll: true});
  }
}

for (const [key, link] of books) link.href = pageLink(key, 1);
jumpForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (shown && jump.reportValidity()) location.hash = pageLink(shown.book.dataset.book, jump.valueAsNumber);
});
window.addEventListener('hashchange', showPage);
showPage();
