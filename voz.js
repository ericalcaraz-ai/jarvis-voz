/* LA VOZ DE JARVIS · KTORCE KEY CONTRACT S.L.   (13-12-2026)
 *
 * Hablar y escuchar con lo que trae el propio navegador: no cuesta nada, funciona en cualquier
 * movil y no manda la voz a ningun sitio de fuera. Igual que `orbe.js` dibuja y nada mas, este
 * habla y oye y nada mas: no sabe quien contesta ni por donde.
 *
 * COMPROBADO ANTES DE ESCRIBIRLO que no habia ya algo asi (el topo paro y se miraron los tres
 * que se le parecian): `jarvis_chat/voz_servidor.js` es la puerta de Apps Script que corre en
 * Google, `vigilante_voz.js` es un programa de Node que lee una hoja, y `urbanizacion.js`
 * dibuja. Ninguno habla ni escucha en el navegador.
 *
 * POR QUE EXISTE, DICHO CLARO. La pagina de voz (jarvis_voz.html) ya hablaba y escuchaba, pero
 * ahi dentro esta mezclado con el modo coche: conversacion seguida sin tocar nada, cola para
 * cuando no hay cobertura, callarla de viva voz. Eso es del coche y no pinta en la app. Lo que
 * SI es comun, y no puede acabar diciendo dos cosas distintas, es **que voz suena** y **como se
 * limpia el texto antes de leerlo**. Eso es lo que hay aqui, copiado tal cual de la pagina.
 *
 * DEUDA APUNTADA, CON FECHA (13-12-2026): hoy la pagina de voz sigue con su propia copia de
 * estas dos cosas. No se toco a la vez porque es la que Eric usa conduciendo y no se arriesga
 * lo que funciona para ahorrarse un paso. Cuando esto lleve unos dias probado en la app, la
 * pagina tiene que pasar a usar este archivo y borrar su copia. Mientras tanto: si se cambia
 * aqui como suena la voz, hay que cambiarlo tambien alli, o diran cosas distintas.
 *
 * COMO SE USA:
 *     var voz = montaVoz();
 *     voz.decir('Hola', { alEmpezar: f, alAcabar: f, alPalabra: f });
 *     voz.callar();
 *     voz.escucha({ alOir: f, alEntender: f, alAcabar: f, alFallar: f });
 *     voz.para();
 *     voz.puedeHablar   voz.puedeOir      (false si el navegador no trae eso)
 *
 * PORTABLE: un .js suelto, sin librerias. Se abre y se lee.
 */
