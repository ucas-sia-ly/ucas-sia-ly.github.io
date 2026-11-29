/* Dependency-free image preview for static hosting, including GitHub Pages. */
(() => {
  'use strict';

  const dialog = document.querySelector('.image-viewer');
  const triggers = document.querySelectorAll('[data-image-viewer]');
  if (!dialog || !triggers.length || typeof dialog.showModal !== 'function') return;

  const stage = dialog.querySelector('.image-viewer-stage');
  const image = dialog.querySelector('.image-viewer-image');
  const status = dialog.querySelector('.image-viewer-status');
  const zoomLabel = dialog.querySelector('.image-viewer-zoom');
  const zoomIn = dialog.querySelector('[data-viewer-zoom-in]');
  const zoomOut = dialog.querySelector('[data-viewer-zoom-out]');
  const fit = dialog.querySelector('[data-viewer-fit]');
  const close = dialog.querySelector('[data-viewer-close]');
  const MIN_ZOOM = 0.25;
  const MAX_ZOOM = 8;
  let activeTrigger = null;
  let width = 0;
  let height = 0;
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;
  let drag = null;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function render() {
    const rect = stage.getBoundingClientRect();
    const limitX = Math.max(0, (width * scale - rect.width) / 2);
    const limitY = Math.max(0, (height * scale - rect.height) / 2);
    offsetX = clamp(offsetX, -limitX, limitX);
    offsetY = clamp(offsetY, -limitY, limitY);
    const left = (rect.width - width * scale) / 2 + offsetX;
    const top = (rect.height - height * scale) / 2 + offsetY;
    image.style.transform = `translate3d(${left}px, ${top}px, 0) scale(${scale})`;
    zoomLabel.textContent = `${Math.round(scale * 100)}%`;
    zoomIn.disabled = image.hidden || scale >= MAX_ZOOM;
    zoomOut.disabled = image.hidden || scale <= MIN_ZOOM;
    fit.disabled = image.hidden;
    stage.dataset.zoomed = String(limitX > 0 || limitY > 0);
  }

  function fitImage() {
    if (!dialog.open || !image.naturalWidth || !image.naturalHeight) return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const padding = Math.min(24, rect.width / 12, rect.height / 12);
    const ratio = Math.min(
      (rect.width - padding * 2) / image.naturalWidth,
      (rect.height - padding * 2) / image.naturalHeight
    );
    width = image.naturalWidth * ratio;
    height = image.naturalHeight * ratio;
    scale = 1;
    offsetX = 0;
    offsetY = 0;
    image.style.width = `${width}px`;
    image.style.height = `${height}px`;
    image.hidden = false;
    status.hidden = true;
    render();
  }

  function zoomTo(nextScale, clientX, clientY) {
    if (image.hidden) return;
    const rect = stage.getBoundingClientRect();
    const next = clamp(nextScale, MIN_ZOOM, MAX_ZOOM);
    const pointX = clientX === undefined ? 0 : clientX - rect.left - rect.width / 2;
    const pointY = clientY === undefined ? 0 : clientY - rect.top - rect.height / 2;
    const ratio = next / scale;
    // Keep the point under the cursor still while changing scale.
    offsetX = pointX - (pointX - offsetX) * ratio;
    offsetY = pointY - (pointY - offsetY) * ratio;
    scale = next;
    render();
  }

  function isOutsideImage(clientX, clientY) {
    const rect = image.getBoundingClientRect();
    return image.hidden || clientX < rect.left || clientX > rect.right ||
      clientY < rect.top || clientY > rect.bottom;
  }

  triggers.forEach((trigger) => {
    trigger.addEventListener('click', (event) => {
      // Keep normal image-link behavior for explicit new-tab clicks.
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const thumbnail = trigger.querySelector('img');
      if (!thumbnail) return;
      event.preventDefault();
      activeTrigger = trigger;
      image.hidden = true;
      width = 0;
      height = 0;
      scale = 1;
      offsetX = 0;
      offsetY = 0;
      status.textContent = 'Loading image…';
      status.hidden = false;
      image.alt = thumbnail.alt;
      dialog.showModal();
      document.documentElement.classList.add('image-viewer-open');
      close.focus();
      render();
      // Use only the original image, never the venue badge or thumbnail frame.
      image.src = thumbnail.currentSrc || thumbnail.src;
      if (image.complete && image.naturalWidth) fitImage();
    });
  });

  image.addEventListener('load', fitImage);
  image.addEventListener('error', () => {
    if (!dialog.open) return;
    image.hidden = true;
    status.textContent = 'Unable to load this image. Please close and try again.';
    status.hidden = false;
    render();
  });

  stage.addEventListener('wheel', (event) => {
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1;
    const delta = clamp(event.deltaY * unit, -400, 400);
    zoomTo(scale * Math.exp(-delta * 0.002), event.clientX, event.clientY);
  }, { passive: false });

  stage.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    drag = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      offsetX,
      offsetY,
      moved: false,
      outside: isOutsideImage(event.clientX, event.clientY)
    };
    stage.setPointerCapture(event.pointerId);
    event.preventDefault();
  });

  stage.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true;
    stage.classList.add('is-dragging');
    offsetX = drag.offsetX + dx;
    offsetY = drag.offsetY + dy;
    render();
  });

  function endDrag(event, allowClose) {
    if (!drag || event.pointerId !== drag.id) return;
    const shouldClose = allowClose && !drag.moved && drag.outside &&
      isOutsideImage(event.clientX, event.clientY);
    drag = null;
    stage.classList.remove('is-dragging');
    if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
    if (shouldClose) dialog.close();
  }

  stage.addEventListener('pointerup', (event) => endDrag(event, true));
  stage.addEventListener('pointercancel', (event) => endDrag(event, false));
  stage.addEventListener('lostpointercapture', () => {
    drag = null;
    stage.classList.remove('is-dragging');
  });
  stage.addEventListener('dblclick', fitImage);
  zoomIn.addEventListener('click', () => zoomTo(scale * 1.25));
  zoomOut.addEventListener('click', () => zoomTo(scale / 1.25));
  fit.addEventListener('click', fitImage);
  close.addEventListener('click', () => dialog.close());
  window.addEventListener('resize', fitImage);

  dialog.addEventListener('close', () => {
    if (drag && stage.hasPointerCapture(drag.id)) stage.releasePointerCapture(drag.id);
    drag = null;
    stage.classList.remove('is-dragging');
    document.documentElement.classList.remove('image-viewer-open');
    if (activeTrigger && activeTrigger.isConnected) activeTrigger.focus({ preventScroll: true });
  });
})();
