// DOM interaction tests. Native browser dialog layout/focus trapping is not emulated.
// Build local/_production-check first; run with jsdom available on NODE_PATH.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM, VirtualConsole } = require('jsdom');
const html = fs.readFileSync('local/_production-check/index.html', 'utf8');
const script = fs.readFileSync('assets/js/image-viewer.js', 'utf8');

function fixture() {
  const dom = new JSDOM(html, {
    url: 'https://ucas-sia-ly.github.io/',
    runScripts: 'outside-only',
    virtualConsole: new VirtualConsole()
  });
  const w = dom.window;
  const d = w.document;
  const dialog = d.querySelector('.image-viewer');
  const stage = d.querySelector('.image-viewer-stage');
  const image = d.querySelector('.image-viewer-image');
  const trigger = d.querySelector('[data-image-viewer]');
  const errors = [];
  w.addEventListener('error', (e) => errors.push(e.error));
  let size = { width: 1000, height: 600 };
  const captured = new Set();
  dialog.showModal = function () { this.open = true; };
  dialog.close = function () { this.open = false; this.dispatchEvent(new w.Event('close')); };
  stage.getBoundingClientRect = () => ({ left: 0, top: 64, ...size });
  Object.defineProperty(stage, 'clientHeight', { get: () => size.height });
  stage.setPointerCapture = (id) => captured.add(id);
  stage.hasPointerCapture = (id) => captured.has(id);
  stage.releasePointerCapture = (id) => {
    captured.delete(id);
    stage.dispatchEvent(new w.Event('lostpointercapture'));
  };
  Object.defineProperties(image, {
    naturalWidth: { get: () => 400 },
    naturalHeight: { get: () => 250 },
    complete: { get: () => false }
  });
  function rect() {
    const [, x, y, scale] = image.style.transform.match(/translate3d\(([^p]+)px, ([^p]+)px, 0\) scale\(([^)]+)\)/);
    const left = Number(x);
    const top = Number(y) + 64;
    const width = parseFloat(image.style.width) * Number(scale);
    const height = parseFloat(image.style.height) * Number(scale);
    return { left, top, width, height, right: left + width, bottom: top + height };
  }
  image.getBoundingClientRect = rect;
  w.eval(script);
  function open() {
    trigger.focus();
    const event = new w.MouseEvent('click', { bubbles: true, cancelable: true });
    trigger.dispatchEvent(event);
    assert.equal(event.defaultPrevented, true);
    image.dispatchEvent(new w.Event('load'));
  }
  function wheel(deltaY, x = 500, y = 364, deltaMode = 0) {
    const event = new w.WheelEvent('wheel', { deltaY, deltaMode, clientX: x, clientY: y, cancelable: true });
    stage.dispatchEvent(event);
    assert.equal(event.defaultPrevented, true, 'viewer wheel must not scroll the page');
  }
  function pointer(type, x, y) {
    const event = new w.Event(type, { bubbles: true, cancelable: true });
    Object.assign(event, { pointerId: 1, isPrimary: true, button: 0, clientX: x, clientY: y });
    stage.dispatchEvent(event);
  }
  function cleanup() {
    assert.deepEqual(errors, [], 'no uncaught event-handler errors');
    dom.window.close();
  }
  return { w, d, dialog, stage, image, trigger, open, wheel, pointer, rect, cleanup,
    resize: (width, height) => { size = { width, height }; w.dispatchEvent(new w.Event('resize')); } };
}

test('opens the original image without navigation or venue badge; title remains a paper link', () => {
  const f = fixture();
  const paperLink = f.d.querySelector('.publication-card-title a').href;
  f.open();
  assert.equal(f.dialog.open, true);
  assert.equal(f.w.location.href, 'https://ucas-sia-ly.github.io/');
  assert.equal(f.image.src, f.trigger.querySelector('img').src);
  assert.equal(f.trigger.href, f.image.src);
  assert.notEqual(paperLink, f.image.src);
  assert.equal(f.dialog.querySelector('.venue-badge'), null);
  assert.ok(f.d.documentElement.classList.contains('image-viewer-open'));
  assert.equal(f.d.activeElement, f.d.querySelector('[data-viewer-close]'));
  f.cleanup();
});

