const viewer = document.querySelector('#shot-viewer');
const fullImage = viewer.querySelector('img');
const caption = viewer.querySelector('#shot-caption');

for (const preview of document.querySelectorAll('.shot-preview')) {
  preview.addEventListener('click', () => {
    const image = preview.querySelector('img');
    fullImage.src = image.currentSrc || image.src;
    caption.textContent = image.alt;
    preview.focus({preventScroll: true});
    viewer.showModal();
  });
}

viewer.addEventListener('click', event => {
  if (event.target !== viewer) return;
  const rect = viewer.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom) viewer.close();
});