function montaVoz() {

  /* QUE SUENE A HOMBRE (Eric, 1-12-2026: "cambia la voz y pon una masculina").
     La pega: la web no dice si una voz es de hombre o de mujer, solo da el nombre. Asi que se
     mira el nombre contra las voces masculinas conocidas en espanol y se penalizan las
     femeninas conocidas. Si el movil no trae ninguna de hombre, no se puede inventar: se usa
     la que haya. Estas dos listas son las mismas de la pagina de voz, a proposito. */
  var HOMBRE = /jorge|pablo|[áa]lvaro|carlos|diego|juan|enrique|miguel|ra[úu]l|lucas|male|hombre|masculin/i;
  var MUJER  = /m[óo]nica|helena|laura|elvira|paloma|sabina|marisol|esperanza|luc[íi]a|penelope|female|mujer|femenin/i;

  var habla = !!window.speechSynthesis;
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var vozEs = null;

  function nota(v) {
    var n = 0;
    if (HOMBRE.test(v.name)) n += 10;          // lo primero: que sea de hombre
    if (MUJER.test(v.name)) n -= 10;
    if (/^es[-_]?ES/i.test(v.lang)) n += 4;    // espanol de Espana
    if (/natural|neural|enhanced|premium/i.test(v.name)) n += 3;
    if (/google/i.test(v.name)) n += 2;
    if (/local|offline|compact/i.test(v.name)) n -= 1;
    return n;
  }

  function buscaVoz() {
    if (!habla) return;
    var vs = speechSynthesis.getVoices();
    var es = vs.filter(function (v) { return /^es/i.test(v.lang); });
    es.sort(function (a, b) { return nota(b) - nota(a); });
    vozEs = es[0] || vs[0] || null;
  }

  if (habla) {
    buscaVoz();
    /* Las voces tardan en aparecer, y en algunos moviles el aviso no llega nunca. Se vuelve a
       mirar unas cuantas veces y se deja de insistir. */
    speechSynthesis.onvoiceschanged = buscaVoz;
    [200, 600, 1500, 3000].forEach(function (ms) { setTimeout(buscaVoz, ms); });
  }

  /* LO QUE SE DICE EN VOZ ALTA NO ES LO QUE SE ESCRIBE.
     El cerebro contesta con formato (asteriscos para negrita, puntos de lista, enlaces), que en
     pantalla esta bien pero que el movil LEE LITERALMENTE: "asterisco asterisco". Esto lo quita
     antes de hablar, y deja el texto escrito tal cual en la pantalla. */
  function paraDecir(txt) {
    return String(txt || '')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')      // enlaces: se dice el texto, no la direccion
      .replace(/https?:\/\/\S+/g, '')               // direcciones sueltas: no se leen
      .replace(/\*\*([^*]+)\*\*/g, '$1')            // negrita
      .replace(/\*([^*]+)\*/g, '$1')                // cursiva
      .replace(/__([^_]+)__/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/^#{1,6}\s*/gm, '')                  // titulos
      .replace(/^[\s>]*[-·•*]\s+/gm, '')            // vinetas: la pausa la da el punto de abajo
      .replace(/[✅✔️❌⚠️🔴🟢📌→←↑↓]/g, '')
      .replace(/\s*·\s*/g, ', ')                    // el punto medio, al oido, es ruido
      .replace(/\|/g, ' ')                          // tablas
      .replace(/\n{2,}/g, '. ')                     // parrafo = pausa
      .replace(/\n/g, '. ')
      .replace(/\.{2,}/g, '.')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  function decir(txt, avisos) {
    avisos = avisos || {};
    if (!habla) { if (avisos.alAcabar) avisos.alAcabar(); return; }
    var limpio = paraDecir(txt);
    if (!limpio) { if (avisos.alAcabar) avisos.alAcabar(); return; }
    try { speechSynthesis.cancel(); } catch (e) {}
    var u = new SpeechSynthesisUtterance(limpio);
    if (vozEs) { u.voice = vozEs; u.lang = vozEs.lang; } else { u.lang = 'es-ES'; }
    u.rate = 1; u.pitch = 1;
    if (avisos.alPalabra) u.onboundary = function () { avisos.alPalabra(); };
    u.onstart = function () { if (avisos.alEmpezar) avisos.alEmpezar(); };
    u.onend   = function () { if (avisos.alAcabar) avisos.alAcabar(); };
    u.onerror = function () { if (avisos.alAcabar) avisos.alAcabar(); };
    try { speechSynthesis.speak(u); }
    catch (e) { if (avisos.alAcabar) avisos.alAcabar(); }
  }

  function callar() {
    if (!habla) return;
    try { speechSynthesis.cancel(); } catch (e) {}
  }

  /* EL MICROFONO. Aqui UNA FRASE y para, al reves que en el coche: en la app uno toca el orbe,
     dice lo suyo y espera. La conversacion seguida sin manos es cosa de la pagina de voz. */
  var oyendo = null;

  function escucha(avisos) {
    avisos = avisos || {};
    if (!SR) { if (avisos.alFallar) avisos.alFallar('sin_microfono'); return; }
    para();
    var r;
    try { r = new SR(); } catch (e) { if (avisos.alFallar) avisos.alFallar('no_arranca'); return; }
    r.lang = 'es-ES';
    r.continuous = false;
    r.interimResults = true;
    r.maxAlternatives = 1;

    var entendido = '';
    r.onresult = function (ev) {
      var suelto = '';
      for (var i = ev.resultIndex; i < ev.results.length; i++) {
        var trozo = ev.results[i][0].transcript;
        if (ev.results[i].isFinal) entendido += trozo; else suelto += trozo;
      }
      /* Lo que va entendiendo se enseña segun sale, para que se vea que te esta oyendo. */
      if (avisos.alOir) avisos.alOir((entendido + ' ' + suelto).trim());
    };
    r.onerror = function (ev) {
      oyendo = null;
      if (avisos.alFallar) avisos.alFallar((ev && ev.error) || 'fallo');
    };
    r.onend = function () {
      oyendo = null;
      var dicho = entendido.trim();
      if (dicho && avisos.alEntender) avisos.alEntender(dicho);
      if (avisos.alAcabar) avisos.alAcabar(dicho);
    };
    oyendo = r;
    try { r.start(); }
    catch (e) { oyendo = null; if (avisos.alFallar) avisos.alFallar('no_arranca'); }
  }

  function para() {
    if (!oyendo) return;
    try { oyendo.stop(); } catch (e) {}
    oyendo = null;
  }

  return {
    puedeHablar: habla,
    puedeOir: !!SR,
    decir: decir,
    callar: callar,
    escucha: escucha,
    para: para,
    escuchando: function () { return !!oyendo; },
    comoSuena: function () { return vozEs ? (vozEs.name + ' (' + vozEs.lang + ')') : 'la del movil'; }
  };
}