test('wheel zoom keeps the cursor point on the image and clamps zoom limits', () => {
  const f = fixture();
  f.open();
  const before = f.rect();
  const anchorX = 650;
  const anchorY = 400;
  const point = [(anchorX - before.left) / before.width, (anchorY - before.top) / before.height];
  f.wheel(-180, anchorX, anchorY);
  const after = f.rect();
  assert.ok(after.width > before.width);
  assert.ok(Math.abs((anchorX - after.left) / after.width - point[0]) < 1e-9);
  assert.ok(Math.abs((anchorY - after.top) / after.height - point[1]) < 1e-9);
  for (let i = 0; i < 20; i++) f.wheel(-1000);
  assert.equal(f.d.querySelector('.image-viewer-zoom').textContent, '800%');
  assert.equal(f.d.querySelector('[data-viewer-zoom-in]').disabled, true);
  for (let i = 0; i < 20; i++) f.wheel(1000);
  assert.equal(f.d.querySelector('.image-viewer-zoom').textContent, '25%');
  assert.equal(f.d.querySelector('[data-viewer-zoom-out]').disabled, true);
  f.cleanup();
});

test('drag pans a zoomed image, stays bounded, and does not accidentally close', () => {
  const f = fixture();
  f.open();
  for (let i = 0; i < 4; i++) f.wheel(-300);
  const before = f.rect();
  f.pointer('pointerdown', 500, 364);
  f.pointer('pointermove', 650, 420);
  f.pointer('pointerup', 650, 420);
  const moved = f.rect();
  assert.ok(moved.left > before.left);
  assert.ok(moved.top > before.top);
  assert.equal(f.dialog.open, true);
  f.pointer('pointerdown', 500, 364);
  f.pointer('pointermove', 10000, 10000);
  f.pointer('pointerup', 10000, 10000);
  const bounded = f.rect();
  assert.ok(bounded.left <= 0 && bounded.right >= 1000);
  assert.ok(bounded.top <= 64 && bounded.bottom >= 664);
  assert.equal(f.dialog.open, true);
  f.cleanup();
});

test('buttons, double click and viewport resizing restore a fitted image', () => {
  const f = fixture();
  f.open();
  f.d.querySelector('[data-viewer-zoom-in]').click();
  assert.equal(f.d.querySelector('.image-viewer-zoom').textContent, '125%');
  f.d.querySelector('[data-viewer-zoom-out]').click();
  assert.equal(f.d.querySelector('.image-viewer-zoom').textContent, '100%');
  f.wheel(-200);
  f.stage.dispatchEvent(new f.w.MouseEvent('dblclick'));
  assert.equal(f.d.querySelector('.image-viewer-zoom').textContent, '100%');
  f.wheel(-200);
  f.d.querySelector('[data-viewer-fit]').click();
  assert.equal(f.d.querySelector('.image-viewer-zoom').textContent, '100%');
  f.resize(320, 400);
  assert.ok(f.rect().width <= 320 && f.rect().height <= 400);
  f.cleanup();
});

test('image clicks stay open; backdrop and close button restore page scrolling and focus', () => {
  const f = fixture();
  f.open();
  f.pointer('pointerdown', 500, 364);
  f.pointer('pointerup', 500, 364);
  assert.equal(f.dialog.open, true);
  f.pointer('pointerdown', 5, 70);
  f.pointer('pointerup', 5, 70);
  assert.equal(f.dialog.open, false);
  assert.equal(f.d.documentElement.classList.contains('image-viewer-open'), false);
  assert.equal(f.d.activeElement, f.trigger);
  f.open();
  f.d.querySelector('[data-viewer-close]').click();
  assert.equal(f.dialog.open, false);
  assert.equal(f.d.activeElement, f.trigger);
  f.cleanup();
});

test('load errors show a message, disable zoom, and allow recovery on reopening', () => {
  const f = fixture();
  f.open();
  f.image.dispatchEvent(new f.w.Event('error'));
  assert.equal(f.image.hidden, true);
  assert.equal(f.d.querySelector('[data-viewer-zoom-in]').disabled, true);
  assert.match(f.d.querySelector('.image-viewer-status').textContent, /Unable to load/);
  f.d.querySelector('[data-viewer-close]').click();
  f.open();
  assert.equal(f.image.hidden, false);
  assert.equal(f.d.querySelector('.image-viewer-status').hidden, true);
  f.cleanup();
});
