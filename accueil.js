const find = selector => document.querySelector(selector);
const labels = [...document.querySelectorAll('[data-en]')];
labels.forEach(label => { label.dataset.fr = label.textContent; });
let language = 'fr';
try { language = localStorage.getItem('oba-language') === 'en' ? 'en' : 'fr'; } catch {}
function translate() {
  document.documentElement.lang = language;
  labels.forEach(label => { label.textContent = label.dataset[language]; });
  const button = find('#language');
  button.textContent = language === 'fr' ? 'EN' : 'FR';
  button.setAttribute('aria-label', language === 'fr' ? 'English' : 'Français');
}
translate();
find('#language').onclick = () => {
  language = language === 'fr' ? 'en' : 'fr';
  try { localStorage.setItem('oba-language', language); } catch {}
  translate();
};
const dialog = find('#postcard');
const canvas = find('canvas');
const ctx = canvas.getContext('2d');
const view = find('#view');
const signature = find('#signature');
const save = find('#save-card');
let currentImage;
let revision = 0;
let downloadUrl;
function updateDownload() {
  const version = ++revision;
  save.removeAttribute('href');
  canvas.toBlob(blob => {
    if (!blob || version !== revision) return;
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    downloadUrl = URL.createObjectURL(blob);
    save.href = downloadUrl;
  }, 'image/png');
}
function draw() {
  if (!currentImage) return;
  ctx.fillStyle = '#faf4e5';
  ctx.fillRect(0, 0, 1200, 800);
  const scale = Math.max(1140 / currentImage.width, 490 / currentImage.height);
  const w = 1140 / scale, h = 490 / scale;
  ctx.drawImage(currentImage, (currentImage.width-w)/2, (currentImage.height-h)/2, w, h, 30, 30, 1140, 490);
  ctx.fillStyle = '#173d35';
  ctx.font = '22px sans-serif';
  ctx.fillText('OUJDA   /   MAROC                                         1915', 42, 570);
  ctx.font = 'italic 61px Georgia';
  ctx.fillText('Lycée Omar Ibn Abdellaziz', 40, 658, 1110);
  ctx.font = '30px Georgia';
  ctx.fillText(signature.value.trim(), 44, 724, 1100);
  ctx.font = '18px sans-serif';
  ctx.fillText('Photo © Moonik · Wikimedia Commons · CC BY-SA 3.0 · recadrage / crop', 44, 773);
  updateDownload();
}
function loadView() {
  const chosen = view.value;
  const picture = new Image();
  currentImage = null;
  revision++;
  save.removeAttribute('href');
  find('#card-status').textContent = '';
  picture.onload = () => {
    if (view.value !== chosen) return;
    currentImage = picture;
    draw();
  };
  picture.onerror = () => {
    if (view.value === chosen) find('#card-status').textContent = language === 'fr' ? 'Photo indisponible. Choisissez une autre vue.' : 'Photo unavailable. Choose another view.';
  };
  picture.src = chosen;
}
find('#open-card').onclick = () => { dialog.showModal(); loadView(); };
view.onchange = loadView;
signature.oninput = draw;
