(() => {
  'use strict';
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const prefix = document.body.dataset.prefix || '';
  const houses = window.DOM38_HOUSES || [];
  const money = n => new Intl.NumberFormat('ru-RU').format(n) + ' ₽';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const asset = name => prefix + 'assets/' + encodeURI(name);
  const icon = (name) => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">' + ({heart:'<path d="M20 5c-3-3-6-1-8 1-2-2-5-4-8-1-5 5 3 12 8 16 5-4 13-11 8-16Z"/>',pin:'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',play:'<path d="m9 6 9 6-9 6Z"/>',pause:'<path d="M9 5v14m6-14v14"/>',sound:'<path d="M3 9h4l5-4v14l-5-4H3Zm13-1a6 6 0 0 1 0 8"/>',chevron:'<path d="m9 5 7 7-7 7"/>'}[name] || '') + '</svg>';
  let favorites;
  try { favorites = new Set(JSON.parse(localStorage.getItem('dom38-favorites') || '[]')); } catch { favorites = new Set(); }
  let toastTimer;
  function toast(text) { const el = $('.toast'); if (!el) return; el.textContent = text; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2600); }
  function persistFavorites() { try { localStorage.setItem('dom38-favorites', JSON.stringify([...favorites])); } catch { toast('Браузер не разрешил сохранить избранное'); } }
  const burger = $('.burger'), nav = $('#navigation');
  function closeMenu() { nav?.classList.remove('open'); burger?.setAttribute('aria-expanded', 'false'); burger?.setAttribute('aria-label', 'Открыть меню'); }
  burger?.addEventListener('click', () => { const open = burger.getAttribute('aria-expanded') !== 'true'; burger.setAttribute('aria-expanded', String(open)); burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню'); nav.classList.toggle('open', open); });
  nav?.addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });
  document.addEventListener('click', e => { if (!e.target.closest('.header')) closeMenu(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  function favoriteButton(h) { return '<button class="round favorite" data-favorite="' + esc(h.id) + '" aria-label="В избранное: ' + esc(h.title) + '" aria-pressed="' + favorites.has(h.id) + '">' + icon('heart') + '</button>'; }
  function card(h) {
    return '<article class="house-card"><a class="card-image" data-house="'+esc(h.id)+'" href="'+prefix+'houses/'+encodeURIComponent(h.id)+'/index.html"><img src="'+asset(h.cover)+'" alt="'+esc(h.title+' — '+h.location)+'" loading="lazy" decoding="async"><span class="location-pill">'+icon('pin')+esc(h.location)+'</span><span class="photo-count">Фото + видео</span></a><div class="card-info">'+favoriteButton(h)+'<h3><a data-house="'+esc(h.id)+'" href="'+prefix+'houses/'+encodeURIComponent(h.id)+'/index.html">'+esc(h.title)+'</a></h3><div class="card-bottom"><strong>'+money(h.price)+'</strong><button class="round" data-house="'+esc(h.id)+'" aria-label="Подробнее: '+esc(h.title)+'">'+icon('chevron')+'</button></div></div></article>';
  }
  if ($('.home-cards')) $('.home-cards').innerHTML = houses.slice(0,3).map(card).join('');
  const filters = $('#filters');
  function renderCatalog() {
    if (!filters) return;
    const form = new FormData(filters), location = form.get('location'), max = Number(form.get('max')), sort = form.get('sort');
    let result = houses.filter(h => (!location || h.location === location) && (!max || h.price <= max) && (!$('#only-favorites').checked || favorites.has(h.id)));
    if (sort === 'asc') result.sort((a,b) => a.price - b.price);
    if (sort === 'desc') result.sort((a,b) => b.price - a.price);
    $('#catalog-grid').innerHTML = result.map(card).join('');
    $('#result-count').textContent = 'Найдено домов: ' + result.length;
    $('#empty').hidden = result.length > 0;
    const query = new URLSearchParams(); if (location) query.set('location', location); if (max) query.set('max', max); if (sort !== 'default') query.set('sort', sort);
    history.replaceState(null, '', locationPath() + (query.size ? '?' + query.toString() : '') + window.location.hash);
  }
  function locationPath() { return window.location.pathname; }
  if (filters) {
    const query = new URLSearchParams(window.location.search);
    for (const name of ['location','max','sort']) if (query.has(name)) filters.elements[name].value = query.get(name);
    filters.addEventListener('input', renderCatalog);
    filters.addEventListener('submit', e => { e.preventDefault(); renderCatalog(); });
    filters.addEventListener('reset', () => { $('#only-favorites').checked = false; setTimeout(renderCatalog); });
    $('#only-favorites').addEventListener('change', renderCatalog);
    renderCatalog();
  }
  document.addEventListener('click', e => {
    const button = e.target.closest('[data-favorite]');
    if (!button) return;
    const id = button.dataset.favorite;
    favorites.has(id) ? favorites.delete(id) : favorites.add(id);
    persistFavorites(); button.setAttribute('aria-pressed', String(favorites.has(id)));
    toast(favorites.has(id) ? 'Дом добавлен в избранное' : 'Дом удалён из избранного');
    if ($('#only-favorites')?.checked) renderCatalog();
  });
  function setupGallery(root = document) {
    $$('[data-gallery]', root).forEach(gallery => {
      if (gallery.dataset.ready) return; gallery.dataset.ready = 'true';
      const photos = $$('.gallery-photo', gallery); let index = 0;
      function show(delta) { index = (index + delta + photos.length) % photos.length; photos.forEach((photo,i) => photo.classList.toggle('active', i === index)); $('[data-gallery-count]', gallery).textContent = (index + 1) + ' / ' + photos.length; }
      $('[data-prev]', gallery)?.addEventListener('click', () => show(-1));
      $('[data-next]', gallery)?.addEventListener('click', () => show(1));
      gallery.tabIndex = 0;
      gallery.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); show(e.key === 'ArrowLeft' ? -1 : 1); } });
      let x = 0; gallery.addEventListener('touchstart', e => x = e.changedTouches[0].clientX, {passive:true});
      gallery.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - x; if (Math.abs(d) > 45) show(d > 0 ? -1 : 1); }, {passive:true});
    });
  }
  function setupVideos(root = document) {
    $$('[data-video]', root).forEach(wrap => {
      if (wrap.dataset.ready) return; wrap.dataset.ready = 'true';
      const video = $('video', wrap), play = $('.video-play', wrap), toggle = $('[data-toggle]', wrap), mute = $('[data-mute]', wrap), seek = $('[data-seek]', wrap);
      async function start() { try { $$('video').forEach(v => { if (v !== video) v.pause(); }); await video.play(); } catch { toast('Не удалось запустить видео. Попробуйте ещё раз.'); } }
      play.addEventListener('click', start);
      toggle.addEventListener('click', () => video.paused ? start() : video.pause());
      video.addEventListener('click', () => video.paused ? start() : video.pause());
      video.addEventListener('play', () => { wrap.classList.add('playing','has-started'); toggle.innerHTML = icon('pause'); toggle.setAttribute('aria-label','Пауза'); });
      video.addEventListener('pause', () => { wrap.classList.remove('playing'); toggle.innerHTML = icon('play'); toggle.setAttribute('aria-label','Продолжить видео'); });
      video.addEventListener('ended', () => wrap.classList.remove('playing'));
      video.addEventListener('timeupdate', () => { if (video.duration) seek.value = String(video.currentTime / video.duration * 100); });
      seek.addEventListener('input', () => { if (Number.isFinite(video.duration)) video.currentTime = video.duration * Number(seek.value) / 100; });
      mute.addEventListener('click', () => { video.muted = !video.muted; mute.setAttribute('aria-label', video.muted ? 'Включить звук' : 'Выключить звук'); mute.style.opacity = video.muted ? '.5' : '1'; });
    });
  }
  const dialog = $('#house-dialog'); let opener = null;
  function showHouse(id, updateHash = true) {
    const h = houses.find(x => x.id === id); if (!h || !dialog) return;
    opener = document.activeElement;
    const photos = h.photos?.length ? h.photos : [h.cover];
    $('#house-detail').innerHTML = '<div class="modal-layout"><div class="modal-gallery"><div class="gallery" data-gallery aria-label="Фотографии дома">'+photos.map((name,i) => '<img class="gallery-photo'+(!i ? ' active' : '')+'" src="'+asset(name)+'" alt="'+esc(h.title)+' — фото '+(i+1)+'" loading="lazy">').join('')+'<div class="gallery-controls"><button data-prev aria-label="Предыдущее фото">‹</button><span data-gallery-count>1 / '+photos.length+'</span><button data-next aria-label="Следующее фото">›</button></div></div></div><div class="modal-content"><div class="modal-location">'+esc(h.location)+' · Иркутский район</div><h2 id="modal-title">'+esc(h.title)+'</h2><div class="modal-price">'+money(h.price)+'</div><p>'+esc(h.description)+'</p><div class="property-specs">'+(h.bedrooms ? '<span>'+esc(h.bedrooms)+' спальни</span>' : '')+(h.plot ? '<span>Участок '+esc(h.plot)+' соток</span>' : '')+(h.material ? '<span>'+esc(h.material)+'</span>' : '')+'</div><p class="caption">'+(h.area ? 'Площадь дома: '+esc(h.area)+' м². ' : '')+(h.plot ? 'Участок: '+esc(h.plot)+' сот. ' : '')+'Актуальные характеристики и цену уточните у Татьяны.</p><a class="btn" href="https://wa.me/79041158389?text='+encodeURIComponent('Здравствуйте, Татьяна! Хочу записаться на просмотр: '+h.title+', '+h.location+', '+money(h.price)+'.')+'" target="_blank" rel="noopener">Записаться на просмотр</a><a class="text-btn" href="'+prefix+'houses/'+encodeURIComponent(h.id)+'/index.html">Открыть отдельную страницу</a><button class="text-btn" data-share="'+esc(h.id)+'">Скопировать ссылку на дом</button></div></div>' + (h.video ? '<div class="modal-video"><div class="video-wrap" data-video><video playsinline preload="none" poster="'+asset(photos[0])+'" src="'+asset(h.video)+'"></video><button class="video-play" aria-label="Смотреть видеообзор">'+icon('play')+'</button><div class="video-controls"><button data-toggle aria-label="Пауза">'+icon('pause')+'</button><input data-seek type="range" min="0" max="100" value="0" step="0.1" aria-label="Позиция видео"><button data-mute aria-label="Выключить звук">'+icon('sound')+'</button></div></div><div><h3>Пройдёмся по дому?</h3><p>Посмотрите видеообзор, чтобы рассмотреть комнаты и детали. А затем — встретимся на просмотре.</p><p class="caption">Оригинальный обзор DOM 38</p></div></div>' : '');
    setupGallery(dialog); setupVideos(dialog); $$('video').forEach(v => v.pause());
    if (!dialog.open) dialog.showModal(); document.body.classList.add('locked'); dialog.scrollTop = 0;
    if (updateHash) history.replaceState(null, '', '#house=' + encodeURIComponent(id));
  }
  function closeHouse() { dialog?.close(); }
  document.addEventListener('click', e => {
    const link = e.target.closest('[data-house]');
    if (link && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); showHouse(link.dataset.house); }
    const share = e.target.closest('[data-share]');
    if (share) copyText(new URL(prefix+'catalog/index.html#house='+encodeURIComponent(share.dataset.share),window.location.href).href);
  });
  $('[data-close]')?.addEventListener('click', closeHouse);
  dialog?.addEventListener('click', e => { if (e.target === dialog) { const r = dialog.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeHouse(); } });
  dialog?.addEventListener('close', () => { $$('video',dialog).forEach(v => v.pause()); document.body.classList.remove('locked'); if (window.location.hash.startsWith('#house=')) history.replaceState(null, '', window.location.pathname + window.location.search); opener?.focus(); });
  function hashHouse() { if (window.location.hash.startsWith('#house=')) showHouse(decodeURIComponent(window.location.hash.slice(7)), false); }
  window.addEventListener('hashchange', hashHouse); hashHouse();
  setupGallery(); setupVideos();
  const budget = $('#quiz-budget'), selectionForm = $('.selection-form');
  function updateSelection() { if (!budget) return; $('#budget-label').textContent = 'до '+(Number(budget.value)/1e6).toLocaleString('ru-RU')+' млн ₽'; const loc = selectionForm.elements.location.value; const count = houses.filter(h => (!loc || h.location === loc) && h.price <= Number(budget.value)).length; $('.selection-result').textContent = count ? 'В каталоге подходит домов: '+count : 'Подберём варианты лично — оставьте пожелания Татьяне'; }
  selectionForm?.addEventListener('input', updateSelection); updateSelection();
  async function copyText(text) { try { await navigator.clipboard.writeText(text); toast('Скопировано'); } catch { toast('Копирование недоступно. Используйте адрес страницы.'); } }
  let leadText = '';
  $('#lead-form')?.addEventListener('submit', e => { e.preventDefault(); const f = e.currentTarget; if (!f.reportValidity()) return; const values = new FormData(f); leadText = 'Здравствуйте, Татьяна! Меня зовут '+values.get('name')+'. Хочу подобрать дом. Мой телефон: '+values.get('phone')+'. '+values.get('message'); $('#send-lead').href = 'https://wa.me/79041158389?text='+encodeURIComponent(leadText); $('.lead-result').hidden = false; });
  $('#copy-lead')?.addEventListener('click', () => copyText(leadText));
  // Reveal sections once; content stays visible if animation libraries fail.
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (window.gsap && window.ScrollTrigger && !reduced) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.from('.hero h1', {y:24,opacity:0,duration:1,ease:'power3.out',delay:.15});
    gsap.from('.hero-text p,.hero-actions', {y:18,opacity:0,duration:.85,stagger:.13,delay:.35,ease:'power2.out'});
    gsap.from('.hero-object', {y:25,opacity:0,duration:.9,delay:.6,ease:'power2.out'});
    $$('.section').forEach(section => { const targets = [...section.children].filter(el => !el.matches('script')); gsap.from(targets, {y:24,opacity:0,duration:.8,stagger:.07,ease:'power2.out',scrollTrigger:{trigger:section,start:'top 88%',once:true}}); });
    if (window.matchMedia('(min-width: 900px) and (pointer:fine)').matches) {
      gsap.to('.hero-photo', {yPercent:8,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:1}});
      $$('.hero .btn,.about .btn').forEach(button => { button.addEventListener('pointermove', e => { const r = button.getBoundingClientRect(); gsap.to(button,{x:(e.clientX-r.left-r.width/2)*.08,y:(e.clientY-r.top-r.height/2)*.12,duration:.25}); }); button.addEventListener('pointerleave',()=>gsap.to(button,{x:0,y:0,duration:.35})); });
    }
  }
})();
