/* La palabra de hoy: cada día sale una distinta, en este orden, y lleva a algo que se puede leer en la página.
   Para sumar una: su dibujo va en assets/palabras/ y aquí una línea nueva.
   "lee" es el comienzo del título en el cuadro del Drive, o un PDF de docs/. */
(function () {
  "use strict";
  const PALABRAS = [
    ["fa", "法", "fǎ", "Ley", "Lleva agua a la izquierda (氵): la ley que fluye igual para todos es una idea antigua en China.", "El nuevo Código Civil chino"],
    ["gang", "港", "gǎng", "Puerto", "También está en 香港, Hong Kong, que quiere decir «puerto fragante».", "El Megapuerto de Chancay"],
    ["kao", "考", "kǎo", "Examen", "Es la segunda mitad de 高考, gaokao, el examen que detiene a todo un país.", "高考"],
    ["di", "帝", "dì", "Soberano", "Está en 五帝, los Cinco Emperadores con los que China empieza a contar su historia.", "docs/Cuaderno_01_China_Antigua_y_Medieval.pdf"],
    ["bi", "币", "bì", "Moneda", "Una criptomoneda es 加密货币: moneda cifrada.", "En terreno prohibido"],
    ["quan", "拳", "quán", "Puño", "Abajo tiene una mano (手). Está en 太极拳, el nombre completo del tai chi.", "El Tai Chi"],
    ["wang", "网", "wǎng", "Red", "Se parece a lo que nombra: primero fue la red de pescar y hoy también es internet.", "docs/Cuaderno_01.pdf"],
    ["ren", "人", "rén", "Persona", "Dos trazos y listo. China tiene más de 1400 millones.", "Panorama demográfico"],
    ["shang", "商", "shāng", "Comercio", "También es el nombre de la dinastía Shang, de hace más de tres mil años.", "docs/Cuaderno_02_China_Antigua_y_Medieval.pdf"],
    ["qiu", "秋", "qiū", "Otoño", "Es el primer carácter de 秋菊, Qiu Ju, la mujer que no dejó de buscar justicia.", "Entre la ley y la justicia"],
    ["zu", "族", "zú", "Etnia", "China reconoce 56: la han y 55 minorías.", "El marco constitucional"],
    ["dian", "电", "diàn", "Electricidad", "Con 脑, cerebro, forma 电脑: la computadora es un cerebro eléctrico.", "Optimización del TLC"],
    ["chuang", "创", "chuàng", "Crear", "Está en 创新, innovar: hacer algo nuevo.", "Propiedad intelectual"],
    ["he", "和", "hé", "Armonía", "También quiere decir «y»: une dos cosas, como un buen acuerdo.", "Solución de controversias"]
  ];
  const zona = document.querySelector(".palabra");
  if (!zona) return;
  // El día se calcula con la hora de Lima (UTC-5).
  const dia = Math.floor((Date.now() - 5 * 3600e3) / 864e5);
  const [archivo, caracter, suena, dice, dato, lee] = PALABRAS[dia % PALABRAS.length];
  const boton = zona.querySelector(".naipe-giro"), frente = zona.querySelector(".frente");

  armar(frente, archivo, caracter, true, true).then(() => {
    zona.querySelector(".reverso b").textContent = suena;
    zona.querySelector(".reverso span").textContent = dice;
    zona.querySelector(".respuesta p").textContent = dato;
    const a = zona.querySelector(".respuesta a");
    a.textContent = "Leer más"; a.href = "./publicaciones/";
    if (lee.startsWith("docs/")) { a.href = "./" + lee; a.target = "_blank"; }
    else if (window.CECH) CECH.buscar(lee).then(x => {
      if (!x) return;
      a.href = x;
      if (/\.pdf/.test(x)) { a.target = "_blank"; a.rel = "noopener"; }
    }).catch(() => {});
    boton.addEventListener("click", () => {
      const ver = !boton.classList.contains("vuelta");
      boton.classList.toggle("vuelta", ver);
      boton.setAttribute("aria-expanded", ver);
      boton.setAttribute("aria-label", ver ? caracter + ", " + suena + ": " + dice + ". Volver al carácter" : "Dar vuelta a la palabra de hoy");
      // La explicación se queda aunque la tarjeta regrese.
      zona.querySelector(".respuesta").hidden = false;
      zona.querySelector(".pista").hidden = true;
      if (!ver && !quieto) escribir(frente);
    });
    zona.hidden = false;
    alVer(boton, () => escribir(frente));
  }).catch(() => {});
})();
