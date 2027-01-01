/* PyCon Colombia 2027 · movimiento e interacción */
const raiz = document.documentElement;
const $ = (s, e = document) => e.querySelector(s);
const $$ = (s, e = document) => [...e.querySelectorAll(s)];
const calma = () => raiz.classList.contains('calma');
const espera = ms => new Promise(r => setTimeout(r, ms));

/* ---- Entrada: ilustración → sale la luna → aparece la interfaz ---- */
if (raiz.classList.contains('entrada')) {
  const gestos = ['wheel', 'touchstart', 'keydown', 'pointerdown', 'scroll'];
  let lista = false;
  const mostrar = () => {
    if (lista) return;
    lista = true;
    gestos.forEach(g => removeEventListener(g, mostrar));
    raiz.classList.add('sale', 'lista');
    setTimeout(() => raiz.classList.remove('entrada', 'sale', 'lista'), 2400);
  };
  // Cualquier gesto salta la espera: nunca bloquea a quien ya quiere navegar.
  gestos.forEach(g => addEventListener(g, mostrar, { passive: true }));
  // Solo espera lo que se ve al abrir; el resto sigue cargando detrás.
  const visibles = $$('.uno .capa').filter(c => c.getBoundingClientRect().top < innerHeight)
    .map(c => $('img', c).decode().catch(() => {}));
  Promise.race([Promise.all([...visibles, document.fonts.ready]), espera(3000)]).then(async () => {
    raiz.classList.add('sale');
    // La interfaz aparece cuando la luna casi llega, aunque el equipo vaya lento.
    const luna = $('.luna img').getAnimations().find(a => a.transitionProperty === 'transform');
    const tope = performance.now() + 3000;
    const mirar = () => (!luna || luna.currentTime > 1800 || performance.now() > tope) ? mostrar() : requestAnimationFrame(mirar);
    requestAnimationFrame(mirar);
  });
}

/* ---- Parallax ---- */
const capas = $$('.capa[data-p]').map(el => ({ el, p: +el.dataset.p, portada: !!el.closest('.uno') }));
function medir() {
  for (const c of capas) {
    const t = c.el.style.translate;
    c.el.style.translate = 'none';
    const r = c.el.getBoundingClientRect();
    c.el.style.translate = t;
    c.y = r.top + scrollY; c.h = r.height;
  }
  pintar();
}
function pintar() {
  if (calma()) return;
  const y = scrollY, alto = innerHeight;
  for (const c of capas) {
    if (c.y > y + alto + 300 || c.y + c.h < y - 400) continue;
    // En la portada parte de cero; más abajo, del momento en que la capa pasa por el centro.
    const d = c.portada ? y * c.p : Math.max(-60, Math.min(60, (y + alto / 2 - c.y - c.h / 2) * c.p));
    c.el.style.translate = `0 ${d.toFixed(1)}px`;
  }
}

/* ---- Keynotes: la sección se queda fija y el scroll cambia a la persona ---- */
const seccion = $('.keynotes'), personas = $$('.persona'), minis = $$('.minis button');
let activa = 0;
const fija = () => getComputedStyle($('.fija')).position === 'sticky';
const recorrido = () => seccion.offsetHeight - $('.fija').offsetHeight;
function turnar() {
  if (!fija()) return;
  const avance = (scrollY - seccion.offsetTop) / recorrido();
  const n = Math.max(0, Math.min(personas.length - 1, Math.floor(avance * personas.length)));
  if (n === activa) return;
  activa = n;
  personas.forEach((p, i) => { p.classList.toggle('activa', i === n); p.classList.toggle('pasada', i < n); });
  minis.forEach((b, i) => i === n ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
}
const irA = i => scrollTo({ top: seccion.offsetTop + recorrido() * (i + .5) / personas.length });
minis.forEach((b, i) => b.addEventListener('click', () => irA(i)));
personas.forEach((p, i) => p.addEventListener('focusin', () => { if (fija() && i !== activa) irA(i); }));

/* ---- Menú: toma fondo apenas se baja ---- */
const nav = $('.nav');
const fondoMenu = () => nav.classList.toggle('bajada', scrollY > 24);
fondoMenu();

let pedido = false;
addEventListener('scroll', () => {
  if (pedido) return;
  pedido = true;
  requestAnimationFrame(() => { pedido = false; pintar(); turnar(); fondoMenu(); });
}, { passive: true });
new ResizeObserver(medir).observe(document.body);

/* ---- Carruseles: copias para que la vuelta no tenga corte ---- */
$$('.cinta').forEach(c => {
  const ul = $('ul', c);
  for (let i = 0; i < 2; i++) { const k = ul.cloneNode(true); k.setAttribute('aria-hidden', 'true'); c.append(k); }
  c.classList.add('gira'); // todas las copias arrancan a la vez
});

/* ---- Cuenta regresiva ---- */
const cuenta = $('.cuenta'), fin = new Date(cuenta.dataset.fecha);
function contar() {
  const s = Math.floor((fin - Date.now()) / 1000);
  if (s <= 0) { cuenta.innerHTML = '<p>¡Ya empezó!</p>'; clearInterval(reloj); return; }
  const v = { d: s / 86400, h: s / 3600 % 24, m: s / 60 % 60, s: s % 60 };
  for (const k in v) $(`[data-u=${k}]`, cuenta).textContent = String(Math.floor(v[k])).padStart(2, '0');
}
const reloj = setInterval(contar, 1000);
contar();

/* ---- Avisos de lo que aún no existe ---- */
const aviso = $('.aviso');
let apagar;
function avisar(t) {
  aviso.textContent = t;
  aviso.classList.add('ver');
  clearTimeout(apagar);
  apagar = setTimeout(() => aviso.classList.remove('ver'), 4000);
}
$$('[data-pronto]').forEach(b => b.addEventListener('click', () => avisar(b.dataset.pronto)));

/* ---- After movie: el reproductor carga solo al pulsar ---- */
const video = $('.video');
$('button', video).addEventListener('click', () => {
  const id = video.dataset.video;
  if (!id) return avisar('El after movie 2026 llega pronto.');
  video.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1" title="After movie 2026" allow="autoplay; fullscreen" allowfullscreen></iframe>`;
  $('iframe', video).focus();
});

/* ---- Boletín ---- */
const forma = $('.boletin form'), correo = $('#correo'), estado = $('#estado');
forma.addEventListener('submit', e => {
  if (!correo.checkValidity()) {
    e.preventDefault();
    correo.setAttribute('aria-invalid', 'true');
    estado.textContent = 'Escribe un correo válido, por ejemplo nombre@correo.com.';
    correo.focus();
    return;
  }
  correo.removeAttribute('aria-invalid');
  if (!forma.getAttribute('action')) {
    e.preventDefault();
    estado.textContent = 'El boletín todavía no está conectado. Tu correo no se guardó.';
  }
});

/* ---- Menú del celular ---- */
const menu = $('.menu');
$('.abrir').addEventListener('click', () => menu.showModal());
$('.cerrar').addEventListener('click', () => menu.close());
$$('a', menu).forEach(a => a.addEventListener('click', () => menu.close()));

/* ---- Pausar animaciones ---- */
const calmar = $('.calmar');
const rotular = () => calmar.setAttribute('aria-pressed', calma());
calmar.addEventListener('click', () => {
  raiz.classList.toggle('calma');
  try { localStorage.setItem('pycon-calma', calma() ? '1' : '0'); } catch {}
  rotular(); pintar();
});
rotular();
