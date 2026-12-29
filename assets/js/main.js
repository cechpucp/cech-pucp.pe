// Menú en celular
const btn = document.querySelector('.menu-btn');
const links = document.querySelector('.navlinks');
if (btn && links) {
  const abrir = si => {
    links.classList.toggle('open', si);
    btn.setAttribute('aria-expanded', links.classList.contains('open'));
  };
  btn.addEventListener('click', () => abrir());
  links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => abrir(false)));
}

// Pestañas de Nosotros. También se abren con el enlace: nosotros/#derecho
const pestanas = [...document.querySelectorAll('.tab-btn')];
function verPestana(nombre) {
  if (!pestanas.some(b => b.dataset.tab === nombre)) return;
  pestanas.forEach(b => {
    b.classList.toggle('active', b.dataset.tab === nombre);
    b.setAttribute('aria-pressed', b.dataset.tab === nombre);
  });
  document.querySelectorAll('.tab-panel, .cima > [data-panel]').forEach(p => {
    const si = p.dataset.panel === nombre;
    if (p.classList.contains('active') !== si) p.classList.toggle('active', si);
  });
}
pestanas.forEach(b => b.addEventListener('click', () => verPestana(b.dataset.tab)));
if (pestanas.length) {
  verPestana(location.hash.slice(1) || 'cech');
  addEventListener('hashchange', () => verPestana(location.hash.slice(1)));
}

// Filtro de Equipo
const filtros = [...document.querySelectorAll('.filter-btn')];
filtros.forEach(b => b.addEventListener('click', () => {
  filtros.forEach(x => {
    x.classList.toggle('active', x === b);
    x.setAttribute('aria-pressed', x === b);
  });
  const f = b.dataset.filter;
  document.querySelectorAll('.persona').forEach(t => {
    t.hidden = f !== 'todos' && !t.dataset.seccion.split(' y ').includes(f);
  });
  // Un grupo sin nadie de esa sección no se muestra.
  document.querySelectorAll('.equipo-grupo').forEach(g => { g.hidden = !g.querySelector('.persona:not([hidden])'); });
  const hay = document.querySelector('.persona:not([hidden])') || !document.querySelector('.persona');
  document.querySelector('#equipo-vacio').hidden = !!hay;
}));
