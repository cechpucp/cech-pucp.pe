/* Los tres caracteres de la portada: al tocarlos se escriben trazo por trazo, en el orden correcto. */
document.querySelectorAll(".cuadricula").forEach(boton => {
  const trazos = [...boton.querySelectorAll(".trazo")];
  boton.addEventListener("click", () => {
    let espera = 0;
    trazos.forEach(t => {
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
  });
});
