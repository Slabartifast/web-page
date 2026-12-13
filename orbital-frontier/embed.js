'use strict';
(() => {
  const section = document.getElementById('orbital-frontier');
  const frame = document.getElementById('orbital-frame');
  if (!section || !frame) return;
  function notify() {
    frame.contentWindow?.postMessage(
      {
        type: 'orbital-active',
        active: section.classList.contains('active'),
      },
      location.origin,
    );
  }
  new MutationObserver(notify).observe(section, { attributes: true, attributeFilter: ['class'] });
  frame.addEventListener('load', notify);
  window.addEventListener('message', (event) => {
    if (event.origin !== location.origin || event.source !== frame.contentWindow) return;
    if (event.data?.type !== 'orbital-height') return;
    const height = event.data.height;
    if (Number.isFinite(height) && height > 200 && height < 20000)
      frame.style.height = Math.ceil(height + 2) + 'px';
  });
})();
