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

/* ---- Colibríes y mariposas a lo largo del recorrido ----
   Cada uno: [tipo, x, y, x en celular, y en celular, ancho]. Las posiciones son % de la sección.
   Van detrás del contenido: nunca tapan textos ni botones. */
const AVE = '<span class="vuelo"><img src="img/arte/colibri-alas.svg" alt=""><img src="img/arte/colibri-cuerpo.svg" alt=""></span>';
const MARIPOSA = '<span class="vuelo"><i class="ala"></i><i class="ala"></i><i class="cuerpo"></i><i class="polvo" style="--i:0"></i><i class="polvo" style="--i:1"></i><i class="polvo" style="--i:2"></i></span>';
const habitantes = {
  '.portada': [['m', 70, 62, 84, 13, 42], ['m', 27, 58, 6, 66, 36], ['m', 84, 30, 64, 84, 30]],
  '.que': [['m', 11, 22, 4, -5, 50], ['m', 86, 48, 88, 101, 38], ['m', 7, 74, 40, 102, 32]],
  '.temas': [['m', 90, 74, 78, 72, 46], ['m', 14, 80, 14, 80, 34]],
  '.fija': [['m', 8, 30, 1, 22, 46], ['m', 91, 22, 88, 30, 36], ['m', 88, 80, 84, 95, 50], ['m', 13, 78, 3, 84, 32]],
  '.speakers': [['m', 12, 34, 8, 9, 48], ['m', 85, 30, 86, 53, 36], ['m', 73, 88, 82, 90, 34]],
  '.sede': [['c', 84, 18, 72, 3, 122], ['m', 9, 62, 10, 13, 52], ['m', 90, 84, 84, 99, 36]],
  '.compra': [['m', 8, 28, 5, 5, 40], ['m', 89, 46, 82, 3, 52], ['m', 11, 84, 12, 95, 34]],
  '.patrocinadores': [['m', 11, 24, 6, 2, 48], ['m', 87, 36, 88, 23.5, 40], ['m', 14, 76, 6, 60, 36], ['m', 84, 82, 84, 93, 50]],
  '.after': [['c', 7, 46, 6, 5, 130], ['m', 87, 34, 80, 7, 50], ['m', 90, 80, 80, 104, 36]],
  '.boletin': [['c', 78, 8, 68, -16, 104], ['m', 17, 20, 8, -6, 52], ['m', 27, 70, 12, 97, 34], ['m', 88, 74, 84, 95, 40]],
};
for (const donde in habitantes) {
  const grupo = document.createElement('div');
  grupo.className = 'bichos';
  grupo.setAttribute('aria-hidden', 'true');
  grupo.innerHTML = habitantes[donde].map(([tipo, x, y, mx, my, t], i) =>
    `<div class="vivo ${tipo === 'c' ? 'colibri' : 'mariposa'}" style="--a:${x}%;--b:${y}%;--ma:${mx}%;--mb:${my}%;--t:${t}px;--d:-${(i * 1.3).toFixed(1)}s"${donde === '.fija' ? '' : ` data-p="${i % 2 ? .05 : -.06}"`}>${tipo === 'c' ? AVE : MARIPOSA}</div>`).join('');
  $(donde).prepend(grupo);
}

