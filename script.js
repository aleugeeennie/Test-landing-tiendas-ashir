/* =========================
   Tiendas Ashir interactions
   ========================= */
(function(){
  const WA_NUMBER = '525510492092';
  const $ = (s, ctx=document) => ctx.querySelector(s);
  const $$ = (s, ctx=document) => Array.from(ctx.querySelectorAll(s));
  const page = document.body.dataset.page || 'home';


  // Mercado Libre public images: replaces fallback visuals with real product photos when the page has internet access.
  const mlImageCache = new Map();
  async function fetchMercadoImage(type, id){
    const key = `${type}:${id}`;
    if(mlImageCache.has(key)) return mlImageCache.get(key);
    const clean = String(id || '').replace(/-/g,'');
    const endpoints = type === 'item'
      ? [`https://api.mercadolibre.com/items/${clean}`]
      : [`https://api.mercadolibre.com/products/${clean}`, `https://api.mercadolibre.com/items/${clean}`];
    for(const endpoint of endpoints){
      try{
        const res = await fetch(endpoint, {mode:'cors'});
        if(!res.ok) continue;
        const data = await res.json();
        const pic = (data.pictures && data.pictures[0]) || data.main_picture || null;
        const url = pic?.secure_url || pic?.url || data.secure_thumbnail || data.thumbnail || '';
        if(url){ mlImageCache.set(key, url); return url; }
      }catch(err){}
    }
    mlImageCache.set(key, '');
    return '';
  }
  function hydrateMercadoImages(){
    $$('.ml-image').forEach(async img=>{
      const id = img.dataset.mlId;
      if(!id) return;
      img.classList.add('is-loading');
      const url = await fetchMercadoImage(img.dataset.mlType || 'product', id);
      if(url){
        const tester = new Image();
        tester.onload = ()=>{ img.src = url; img.classList.remove('is-loading'); img.classList.add('is-loaded'); };
        tester.onerror = ()=> img.classList.remove('is-loading');
        tester.src = url;
      }else{
        img.classList.remove('is-loading');
      }
    });
  }
  hydrateMercadoImages();

  // Progress bar + navbar
  const progress = $('.scroll-progress span');
  const nav = $('#siteNav') || $('.site-nav');
  function onScroll(){
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const pct = max > 0 ? (window.scrollY / max) * 100 : 0;
    if(progress) progress.style.width = pct + '%';
    if(nav) nav.classList.toggle('is-scrolled', window.scrollY > 20);
  }
  window.addEventListener('scroll', onScroll, {passive:true}); onScroll();

  // Mobile menu
  const toggle = $('#menuToggle'); const menu = $('#mobileMenu');
  if(toggle && menu){
    toggle.addEventListener('click',()=>{ const active = menu.classList.toggle('active'); toggle.classList.toggle('active', active); toggle.setAttribute('aria-expanded', active ? 'true':'false'); });
    $$('#mobileMenu a').forEach(a=>a.addEventListener('click',()=>{ menu.classList.remove('active'); toggle.classList.remove('active'); toggle.setAttribute('aria-expanded','false'); }));
  }

  // Custom cursor
  const isCoarse = window.matchMedia('(pointer: coarse)').matches;
  if(!isCoarse){
    const dot = $('.cursor-dot'); const follower = $('.cursor-follower');
    let mx=window.innerWidth/2, my=window.innerHeight/2, fx=mx, fy=my;
    document.body.classList.add('cursor-ready');
    window.addEventListener('mousemove', e=>{ mx=e.clientX; my=e.clientY; if(dot){ dot.style.left=mx+'px'; dot.style.top=my+'px'; }}, {passive:true});
    function loop(){ fx += (mx-fx)*0.16; fy += (my-fy)*0.16; if(follower){ follower.style.left=fx+'px'; follower.style.top=fy+'px'; } requestAnimationFrame(loop); }
    loop();
    const interactive = 'a,button,input,textarea,select,.tilt,.faq-item,.product-card';
    document.addEventListener('mouseover', e=>{ if(e.target.closest(interactive)) document.body.classList.add('cursor-active'); });
    document.addEventListener('mouseout', e=>{ if(e.target.closest(interactive)) document.body.classList.remove('cursor-active'); });
  }

  // Reveal / split / counters with one observer
  const easeOutCubic = t => 1 - Math.pow(1-t,3);
  function animateCounter(el){
    if(el.dataset.done) return; el.dataset.done = '1';
    const target = Number(el.dataset.count || 0); const suffix = el.dataset.suffix || ''; const start = performance.now(); const duration = 1250;
    function tick(now){ const p = Math.min(1,(now-start)/duration); const v = Math.round(target * easeOutCubic(p)); el.textContent = v + suffix; if(p<1) requestAnimationFrame(tick); }
    requestAnimationFrame(tick);
  }
  const io = new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){
        const el = entry.target;
        el.classList.add('is-visible');
        if(el.classList.contains('counter')) animateCounter(el);
        $$('.counter', el).forEach(animateCounter);
      }
    });
  }, {threshold:.12, rootMargin:'0px 0px -6% 0px'});
  $$('.reveal,.split-title,.fade-up,.counter').forEach(el=>io.observe(el));

  // Tilt cards
  $$('.tilt').forEach(card=>{
    card.addEventListener('mousemove', e=>{
      if(window.matchMedia('(pointer: coarse)').matches) return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX-r.left)/r.width - .5;
      const y = (e.clientY-r.top)/r.height - .5;
      card.style.transform = `perspective(900px) rotateX(${(-y*5).toFixed(2)}deg) rotateY(${(x*6).toFixed(2)}deg) translate3d(0,-3px,0)`;
    });
    card.addEventListener('mouseleave',()=>{ card.style.transform=''; });
  });

  // Particles
  function initParticles(canvas){
    const ctx = canvas.getContext('2d');
    let w=0,h=0,dpr=1,particles=[];
    const colors = ['rgba(255,92,38,.45)','rgba(255,153,71,.36)','rgba(0,40,84,.32)'];
    function resize(){
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2); w = rect.width; h = rect.height; canvas.width = Math.max(1,w*dpr); canvas.height = Math.max(1,h*dpr); ctx.setTransform(dpr,0,0,dpr,0,0);
      const count = Math.min(72, Math.max(22, Math.floor(w*h/18000)));
      particles = Array.from({length:count},()=>({x:Math.random()*w,y:Math.random()*h,r:Math.random()*2.4+0.8,vx:(Math.random()-.5)*0.28,vy:(Math.random()-.5)*0.28,c:colors[Math.floor(Math.random()*colors.length)]}));
    }
    function draw(){
      ctx.clearRect(0,0,w,h);
      particles.forEach(p=>{ p.x+=p.vx; p.y+=p.vy; if(p.x<0||p.x>w)p.vx*=-1; if(p.y<0||p.y>h)p.vy*=-1; ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2); ctx.fillStyle=p.c; ctx.fill(); });
      requestAnimationFrame(draw);
    }
    resize(); draw(); window.addEventListener('resize', resize, {passive:true});
  }
  if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){ $$('.particles').forEach(initParticles); }

  // Category tabs / catalog filter
  const tabs = $$('.tab'); const cards = $$('.product-card');
  tabs.forEach(tab=>{
    tab.addEventListener('click',()=>{
      tabs.forEach(t=>t.classList.remove('active')); tab.classList.add('active');
      const filter = tab.dataset.filter;
      cards.forEach(card=>{ card.classList.toggle('is-hidden', filter !== 'all' && card.dataset.category !== filter); });
    });
  });

  // Product quote selection
  const selected = new Set((sessionStorage.getItem('ashirProducts') || '').split('|').filter(Boolean));
  const productsInput = $('#productsInput'); const selectedCount = $('#selectedCount'); const drawer = $('#quoteDrawer'); const drawerTitle = $('#drawerTitle'); const drawerItems = $('#drawerItems'); const drawerClose = $('#drawerClose');
  function syncSelection(){
    const arr = Array.from(selected);
    sessionStorage.setItem('ashirProducts', arr.join('|'));
    if(productsInput) productsInput.value = arr.join(', ');
    if(selectedCount) selectedCount.textContent = String(arr.length);
    if(drawerTitle) drawerTitle.textContent = arr.length + (arr.length === 1 ? ' producto seleccionado' : ' productos seleccionados');
    if(drawerItems) drawerItems.textContent = arr.length ? arr.join(' · ') : 'Elige productos del catálogo.';
    if(drawer) drawer.classList.toggle('active', arr.length > 0);
    $$('.product-card').forEach(card=>{
      const btn = $('.quote-btn', card);
      if(!btn) return;
      const added = selected.has(card.dataset.product);
      card.classList.toggle('is-selected', added);
      btn.classList.toggle('added', added); btn.textContent = added ? '✓ Agregado' : 'Cotizar';
    });
  }
  $$('.quote-btn').forEach(btn=>{
    btn.addEventListener('click',()=>{
      const card = btn.closest('.product-card'); const product = card?.dataset.product;
      if(!product) return;
      selected.has(product) ? selected.delete(product) : selected.add(product);
      syncSelection();
    });
  });
  if(drawerClose) drawerClose.addEventListener('click',()=>drawer.classList.remove('active'));
  syncSelection();

  // FAQ accordion
  $$('.faq-item button').forEach(btn=>{
    btn.addEventListener('click',()=>{
      const item = btn.closest('.faq-item');
      item.classList.toggle('active');
    });
  });

  // Form to WhatsApp + thanks page
  const form = $('#leadForm');
  if(form){
    form.addEventListener('submit', e=>{
      e.preventDefault();
      if(!form.reportValidity()) return;
      const fd = new FormData(form);
      const data = Object.fromEntries(fd.entries());
      const products = data.products || Array.from(selected).join(', ') || 'Quiero lista actual';
      const msg = `Hola Tiendas Ashir, quiero cotizar productos para revender.%0A%0A`+
        `Nombre: ${encodeURIComponent(data.name || '')}%0A`+
        `Negocio: ${encodeURIComponent(data.company || '')}%0A`+
        `WhatsApp: ${encodeURIComponent(data.phone || '')}%0A`+
        `Tipo de comprador: ${encodeURIComponent(data.buyerType || '')}%0A`+
        `Categoría: ${encodeURIComponent(data.categoryInterest || '')}%0A`+
        `Productos: ${encodeURIComponent(products)}%0A`+
        `Mensaje: ${encodeURIComponent(data.message || '')}`;
      const url = `https://wa.me/${WA_NUMBER}?text=${msg}`;
      sessionStorage.setItem('ashirLead', JSON.stringify({name:data.name || '', products, category:data.categoryInterest || ''}));
      window.open(url, '_blank');
      setTimeout(()=>{ window.location.href = 'gracias.html'; }, 450);
    });
  }

  // Thanks summary
  if(page === 'thanks'){
    const box = $('#thanksSummary');
    try{
      const lead = JSON.parse(sessionStorage.getItem('ashirLead') || '{}');
      const products = sessionStorage.getItem('ashirProducts') || '';
      if(box){
        const name = lead.name ? `Gracias, ${lead.name}.` : 'Gracias.';
        const list = lead.products || products.replaceAll('|', ', ') || 'Solicitud de catálogo actual.';
        box.textContent = `${name} Selección: ${list}`;
      }
    }catch(err){}
  }
})();
