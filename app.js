(() => {
  'use strict';
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const titles = {
    grid: ['玩偶女孩','小狗看手机','彩色笑脸','彭照文','冬日小女孩','键盘','秀场前排','雪地骑马','芯片'],
    portrait: ['复古拍贴','四宫格写真','巴黎街拍','连拍拼图','雨夜街拍','蓝调都市','居家自拍','俯拍人像','光影人像','家庭剪影','白底肖像','金色人像'],
    video: ['餐厅即兴舞蹈','萌娃双人舞','录音棚说唱','墨镜群舞','萌宠采访','未来舞台','奶瓶反转短剧','冬日萌娃','秀场前排','人物动态','巨人与怪兽','雪地骑马','宠物短剧','街头变身'],
    ad: ['童年合照','草地小狗','时光回溯','家庭影像','足球赛场','亲子拼贴','街头走秀','海边人像'],
    smb: ['汉堡','牛仔服装','草原小径','冰饮']
  };
  const file = (set, i) => 'media/' + set + '-' + String(i + 1).padStart(2, '0');
  const menu = $('.menu');
  const setMenu = open => menu.setAttribute('aria-expanded', String(open));
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('click', e => { if (!menu.contains(e.target)) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  const viewer = $('#viewer');
  const mainVideo = $('video', viewer);
  let current;
  let preview;
  const stopPreview = () => {
    if (!preview) return;
    const {tile, clip} = preview;
    preview = null;
    tile.classList.remove('playing');
    clip.pause();
    clip.removeAttribute('src');
    clip.load();
    clip.remove();
  };
  const watch = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) {
        if (e.target === preview?.tile) stopPreview();
        if (e.target.tagName === 'VIDEO' && e.target !== document.pictureInPictureElement) e.target.pause();
      }
    }
  });
  function pauseFilms(except) {
    document.querySelectorAll('main video:not(.sample)').forEach(v => {
      if (v !== except && !v.paused) v.pause();
    });
  }
  function hover(tile, path) {
    if (viewer.open || reduced.matches || !matchMedia('(hover:hover)').matches) return;
    stopPreview();
    const clip = document.createElement('video');
    clip.loop = clip.muted = clip.playsInline = true;
    clip.setAttribute('aria-hidden','true');
    clip.className = 'sample';
    clip.src = path + '.mp4';
    preview = { tile, clip };
    tile.append(clip);
    clip.play().then(() => {
      if (preview?.clip === clip) tile.classList.add('playing');
    }).catch(() => { if (preview?.clip === clip) stopPreview(); });
  }
  function show(group, index) {
    stopPreview();
    pauseFilms();
    const pos = (index + group.length) % group.length;
    const entry = group[pos];
    current = { group, pos };
    mainVideo.pause();
    mainVideo.poster = entry.path + '.jpg';
    mainVideo.src = entry.path + '.mp4';
    mainVideo.setAttribute('aria-label',entry.title);
    viewer.style.setProperty('--ratio',entry.grid ? '1.067' : '.5625');
    $('.count', viewer).textContent = (pos+1) + ' / ' + group.length;
    if (!viewer.open) viewer.showModal();
    mainVideo.play().catch(() => {});
  }
  mainVideo.addEventListener('loadedmetadata', () => {
    if (mainVideo.videoHeight) viewer.style.setProperty('--ratio',mainVideo.videoWidth/mainVideo.videoHeight);
  });
  const change = delta => show(current.group, current.pos + delta);
  $('.previous',viewer).onclick = () => change(-1);
  $('.next',viewer).onclick = () => change(1);
  $('.close',viewer).onclick = () => viewer.close();
  viewer.onclick = e => { if (e.target === viewer) viewer.close(); };
  viewer.addEventListener('keydown', e => {
    if (e.target === mainVideo) return;
    if (e.key === 'ArrowLeft') change(-1);
    if (e.key === 'ArrowRight') change(1);
  });
  viewer.addEventListener('close', () => {
    mainVideo.pause();
    mainVideo.removeAttribute('src');
    mainVideo.removeAttribute('poster');
    mainVideo.load();
    current = null;
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    stopPreview();
    mainVideo.pause();
    pauseFilms();
  });
  function card(set, index, group) {
    const path = file(set,index);
    const title = titles[set][index];
    const profile = set === 'grid' && index === 3;
    const tile = document.createElement(profile ? 'a' : 'button');
    tile.className = 'tile';
    const img = new Image();
    img.alt = title;
    img.draggable = false;
    img.decoding = 'async';
    if (set !== 'grid' || index%3 !== 0) img.loading = 'lazy';
    img.src = path + '.jpg';
    tile.append(img);
    if (profile) {
      tile.href = '#about-me';
      tile.setAttribute('aria-label','关于彭照文');
    } else {
      const entry = {path,title,grid:set==='grid',tile};
      group.push(entry);
      tile.setAttribute('aria-label','播放' + title);
      tile.onclick = () => {
        const visible = group.filter(item => item.tile.getClientRects().length);
        show(visible,visible.indexOf(entry));
      };
      tile.onpointerenter = e => { if (e.pointerType === 'mouse') hover(tile,path); };
      tile.onpointerleave = () => { if (preview?.tile === tile) stopPreview(); };
      watch.observe(tile);
    }
    return tile;
  }
  const mosaic = $('.mosaic');
  const grid = [];
  for (let c = 0; c < 3; c++) {
    const col = document.createElement('div');
    col.className = 'column';
    for (let i = c*3; i < c*3+3; i++) col.append(card('grid',i,grid));
    mosaic.append(col);
  }
  let ticking = false;
  function scaleGrid() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const progress = Math.max(0, Math.min(1,window.scrollY/520));
      mosaic.style.setProperty('--scale', .88 + .12*progress);
      ticking = false;
    });
  }
  window.addEventListener('scroll',scaleGrid,{passive:true});
  scaleGrid();

  function arrow(container, type, label) {
    const btn = document.createElement('button');
    btn.className = type;
    btn.setAttribute('aria-label',label);
    container.append(btn);
    return btn;
  }
  for (const row of document.querySelectorAll('.carousel')) {
    const set = row.dataset.set;
    const group = [];
    const track = document.createElement('div');
    track.className = 'track';
    row.setAttribute('role','region');
    row.setAttribute('aria-roledescription','轮播');
    titles[set].forEach((_,i) => track.append(card(set,i,group)));
    row.append(track);
    const prev = arrow(row,'previous','上一组');
    const next = arrow(row,'next','下一组');
    function update() {
      prev.disabled = track.scrollLeft < 2;
      next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
    }
    function page(delta) {
      stopPreview();
      track.scrollBy({left:delta*(track.clientWidth+18)});
    }
    prev.onclick = () => page(-1);
    next.onclick = () => page(1);
    track.addEventListener('scroll',update,{passive:true});
    track.addEventListener('keydown', e => {
      if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      const adjacent = e.key === 'ArrowRight' ? e.target.nextElementSibling : e.target.previousElementSibling;
      adjacent?.focus();
    });
    new ResizeObserver(update).observe(track);
    update();
  }
  const prepareTvc = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.preload = 'metadata';
      prepareTvc.unobserve(target);
    }
  }, {rootMargin:'320px 0px'});
  for (const v of document.querySelectorAll('.films video,.tvc')) {
    watch.observe(v);
    v.addEventListener('play', () => { stopPreview(); pauseFilms(v); });
    if (v.classList.contains('tvc')) {
      prepareTvc.observe(v);
      continue;
    }
    const caption = $('figcaption',v.parentElement);
    const play = document.createElement('button');
    play.className = 'play';
    const sync = () => {
      play.classList.toggle('active',!v.paused);
      play.setAttribute('aria-label',(v.paused ? '播放' : '暂停') + v.getAttribute('aria-label'));
      v.controls = !v.paused || v.currentTime > 0;
    };
    play.onclick = () => { if (v.paused) v.play().catch(() => {v.controls = true;}); else v.pause(); };
    v.addEventListener('click',() => { if (!v.controls) v.play().catch(() => {v.controls = true;}); });
    v.addEventListener('play',sync);
    v.addEventListener('pause',sync);
    v.addEventListener('ended',() => { v.load(); sync(); });
    caption.prepend(play);
    sync();
  }
})();