/* Las mariposas se asustan y se alejan; el colibrí se acerca a curiosear y mira al mouse. */
const vivos = $$('.vivo').map((el, i) => ({
  el, i, ave: el.classList.contains('colibri'), vuelo: $('.vuelo', el),
  alas: el.classList.contains('colibri') ? [$('img', el)] : $$('.ala', el),
  x: 0, y: 0, vx: 0, vy: 0, fase: i * 1.7, susto: 0, lado: 1, mira: 1, cerca: false,
}));
const raton = { x: 0, y: 0, hay: false };
addEventListener('pointermove', e => { raton.hay = e.pointerType === 'mouse'; raton.x = e.clientX; raton.y = e.clientY; }, { passive: true });
raiz.addEventListener('pointerleave', () => { raton.hay = false; });
let volando = 0, antes = 0;
const visor = new IntersectionObserver(es => {
  for (const e of es) vivos.find(v => v.el === e.target).cerca = e.isIntersecting;
  volar();
}, { rootMargin: '120px' });
vivos.forEach(v => visor.observe(v.el));
function volar() {
  if (volando || calma() || !vivos.some(v => v.cerca)) return;
  antes = performance.now();
  volando = requestAnimationFrame(aletear);
}
function aletear(ahora) {
  volando = 0;
  if (calma()) return;
  const dt = Math.min(.05, Math.max(0, (ahora - antes) / 1000)), s = ahora / 1000;
  antes = ahora;
  const activos = vivos.filter(v => v.cerca);
  if (!activos.length) return;
  for (const v of activos) v.r = v.el.getBoundingClientRect(); // primero leer, después escribir
  for (const v of activos) {
    const k = v.i * 2.4, amplio = v.ave ? 12 : 30;
    // Paseo propio, distinto para cada uno
    let mx = (Math.sin(s * .55 + k) + .5 * Math.sin(s * 1.37 + k * 2)) * amplio;
    let my = (Math.cos(s * .7 + k) + .5 * Math.sin(s * 1.9 + k)) * amplio * .7;
    const cx = v.r.left + v.r.width / 2, cy = v.r.top + v.r.height / 2;
    let quiereSusto = 0;
    v.mira = 1;
    if (raton.hay) {
      const dx = raton.x - cx - v.x, dy = raton.y - cy - v.y, d = Math.hypot(dx, dy) || 1;
      if (v.ave) {
        const hx = raton.x - cx, hy = raton.y - cy, h = Math.hypot(hx, hy) || 1;
        if (h < 420) {
          const paso = Math.min(150, Math.max(0, h - 110)) * (1 - h / 420) * 1.9;
          mx += hx / h * paso; my += hy / h * paso;
          v.mira = dx < -12 ? -1 : dx > 12 ? 1 : v.lado;
        }
        if (d < 95) { const f = (1 - d / 95) * 2600; v.vx -= dx / d * f * dt; v.vy -= dy / d * f * dt; quiereSusto = 1; }
      } else if (d < 190) {
        const f = (1 - d / 190) * 2100;
        v.vx -= dx / d * f * dt; v.vy -= (dy / d * f + 260) * dt;
        quiereSusto = 1;
      }
    }
    v.susto += (quiereSusto - v.susto) * Math.min(1, dt * (quiereSusto ? 12 : 1.3));
    const tira = v.ave ? 16 : 7, freno = v.ave ? 5.5 : 3.4;
    v.vx += ((mx - v.x) * tira - v.vx * freno) * dt;
    v.vy += ((my - v.y) * tira - v.vy * freno) * dt;
    v.x += v.vx * dt; v.y += v.vy * dt;
    v.lado += (v.mira - v.lado) * Math.min(1, dt * 9);
    v.fase += dt * (v.ave ? 44 : 6.5 + v.susto * 17 + (v.i % 3));
    if (v.ave) {
      v.vuelo.style.transform = `translate(${v.x.toFixed(1)}px,${v.y.toFixed(1)}px) scaleX(${v.lado.toFixed(3)}) rotate(${Math.max(-16, Math.min(16, v.vy * .05)).toFixed(1)}deg)`;
      v.alas[0].style.transform = `rotate(${(Math.sin(v.fase) * 13).toFixed(1)}deg) scaleY(${(.8 + .2 * Math.cos(v.fase)).toFixed(2)})`;
    } else {
      const giro = (v.i % 2 ? 16 : -16) + Math.max(-38, Math.min(38, v.vx * .22));
      const abre = (.46 + .54 * Math.abs(Math.cos(v.fase / 2))).toFixed(2);
      v.vuelo.style.transform = `translate(${v.x.toFixed(1)}px,${v.y.toFixed(1)}px) rotate(${giro.toFixed(1)}deg) scale(${(1 + v.susto * .12).toFixed(2)})`;
      v.alas[0].style.transform = `scaleX(${abre})`;
      v.alas[1].style.transform = `scaleX(-${abre})`;
    }
  }
  volando = requestAnimationFrame(aletear);
}

