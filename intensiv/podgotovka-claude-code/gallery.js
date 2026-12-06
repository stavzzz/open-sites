const viewer = document.querySelector('#shot-viewer');
const fullImage = viewer.querySelector('img');
const caption = viewer.querySelector('#shot-caption');
fullImage.addEventListener('load', () => {
  viewer.style.setProperty('--shot-ratio', fullImage.naturalWidth / fullImage.naturalHeight);
});

for (const preview of document.querySelectorAll('.shot-preview')) {
  preview.addEventListener('click', () => {
    const image = preview.querySelector('img');
    fullImage.src = image.currentSrc || image.src;
    fullImage.alt = image.alt;
    caption.textContent = preview.closest('figure').querySelector('figcaption').textContent;
    preview.focus({preventScroll: true});
    viewer.showModal();
  });
}

fullImage.addEventListener('click', () => viewer.close());
