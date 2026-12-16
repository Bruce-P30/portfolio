// Monochrome silk. All light, folds and grain are drawn locally.
(() => {
  'use strict';
  const canvas = document.getElementById('light');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    canvas.style.background = 'linear-gradient(63deg,#000 31%,#232323 34%,#000 35% 51%,#aaa 64%,#090909 68%,#ddd 82%,#000 88%)';
    return;
  }

  // The offsets measure distance from each ridge, as a fraction of the frame.
  // Shearing the gradient shifts its angle without raster-stretching a still.
  function fold(stops) {
    const left = stops[0][0], right = stops[stops.length - 1][0];
    const paint = ctx.createLinearGradient(left, 0, right, 0);
    for (const [x, value, alpha = 1] of stops) {
      paint.addColorStop((x - left) / (right - left), `rgba(${value},${value},${value},${alpha})`);
    }
    return (top, slope, width, brightness = 1) => {
      const { width: w, height: h } = canvas;
      ctx.setTransform(w * width, 0, w * slope, h, w * top, 0);
      ctx.globalAlpha = brightness;
      ctx.fillStyle = paint;
      ctx.fillRect(left, 0, right - left, 1);
    };
  }

  const farEdge = fold([
    [-.075, 0], [-.038, 3], [-.018, 21], [-.005, 43], [0, 46],
    [.009, 36], [.021, 12], [.034, 0]
  ]);
  const thread = fold([
    [-.087, 0, 0], [-.06, 17, .2], [-.038, 25], [-.018, 5], [-.008, 18],
    [-.003, 62], [0, 96], [.002, 69], [.006, 27], [.014, 5], [.028, 0]
  ]);
  const silk = fold([
    [-.19, 0], [-.129, 4], [-.102, 15], [-.068, 57], [-.046, 123],
    [-.023, 167], [0, 192], [.026, 194], [.05, 178], [.096, 155], [.19, 65]
  ]);
  const sheen = fold([
    [-.023, 255, 0], [-.01, 255, .1], [-.003, 255, .5], [0, 255, .92],
    [.003, 251, .52], [.012, 190, .15], [.019, 166, 0]
  ]);
  const shadow = fold([
    [-.058, 0, 0], [-.038, 0, .1], [-.016, 0, .46], [0, 0, .82],
    [.009, 0, .86], [.021, 0, .66], [.042, 0, .06], [.051, 0, 0]
  ]);
  const crease = fold([
    [-.063, 255, 0], [-.044, 223, .24], [-.023, 237, .61],
    [-.012, 233, .86], [-.007, 174], [-.003, 66], [-.0006, 0],
    [.0005, 0], [.0011, 136], [.0024, 220], [.009, 201],
    [.036, 169], [.084, 144], [.16, 160], [.25, 0]
  ]);
  const rim = fold([
    [-.128, 155, 0], [-.085, 163, .51], [-.052, 175], [-.028, 200],
    [-.012, 230], [0, 248], [.01, 238], [.019, 201], [.029, 111],
    [.039, 45], [.052, 7], [.068, 0], [.35, 0]
  ]);

  // A stationary, seamless grain keeps the silver gradients free of banding.
  const tile = document.createElement('canvas');
  tile.width = tile.height = 192;
  const ink = tile.getContext('2d');
  const pixels = ink.createImageData(tile.width, tile.height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = Math.random() * 255;
    pixels.data[i + 3] = 255;
  }
  ink.putImageData(pixels, 0, 0);
  const grain = ctx.createPattern(tile, 'repeat');
  const shade = ctx.createRadialGradient(0, 0, .02, 0, 0, .32);
  shade.addColorStop(0, 'rgba(0,0,0,.56)');
  shade.addColorStop(.65, 'rgba(0,0,0,.26)');
  shade.addColorStop(1, 'rgba(0,0,0,0)');

  function paint(t) {
    const w = canvas.width, h = canvas.height;
    const wave = Math.sin(t * .29);
    const turn = Math.sin(t * .42);
    const drift = Math.sin(t * .19) * .045 + Math.max(0, 1.6 - w / h) * .05;
    const tilt = .066 * turn;
    const spread = 1 + .125 * wave;
    const root = .593 + drift - .29 * tilt;
    const slope = .202 + tilt;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    farEdge(root - .624 * spread, slope + .31 + .03 * wave, spread, .92 - .08 * turn);
    thread(root - .50 * spread, slope + .215 + .02 * turn, spread, .79 + .20 * wave);
    silk(root - .151 * spread, slope + .113, spread);
    sheen(root - .127 * spread, slope + .16 - .025 * wave, spread, .9 + .1 * turn);
    shadow(root - .07 * spread, slope + .054 + .016 * turn, spread);
    crease(root, slope, spread);
    rim(root + .186 * spread, slope - .11 + .014 * wave, spread);

    // Expand the dark centre where the greeting wraps on smaller screens.
    const small = Math.min(1, Math.max(0, (900 - canvas.clientWidth) / 510));
    ctx.setTransform(w * (1 + small), 0, 0, h, w * .53, h * (.48 + small * .09));
    ctx.fillStyle = shade;
    ctx.fillRect(-.5, -.5, 1, 1);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = .063;
    ctx.fillStyle = grain;
    ctx.fillRect(0, 0, w, h);
  }

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = true, elapsed = 0, last = 0, frame = 0;
  function tick(now) {
    if (!last) last = now;
    if (now - last >= 32) {
      elapsed += Math.min(80, now - last) / 1000;
      last = now;
      paint(elapsed);
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    if (!visible || document.hidden) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(devicePixelRatio || 1, 1.6, 1600 / w, 1000 / h);
    const width = Math.max(1, Math.round(w * scale));
    const height = Math.max(1, Math.round(h * scale));
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    paint(motion.matches ? 0 : elapsed);
    if (!motion.matches) frame = requestAnimationFrame(tick);
  }
  new ResizeObserver(sync).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(canvas);
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', sync);
  sync();
})();