/* ---- Parallax ---- */
const capas = $$('[data-p]').map(el => ({ el, p: +el.dataset.p, portada: !!el.closest('.uno') }));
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
const pista = $('.pista'); // aviso de scroll: se va al llegar a la última persona
let activa = 0;
const fija = () => getComputedStyle($('.fija')).position === 'sticky';
const recorrido = () => seccion.offsetHeight - $('.fija').offsetHeight;
function turnar() {
  if (!fija()) return;
  const avance = (scrollY - seccion.offsetTop) / recorrido();
  const n = Math.max(0, Math.min(personas.length - 1, Math.floor(avance * personas.length)));
  if (n === activa) return;
  activa = n;
  pista.classList.toggle('fin', n === personas.length - 1);
  personas.forEach((p, i) => { p.classList.toggle('activa', i === n); p.classList.toggle('pasada', i < n); });
  minis.forEach((b, i) => i === n ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
}
const irA = i => scrollTo({ top: seccion.offsetTop + recorrido() * (i + .5) / personas.length });
minis.forEach((b, i) => b.addEventListener('click', () => irA(i)));
pista.addEventListener('click', () => irA(Math.min(activa + 1, personas.length - 1)));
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

/* ---- Título: la palabra final cambia deslizándose y desvaneciéndose ---- */
const rota = $('.rota'), palabras = $$('b', rota);
let palabra = 0;
const ajustar = () => {
  const e = getComputedStyle(rota);
  rota.style.width = `${Math.ceil(palabras[palabra].offsetWidth + parseFloat(e.paddingLeft) * 2)}px`;
};
setInterval(() => {
  // Quieta si se pausaron las animaciones o si no se está viendo
  const r = rota.getBoundingClientRect();
  if (calma() || document.hidden || r.bottom < 0 || r.top > innerHeight) return;
  palabras.forEach(p => p.classList.remove('va'));
  palabras[palabra].classList.replace('ve', 'va');
  palabra = (palabra + 1) % palabras.length;
  palabras[palabra].classList.add('ve');
  ajustar();
}, 3000);
document.fonts.ready.then(ajustar);
addEventListener('resize', ajustar);

/* ---- Desplegables del menú ---- */
const desples = $$('.desple > button');
const cerrarDesples = salvo => desples.forEach(b => b !== salvo && b.setAttribute('aria-expanded', 'false'));
desples.forEach(b => b.addEventListener('click', () => {
  cerrarDesples(b);
  b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') !== 'true');
}));
addEventListener('click', e => { if (!e.target.closest('.desple > button')) cerrarDesples(); });
addEventListener('keydown', e => {
  const b = e.key === 'Escape' && desples.find(x => x.getAttribute('aria-expanded') === 'true');
  if (b) { cerrarDesples(); b.focus(); }
});
$$('.desple').forEach(d => d.addEventListener('focusout', e => { if (!d.contains(e.relatedTarget) && e.relatedTarget) cerrarDesples(); }));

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

/* ---- Idioma: cuando exista la versión en inglés, cambiar esto por ir a su dirección ---- */
const idiomas = $$('.idioma');
let volver;
idiomas.forEach(b => b.addEventListener('click', () => {
  const poner = v => idiomas.forEach(x => x.setAttribute('aria-checked', v));
  clearTimeout(volver);
  poner(true);
  // El aviso va detrás del menú del celular: se cierra para que se lea.
  setTimeout(() => { if (menu.open) menu.close(); avisar('La versión en inglés llega pronto.'); }, calma() ? 0 : 380);
  volver = setTimeout(() => poner(false), 1700);
}));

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
  rotular(); pintar(); volar();
});
rotular();
