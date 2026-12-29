/* Muestra en la página lo que está en el cuadro del Drive "CECH - Cuadro de la página web".
   Para publicar NO se toca este archivo: se llena una fila del cuadro y se marca "Sí". */
(function () {
  "use strict";
  const CUADRO = "1glTQPvi71tOZq18GilNyGlEnNvMqosqK45T9jxzVaUo";
  const RAIZ = new URL("../../", document.currentScript.src).href;
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto",
    "setiembre", "octubre", "noviembre", "diciembre"];
  // Dónde empiezan los títulos de cada hoja (arriba están las instrucciones).
  const rangos = { Publicaciones: "A5:J", Eventos: "A5:H", Convocatorias: "A5:G", Equipo: "A5:I", Preguntas: "A5:C", Datos: "A1:B" };
  const memoria = {};

  // --- Lectura ---
  function leerCSV(t) {
    const filas = []; let fila = [], campo = "", dentro = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (dentro) {
        if (c === '"') { if (t[i + 1] === '"') { campo += '"'; i++; } else dentro = false; }
        else campo += c;
      } else if (c === '"') dentro = true;
      else if (c === ",") { fila.push(campo); campo = ""; }
      else if (c === "\n") { fila.push(campo); filas.push(fila); fila = []; campo = ""; }
      else if (c !== "\r") campo += c;
    }
    if (campo || fila.length) { fila.push(campo); filas.push(fila); }
    return filas;
  }
  const simple = s => (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  function fecha(s) {
    let m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s || "");
    if (m) return new Date(+m[3], m[2] - 1, +m[1]);
    m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s || "");
    return m ? new Date(+m[1], m[2] - 1, +m[3]) : null;
  }
  const MES = MESES.map(m => m.slice(0, 3));
  const escrita = d => d ? d.getDate() + " de " + MESES[d.getMonth()] + " de " + d.getFullYear() : "";

  function hoja(nombre) {
    if (!memoria[nombre]) {
      memoria[nombre] = fetch("https://docs.google.com/spreadsheets/d/" + CUADRO +
        "/gviz/tq?tqx=out:csv&headers=1&range=" + rangos[nombre] +
        "&sheet=" + encodeURIComponent(nombre))
        .then(r => { if (!r.ok) throw new Error(r.status); return r.text(); })
        .then(t => {
          const [titulos, ...filas] = leerCSV(t);
          // "¿Publicar?" -> publicar, "Texto completo" -> texto
          const claves = titulos.map(k => simple(k).replace(/[^a-z ]/g, "").split(" ")[0]);
          if (nombre === "Datos") return Object.fromEntries(filas.map(f => [f[0], (f[1] || "").trim()]));
          return filas.map(f => {
            const o = { hoja: nombre };
            claves.forEach((k, i) => { if (k) o[k] = (f[i] || "").trim(); });
            o.dia = fecha(o.fecha);
            o.id = simple(o.titulo).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
            return o;
          }).filter(o => simple(o.publicar) === "si");
        });
    }
    return memoria[nombre];
  }
  const recientes = l => l.slice().sort((a, b) => (b.dia || 0) - (a.dia || 0));

  // --- Armado (todo entra como texto, nunca como código) ---
  function el(tag, clase, hijos) {
    const e = document.createElement(tag);
    if (clase) e.className = clase;
    [].concat(hijos === undefined ? [] : hijos).forEach(h => h && e.append(h));
    return e;
  }
  function direccion(s) {
    if (!s || /^\s*(javascript|data|http):/i.test(s)) return "";
    // La página tuvo otra dirección: los enlaces viejos del cuadro se abren en la actual.
    s = s.replace(/^\s*https:\/\/cechpucp\.github\.io\/(cechpucp|cech-pucp\.pe)\//, RAIZ);
    try {
      const u = new URL(s, RAIZ);
      return u.protocol === "https:" || u.href.startsWith(RAIZ) ? u.href : "";
    } catch (e) { return ""; }
  }
  function direccionImagen(s) {
    const m = /drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]+)/.exec(s || "");
    return m ? "https://drive.google.com/thumbnail?id=" + m[1] + "&sz=w1200" : direccion(s);
  }
  function imagen(s, clase) {
    const i = el("img", clase || "");
    i.alt = ""; i.loading = "lazy";
    i.src = direccionImagen(s) || RAIZ + "assets/images/web/paisaje.jpg";
    i.onerror = () => { i.onerror = null; i.src = RAIZ + "assets/images/web/paisaje.jpg"; };
    return i;
  }
  function enlace(href, clase, hijos) {
    const a = el("a", clase, hijos); a.href = href;
    if (!href.startsWith(RAIZ)) { a.target = "_blank"; a.rel = "noopener"; }
    return a;
  }
  // Si hay texto se abre en la página; si no, va directo al enlace.
  const destino = o => (!o.texto && direccion(o.enlace)) ||
    RAIZ + "texto/?t=" + encodeURIComponent(o.id);
  const etiqueta = o => o.tipo || "Evento";
  const clase = o => etiqueta(o) + (o.seccion ? ", " + o.seccion : "");

  // Una fila: fecha grande, título y, si tiene, su imagen.
  function fila(o) {
    return el("article", "fila" + (o.imagen ? "" : " sin-foto"), [
      o.dia ? el("div", "fecha", [el("b", "", String(o.dia.getDate())), MES[o.dia.getMonth()] + " " + o.dia.getFullYear()]) : el("div"),
      el("div", "", [
        el("p", "clase", clase(o)),
        el("h3", "", enlace(destino(o), "", o.titulo)),
        o.resumen && el("p", "resumen", o.resumen),
        o.autor && el("p", "clase", o.autor)
      ]),
      o.imagen && imagen(o.imagen)
    ]);
  }
  // Si varias filas seguidas tienen el mismo día, la fecha sale solo en la primera.
  function filas(l) {
    return l.map((o, i) => {
      const f = fila(o), antes = l[i - 1];
      if (antes && o.dia && antes.dia && +o.dia === +antes.dia) f.classList.add("mismo-dia");
      return f;
    });
  }
  const vacio = t => el("p", "vacio", t);
  // Llena la caja y muestra su sección; si no hay nada que mostrar, la sección no aparece.
  function llenar(caja, tarjetas) {
    caja.replaceChildren(...tarjetas);
    const s = caja.closest("[data-vacia]");
    if (s) s.hidden = !tarjetas.length;
  }
  // El día se calcula con la hora de Lima (UTC-5), sin importar desde dónde se abra la página.
  function estado(o) {
    const lima = new Date(Date.now() - 5 * 3600e3);
    const hoy = new Date(lima.getUTCFullYear(), lima.getUTCMonth(), lima.getUTCDate());
    if (o.cierra && hoy > o.cierra) return "Cerrada";
    return o.abre && hoy < o.abre ? "Próxima" : "Abierta";
  }
  async function convocatorias() {
    return (await hoja("Convocatorias"))
      .map(o => Object.assign({}, o, { abre: fecha(o.abre), cierra: fecha(o.cierra) }))
      .map(o => Object.assign(o, { estado: estado(o) }))
      .sort((a, b) => (b.abre || 0) - (a.abre || 0));
  }
  // "11 a 24" en grande y el mes debajo. Si cruza de mes: "28 ene a 10 feb".
  function plazo(o) {
    if (!o.abre || !o.cierra) return null;
    const junto = o.abre.getMonth() === o.cierra.getMonth();
    const dia = d => el("span", "", [String(d.getDate()), el("small", "", (junto ? MESES : MES)[d.getMonth()])]);
    const caja = el("div", "plazo", [dia(o.abre), el("i", "", "al"), dia(o.cierra)]);
    caja.setAttribute("role", "img");
    caja.setAttribute("aria-label", "Del " + escrita(o.abre) + " al " + escrita(o.cierra));
    return caja;
  }
  // Una rayita por cada día de la convocatoria: las que ya pasaron se apagan una por una.
  function cuenta(o) {
    const lima = new Date(Date.now() - 5 * 3600e3);
    const hoy = Date.UTC(lima.getUTCFullYear(), lima.getUTCMonth(), lima.getUTCDate());
    const n = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
    const total = Math.round((n(o.cierra) - n(o.abre)) / 864e5) + 1, faltan = Math.round((n(o.cierra) - hoy) / 864e5);
    const dias = el("span", "dias");
    dias.setAttribute("aria-hidden", "true");
    for (let i = 0; i < Math.min(total, 62); i++) {
      const r = el("i", i < total - faltan - 1 ? "paso" : "");
      r.style.setProperty("--n", i);
      dias.append(r);
    }
    const texto = faltan < 1 ? [el("b", "", "Hoy"), " es el último día para postular"] :
      [faltan === 1 ? "Queda " : "Quedan ", el("b", "", String(faltan)), faltan === 1 ? " día para postular" : " días para postular"];
    const caja = el("div", "cuenta", [el("p", "", texto), dias]);
    if ("IntersectionObserver" in window) new IntersectionObserver((l, ob) => {
      if (l.some(x => x.isIntersecting)) { ob.disconnect(); caja.classList.add("vista"); }
    }, { threshold: .8 }).observe(caja); else caja.classList.add("vista");
    return caja;
  }
  function convocatoria(o, titulo) {
    const url = direccion(o.enlace);
    const corta = d => d.getDate() + " de " + MESES[d.getMonth()];
    const dice = o.estado === "Abierta" ? "Abierta ahora" + (o.cierra ? ", hasta el " + corta(o.cierra) : "") :
      o.estado === "Próxima" ? "Se abre el " + corta(o.abre) : "Cerrada" + (o.cierra ? ", " + o.cierra.getFullYear() : "");
    return el("article", "llamado " + simple(o.estado), [
      plazo(o) || el("div"),
      el("div", "", [
        el("p", "estado", dice),
        el(titulo, "", o.titulo),
        o.estado === "Abierta" && o.abre && o.cierra && cuenta(o),
        ...parrafos(o.texto),
        o.estado === "Abierta" && url && enlace(url, "btn btn-lleno", "Postular")
      ])
    ]);
  }

  const corto = t => { const [c, ...resto] = t.split(/[:,] /); return c.length > 5 || !resto.length ? c : resto[0][0].toUpperCase() + resto[0].slice(1); };
  const porVenir = o => {
    const lima = new Date(Date.now() - 5 * 3600e3);
    return o.dia && o.dia >= new Date(lima.getUTCFullYear(), lima.getUTCMonth(), lima.getUTCDate());
  };
  // Junta cada boletín con sus artículos: los que tienen el enlace del mismo PDF.
  function porEdicion(l) {
    const pdf = o => direccion(o.enlace).split("#")[0];
    const ediciones = recientes(l).filter(o => simple(o.tipo) === "boletin").map(o => ({ o, trae: [] }));
    const sueltos = [];
    l.filter(o => simple(o.tipo) !== "boletin").forEach(o => {
      const e = pdf(o) && ediciones.find(x => pdf(x.o) === pdf(o));
      (e ? e.trae : sueltos).push(o);
    });
    return { ediciones, sueltos };
  }

  // Grupos de Equipo, en orden. El cargo del cuadro decide en cuál va cada persona.
  const GRUPOS = [["Asesoría", /^asesor/], ["Coordinación", /^co ?-?coordinador|^coordinador/], ["Antiguos", /antigu/],
    ["Nuevos", /nuev/], ["Colaboradores", /colaborador/], ["Miembros", /./]];
  const grupoDe = o => (GRUPOS.find(g => g[1].test(simple(o.cargo) || "miembro")) || GRUPOS[5])[0];
  const clave = t => simple(t).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const quien = o => clave(o.nombre);
  // Las palabras clave de cada persona; al tocar una se ve quién y qué textos la comparten.
  const temasDe = o => (o.temas || "").split(/\s*[,;\n]\s*/).filter(Boolean);
  const listaTemas = o => temasDe(o).length && el("ul", "temas-persona",
    temasDe(o).map(t => el("li", "", enlace(RAIZ + "equipo/?tema=" + clave(t), "", t))));
  // El correo sale solo si está escrito en el cuadro.
  const correoDe = o => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o.correo || "") && enlace("mailto:" + o.correo, "correo", o.correo);
  const cargo = o => [o.cargo, !/^todo/.test(simple(o.seccion)) && o.seccion && "Sección " + o.seccion].filter(Boolean).join(", ");
  const tienePerfil = o => o.presentacion || o.temas || o.correo;
  // La foto; mientras no haya, las iniciales.
  function retrato(o) {
    const caja = el("div", "retrato");
    const letras = () => el("span", "", o.nombre.split(/\s+/).filter(p => /^\p{Lu}/u.test(p)).slice(0, 2).map(p => p[0]).join(""));
    if (!direccionImagen(o.foto)) { caja.append(letras()); return caja; }
    const i = el("img");
    i.alt = "Foto de " + o.nombre; i.loading = "lazy"; i.src = direccionImagen(o.foto);
    i.onerror = () => caja.replaceChildren(letras());
    caja.append(i);
    return caja;
  }

  function persona(o) {
    const t = el("article", "persona", [
      retrato(o),
      el("h3", "", tienePerfil(o) ? enlace(RAIZ + "equipo/?p=" + quien(o), "", o.nombre) : o.nombre),
      el("p", "cargo", cargo(o)),
      o.perfil && el("p", "perfil", o.perfil),
      listaTemas(o)
    ]);
    t.dataset.seccion = simple(o.seccion);
    return t;
  }
  // Todo lo que comparte un tema: personas que lo eligieron y textos o eventos que lo mencionan.
  async function porTema(caja, id) {
    const gente = (await hoja("Equipo")).filter(o => temasDe(o).some(t => clave(t) === id));
    const nombre = gente.length && temasDe(gente[0]).find(t => clave(t) === id);
    const volver = el("div", "acciones", enlace(RAIZ + "nosotros/#equipo", "btn", "Ver a todo el equipo"));
    if (!nombre) { caja.replaceChildren(vacio("Todavía no hay nadie con este tema."), volver); return; }
    document.title = nombre + " | CECH";
    const palabras = id.split("-").filter(p => p.length > 3);
    const todo = [...await hoja("Publicaciones").catch(() => []), ...await hoja("Eventos").catch(() => [])];
    const textos = recientes(todo.filter(x => {
      const t = " " + clave([x.titulo, x.resumen, x.texto].join(" ")).replace(/-/g, " ");
      return palabras.length && palabras.every(p => t.includes(" " + p));
    }));
    caja.replaceChildren(
      el("h1", "", nombre),
      el("div", "personas tema", gente.map(persona)),
      ...(textos.length ? [el("h2", "tema-textos", "Textos y eventos sobre este tema"), ...filas(textos)] : []),
      volver);
  }

  const vistas = {
    async inicio(caja) {
      llenar(caja, filas(recientes([...await hoja("Publicaciones"), ...await hoja("Eventos")]).slice(0, 6)));
    },
    async textos(caja) {
      const { sueltos } = porEdicion(await hoja("Publicaciones"));
      llenar(caja, filas(recientes(sueltos.filter(o => simple(o.tipo) !== "noticia"))));
    },
    async noticias(caja) {
      // Es el mismo post de Instagram: su portada, su título, su descripción y quién lo hizo. Al tocarlo se abre el post.
      llenar(caja, recientes(await hoja("Publicaciones")).filter(o => simple(o.tipo) === "noticia").map(o =>
        el("article", "post", [
          imagen(o.imagen),
          el("h3", "", enlace(destino(o), "", o.titulo)),
          o.resumen && el("p", "resumen", o.resumen),
          el("p", "clase", [o.autor, escrita(o.dia)].filter(Boolean).join(", "))
        ])));
      document.querySelectorAll('.indice [href="#noticias"]').forEach(a => { a.hidden = !caja.children.length; });
    },
    // Cada edición con su portada y la lista de lo que trae.
    async boletines(caja) {
      const { ediciones } = porEdicion(await hoja("Publicaciones"));
      llenar(caja, ediciones.map(({ o, trae }) => {
        const portada = enlace(destino(o), "tapa", imagen(o.imagen));
        portada.setAttribute("aria-label", o.titulo);
        return el("article", "edicion", [
          portada,
          el("div", "", [
            el("h3", "", o.titulo),
            el("p", "clase", o.dia && MESES[o.dia.getMonth()] + " de " + o.dia.getFullYear()),
            o.resumen && el("p", "", o.resumen),
            trae.length && el("ul", "", trae.map(x => el("li", "", [
              enlace(destino(x), "", x.titulo),
              x.autor && el("span", "", x.autor)
            ]))),
            el("div", "acciones", enlace(destino(o), "btn", "Leer el boletín"))
          ])
        ]);
      }));
    },
    // Banner de Publicaciones: un lomo por cada texto del cuadro.
    async lomos(caja) {
      const { ediciones, sueltos } = porEdicion(await hoja("Publicaciones"));
      const l = [...ediciones.flatMap(e => [e.o, ...e.trae]), ...sueltos.filter(o => simple(o.tipo) !== "noticia")];
      const tonos = ["blanco", "ambar", "blanco", "granate", "blanco", "petroleo"];
      caja.append(...l.slice(0, 13).map((o, i) => enlace(destino(o),
        "lomo " + (simple(o.tipo) === "boletin" ? "azul" : tonos[i % tonos.length]), el("span", "", corto(o.titulo)))));
      [...caja.children].forEach((e, i) => e.style.setProperty("--n", i));
    },
    // Banner de Eventos: dos filas con las imágenes de los eventos, que se mueven en sentido contrario.
    async cintas(caja) {
      const l = recientes(await hoja("Eventos")).filter(o => o.imagen).slice(0, 12);
      if (l.length < 4) return;
      const mitad = Math.ceil(l.length / 2);
      const foto = (o, copia) => {
        const i = imagen(o.imagen), a = enlace(destino(o), "", i);
        i.loading = "eager";
        if (copia) { a.tabIndex = -1; a.setAttribute("aria-hidden", "true"); } else a.setAttribute("aria-label", o.titulo);
        return a;
      };
      caja.replaceChildren(...[l.slice(0, mitad), l.slice(mitad)].map(f =>
        el("div", "", [...f.map(o => foto(o)), ...f.map(o => foto(o, 1)), ...f.map(o => foto(o, 1)), ...f.map(o => foto(o, 1))])));
      const b = document.querySelector(".pausa");
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      b.hidden = false;
      b.addEventListener("click", () => { b.textContent = caja.classList.toggle("quieta") ? "Mover" : "Detener"; });
    },
    async proximos(caja) {
      llenar(caja, filas(recientes(await hoja("Eventos")).filter(porVenir).reverse()));
    },
    async eventos(caja) {
      llenar(caja, filas(recientes(await hoja("Eventos")).filter(o => !porVenir(o))));
    },
    // Lo último de una sección, en su pestaña de Nosotros.
    async seccion(caja) {
      llenar(caja, filas(recientes([...await hoja("Publicaciones"), ...await hoja("Eventos")])
        .filter(o => simple(o.seccion).split(" y ").includes(caja.dataset.seccion)).slice(0, 6)));
    },
    async preguntas(caja) {
      llenar(caja, (await hoja("Preguntas")).map(o =>
        el("div", "idea", [el("h3", "", o.pregunta), el("div", "", parrafos(o.respuesta))])));
    },
    async "convocatorias-inicio"(caja) {
      llenar(caja, (await convocatorias()).filter(o => o.estado !== "Cerrada").slice(0, 2)
        .map(o => convocatoria(o, "h2")));
    },
    async convocatorias(caja) {
      const l = await convocatorias();
      caja.replaceChildren(...(l.length ? l.map(o => convocatoria(o, "h2")) :
        [vacio("Por ahora no hay convocatorias. Síguenos en Instagram para enterarte de la próxima.")]));
    },
    // Las personas, por grupos. El grupo sale del cargo; un grupo sin nadie no aparece.
    async equipo(caja) {
      const l = await hoja("Equipo");
      if (!l.length) { caja.replaceChildren(vacio("Pronto publicaremos al equipo.")); return; }
      const quienes = GRUPOS.map(([nombre]) => [nombre, l.filter(o => grupoDe(o) === nombre)]).filter(g => g[1].length);
      caja.replaceChildren(...quienes.map(([nombre, gente]) => el("section", "equipo-grupo", [
        el("h2", "", nombre),
        el("div", "personas", gente.map(persona))
      ])));
    },
    // El perfil de una persona: equipo/?p=nombre-apellido
    async persona(caja) {
      const q = new URLSearchParams(location.search), id = q.get("p");
      if (q.get("tema")) { await porTema(caja, q.get("tema")); return; }
      const o = (await hoja("Equipo")).find(x => quien(x) === id);
      const volver = enlace(RAIZ + "nosotros/#equipo", "btn", "Ver a todo el equipo");
      if (!o) { caja.replaceChildren(vacio("No encontramos a esta persona."), volver); return; }
      document.title = o.nombre + " | CECH";
      const suyos = recientes(await hoja("Publicaciones").catch(() => []))
        .filter(x => (x.autor || "").split(/\s*[,;]\s*|\s+y\s+/).some(n => simple(n) === simple(o.nombre)));
      caja.replaceChildren(el("article", "ficha", [
        retrato(o),
        el("div", "", [
          el("h1", "", o.nombre),
          el("p", "cargo", cargo(o)),
          listaTemas(o),
          correoDe(o),
          el("div", "presenta", parrafos(o.presentacion || o.perfil)),
          suyos.length && el("div", "suyos", [el("h2", "", "Sus textos en el Círculo"),
            el("ul", "", suyos.map(x => el("li", "", enlace(destino(x), "", x.titulo))))]),
          el("div", "acciones", volver)
        ])
      ]));
    },
    async texto(caja) {
      const id = new URLSearchParams(location.search).get("t");
      const o = [...await hoja("Publicaciones"), ...await hoja("Eventos")].find(x => x.id === id);
      if (!o) { caja.replaceChildren(vacio("No encontramos este texto. Quizá cambió de título.")); return; }
      document.title = o.titulo + " | CECH";
      const url = direccion(o.enlace);
      // Para llevar el enlace directo de este texto a Instagram, LinkedIn o WhatsApp.
      const copiar = el("button", "btn", "Copiar enlace");
      copiar.type = "button";
      copiar.addEventListener("click", () => navigator.clipboard.writeText(location.href).then(
        () => { copiar.textContent = "Enlace copiado"; setTimeout(() => { copiar.textContent = "Copiar enlace"; }, 2500); },
        () => { copiar.textContent = "Cópialo de la barra de arriba"; }));
      caja.replaceChildren(el("article", "lectura", [
        el("p", "clase", clase(o)),
        el("h1", "", o.titulo),
        el("p", "firma", [o.autor, escrita(o.dia)].filter(Boolean).join(", ")),
        o.imagen && imagen(o.imagen),
        ...parrafos(o.texto || o.resumen),
        el("div", "acciones", [
          url && enlace(url, "btn btn-lleno", "Abrir el enlace"),
          navigator.clipboard && copiar,
          o.hoja === "Eventos" ? enlace(RAIZ + "eventos/", "btn", "Ver todos los eventos") :
            enlace(RAIZ + "publicaciones/", "btn", "Ver todas las publicaciones")
        ])
      ]));
    }
  };
  // Los correos que aparecen en un texto se pueden tocar para escribir.
  function conCorreos(s) {
    return s.split(/([\w.+-]+@[\w-]+(?:\.[\w-]+)+)/).map((t, i) => {
      if (i % 2 === 0) return t;
      const a = el("a", "", t); a.href = "mailto:" + t;
      return a;
    });
  }
  // Una línea "Descarga el modelo: https://..." sale como un enlace que dice "Descarga el modelo".
  function conEnlace(s) {
    const m = /^(.+?):?\s+(https:\/\/\S+)$/.exec(s);
    return m && direccion(m[2]) ? el("p", "", enlace(direccion(m[2]), "", m[1])) : null;
  }
  // Cada línea es un párrafo; una línea con solo el enlace de una imagen se muestra como imagen.
  function parrafos(t) {
    return (t || "").split(/\n+/).map(s => s.trim()).filter(Boolean).map(s =>
      /^https:\/\/\S+$/.test(s) && (/\.(png|jpe?g|webp)$/i.test(s) || /drive\.google\.com\/file/.test(s))
        ? imagen(s) : conEnlace(s) || el("p", "", conCorreos(s)));
  }

  // Textos sueltos (portada, nosotros, contacto). Si el cuadro no carga, queda lo que ya dice la página.
  if (document.querySelector("[data-dato], [data-dato-enlace]")) hoja("Datos").then(d => {
    document.querySelectorAll("[data-dato]").forEach(e => {
      const v = d[e.dataset.dato];
      if (!v) return;
      e.textContent = v;
      // "Formación académica: Construir..." -> lo que va antes de los dos puntos sale en negrita.
      const corte = "partido" in e.dataset ? v.indexOf(": ") : -1;
      if (corte > 0) e.replaceChildren(el("b", "", v.slice(0, corte)), " " + v.slice(corte + 2));
      if (/^mailto:/.test(e.getAttribute("href") || "")) e.href = "mailto:" + v;
    });
    document.querySelectorAll("[data-dato-enlace]").forEach(e => {
      const v = direccion(d[e.dataset.datoEnlace]);
      if (v) e.href = v;
    });
  }).catch(() => {});

  // El botón de la portada: con una convocatoria abierta lleva directo al formulario.
  document.querySelectorAll("[data-postular]").forEach(b => convocatorias().then(l => {
    const o = l.find(x => x.estado === "Abierta" && direccion(x.enlace));
    if (!o) return;
    b.hidden = false;
    b.textContent = "Postular";
    b.href = direccion(o.enlace); b.target = "_blank"; b.rel = "noopener";
  }).catch(() => {}));

  // Para "La palabra de hoy": el enlace de un texto o evento, buscado por el comienzo de su título.
  window.CECH = {
    async buscar(t) {
      const o = [...await hoja("Publicaciones"), ...await hoja("Eventos")].find(x => simple(x.titulo).startsWith(simple(t)));
      return o ? destino(o) : "";
    }
  };

  const partes = [...document.querySelectorAll("[data-cuadro]")].map(caja => {
    const v = caja.dataset.cuadro;
    return vistas[v](caja).catch(() => {
      if (["lomos", "cintas"].includes(v) || caja.closest("[data-vacia]")) return;
      const aviso = vacio("No se pudo cargar esta parte. Vuelve a intentarlo en unos minutos");
      if (v === "convocatorias") aviso.append(" o mira las fechas en ", enlace("https://www.instagram.com/cechpucp/", "", "nuestro Instagram"));
      aviso.append(".");
      caja.replaceChildren(aviso);
    });
  });
  // Un enlace como publicaciones/#boletin baja a su parte cuando ya cargó todo.
  Promise.all(partes).then(() => {
    const destino = /^#[\w-]+$/.test(location.hash) && document.querySelector(location.hash);
    if (destino && scrollY < 50) destino.scrollIntoView();
  });
})();
