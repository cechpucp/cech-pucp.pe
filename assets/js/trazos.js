/* Los caracteres se escriben trazo por trazo, en el orden correcto: solos al llegar a ellos y cada vez que se tocan. */
const quieto = matchMedia("(prefers-reduced-motion:reduce)").matches;
function escribir(caja) {
  let espera = 0;
  caja.querySelectorAll(".trazo").forEach(t => {
    const largo = t.getTotalLength() + 200;
    const dura = 180 + largo * 0.45;
    t.getAnimations().forEach(a => a.cancel());
    t.style.strokeDasharray = largo;
    t.animate(
      [{ strokeDashoffset: largo, visibility: "visible" }, { strokeDashoffset: 0, visibility: "visible" }],
      { duration: dura, delay: espera, easing: "ease-in-out", fill: "none" });
    // Antes de su turno, el trazo no se ve.
    t.animate([{ visibility: "hidden" }, { visibility: "hidden" }], { duration: espera });
    espera += dura + 90;
  });
}
// Arma un carácter con el dibujo que está en assets/palabras/ y lo pone en la caja.
const PALABRAS_EN = new URL("../palabras/", document.currentScript.src).href;
// Con "fino" se dibuja solo la línea del medio de cada trazo, como escrito con lapicero.
async function armar(caja, archivo, caracter, guia, fino) {
  const r = await fetch(PALABRAS_EN + archivo + ".json");
  if (!r.ok) throw new Error(r.status);
  const d = await r.json();
  const nodo = (t, a) => {
    const e = document.createElementNS("http://www.w3.org/2000/svg", t);
    for (const k in a) e.setAttribute(k, a[k]);
    return e;
  };
  const svg = nodo("svg", { viewBox: "0 0 1024 1024", role: "img", "aria-label": caracter });
  if (guia) svg.append(nodo("path", { class: "guia", d: "M0 0L1024 1024M1024 0L0 1024M512 0V1024M0 512H1024" }));
  const g = nodo("g", { transform: "translate(0 900) scale(1 -1)" });
  d.trazos.forEach((t, i) => {
    const c = nodo("clipPath", { id: archivo + "-" + i });
    c.append(nodo("path", { d: t }));
    if (fino) g.append(nodo("path", { class: "trazo", d: d.lineas[i] }));
    else g.append(c, nodo("path", { class: "trazo", "clip-path": "url(#" + archivo + "-" + i + ")", d: d.lineas[i] }));
  });
  svg.append(g);
  caja.append(svg);
}
// Hace algo una sola vez, cuando el elemento ya se ve bien en la pantalla.
function alVer(e, hacer, cuanto) {
  if (quieto) return;
  new IntersectionObserver((l, o) => {
    if (l.some(x => x.isIntersecting)) { o.disconnect(); hacer(e); }
  }, { threshold: cuanto || 0.6 }).observe(e);
}
document.querySelectorAll(".cuadricula").forEach(b => {
  b.addEventListener("click", () => escribir(b));
  alVer(b, escribir);
});
// En el celular no hay cursor: cada portada se abre cuando queda al centro.
if (matchMedia("(hover:none)").matches) {
  const libros = new IntersectionObserver(l => l.forEach(x => x.target.classList.toggle("abierto", x.isIntersecting)),
    { rootMargin: "-20% -32% -20% -32%", threshold: 0.35 });
  document.querySelectorAll(".libro").forEach(x => libros.observe(x));
}

// Banner de cada sección: el carácter se escribe al abrirla y la imagen se mueve despacio al bajar.
const banners = [...document.querySelectorAll(".banner")];
banners.forEach(b => {
  const cajas = [...b.querySelectorAll(".banner-caracter")];
  const todos = () => cajas.forEach((c, i) => {
    clearTimeout(c.turno);
    c.classList.add("espera");
    c.turno = setTimeout(() => { c.classList.remove("espera"); escribir(c); }, i * 1000);
  });
  Promise.all(cajas.map(c => armar(c, c.dataset.archivo, c.dataset.caracter))).then(() => {
    if (b.classList.contains("active") && !quieto) todos();
  }).catch(() => {});
  let abierto = b.classList.contains("active");
  new MutationObserver(() => {
    const ahora = b.classList.contains("active");
    if (ahora && !abierto && !quieto) todos();
    abierto = ahora;
  }).observe(b, { attributes: true, attributeFilter: ["class"] });
});
if (banners.length && !quieto) {
  let pedido = 0;
  addEventListener("scroll", () => {
    pedido = pedido || requestAnimationFrame(() => {
      pedido = 0;
      const b = document.querySelector(".banner.active");
      if (b && scrollY < innerHeight * 1.2) b.style.setProperty("--baja", Math.round(scrollY * 0.22) + "px");
    });
  }, { passive: true });
}

// Participa, personas de fuera: el idioma y lo que cada quien quiere proponer.
const externos = document.querySelector("#colabora");
if (externos) {
  const boton = externos.querySelector("#proponer"), aportes = [...externos.querySelectorAll(".aporte")];
  const textos = [...externos.querySelectorAll("[data-en]")];
  textos.forEach(e => { e.dataset.es = e.textContent; });
  let idioma = "es", elegido = null;
  const poner = () => {
    externos.lang = idioma;
    textos.forEach(e => { e.textContent = e.dataset[idioma]; });
    if (elegido) boton.textContent = idioma === "en" ? elegido.dataset.botonEn : elegido.dataset.boton;
    // El formulario se abre con la opción ya marcada. Sin formulario, el botón escribe un correo.
    const f = externos.dataset.formulario;
    if (f) boton.href = f + (elegido && externos.dataset[elegido.dataset.aporte] ? externos.dataset[elegido.dataset.aporte] : "");
  };
  externos.querySelectorAll("[data-idioma]").forEach(b => b.addEventListener("click", () => {
    idioma = b.dataset.idioma;
    externos.querySelectorAll("[data-idioma]").forEach(x => x.setAttribute("aria-pressed", x === b));
    poner();
  }));
  aportes.forEach((b, i) => {
    const c = b.querySelector(".aporte-caracter");
    armar(c, c.dataset.archivo, c.dataset.caracter).then(() => alVer(c, () => setTimeout(escribir, i * 350, c))).catch(() => {});
    b.addEventListener("click", () => {
      elegido = b;
      aportes.forEach(x => x.setAttribute("aria-pressed", x === b));
      if (!quieto) escribir(c);
      poner();
    });
  });
  poner();
}
