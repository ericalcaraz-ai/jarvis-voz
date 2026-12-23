/* LA URBANIZACIÓN DE EYGHT WORLD
 * =========================================================================
 * SACADO DEL PANEL, NO ESCRITO A MANO: lo genera Automatización/extrae_urbanizacion.js a partir
 * de Automatización/jarvis_presencia.html. Si hay que cambiar el dibujo, se cambia allí y se
 * vuelve a lanzar el script. Así no hay dos urbanizaciones que se separen con el tiempo.
 *
 * QUÉ ES: las ocho parcelas de EYGHT WORLD vistas desde fuera, y por dentro la casa de KTORCE
 * con sus estancias, sus muebles y los agentes andando. Es canvas puro, sin librerías: por eso
 * se puede sacar de Claude y seguir funcionando en una página cualquiera.
 *
 * QUÉ NECESITA DE FUERA (lo pone la página que lo usa):
 *   g        el contexto 2D del lienzo
 *   t        el contador de fotogramas, que sube solo
 *   datos    { agentes, ejecuciones, obras, revisar, diario }
 *   bichos   los agentes colocados, que construye la página
 *   elegido  el agente señalado, o null
 *   $ , esc  los dos ayudantes de siempre
 *
 * QUÉ OFRECE: pintar(), entrar(E), salir(), VISTA, EMPRESAS, SALAS, salaEn(x,y), sitioCirculo().
 */
(function (raiz) {
  'use strict';

  /* EL LIENZO, LO PRIMERO. El dibujo engancha sus propios clics al cargar, así que necesita
     tener el lienzo ANTES de nada; si se le diera después, esos clics se habrían enganchado a
     la nada. Funciona porque var se eleva: se asigna aquí y se declara más abajo. */
  /* DE QUE LIENZO SE TRATA. En la pagina de voz es `casa` de toda la vida y no cambia nada.
     En la APLICACION no puede llamarse asi: alli `casa` YA ES OTRA COSA -el nombre de la
     empresa en la cabecera, `$('casa').textContent = ...` en puerta.js-, y dos cosas con el
     mismo nombre es justo el fallo que dejo la Agenda muda esta misma mañana. Asi que quien
     monte el dibujo en otro sitio pone antes `window.LIENZO_CIUDAD = 'el-id-que-sea'`. */
  lienzo = document.getElementById(raiz.LIENZO_CIUDAD || 'casa');
  g = lienzo ? lienzo.getContext('2d') : null;

  /* ================= LA CASA ================= *
   * PERSPECTIVA DE VERDAD: hay una CÁMARA delante de la casa y subida, con su punto de fuga.
   * Lo de lejos se ve más pequeño, el suelo converge y las cajas enseñan SU COSTADO.
   * El mundo va en METROS: la parcela mide 32 x 24, las paredes 0,8 y un robot 1,9.
   *   d  = lo lejos que está el punto de la cámara
   *   F  = la distancia focal: más F, teleobjetivo; menos F, gran angular.
   * ZCAM manda el picado (30 grados ahora). Si se toca ZCAM hay que recalcular
   * PY0 = 196 - F*ZCAM/YCAM, o la casa se sale del cuadro. */
  var XCAM, YCAM, ZCAM, F, CX, PY0;
  /* [XCAM, YCAM, ZCAM, F, CX, PY0, horizonte, orilla] */
  var CAM_DENTRO   = [16, 90, 45, 1820, 500, -664, 70, 130];   // dentro de una casa
  function camara(c) {
    XCAM = c[0]; YCAM = c[1]; ZCAM = c[2]; F = c[3]; CX = c[4]; PY0 = c[5];
    HOR = c[6]; ORILLA = c[7];
  }
  camara(CAM_DENTRO);   // de arranque; cada fotograma pone la que toca
  var ANCHO = 1000, ALTO = 700;   // lienzo
  var HOR, ORILLA;                // el horizonte y la orilla del mar, los pone camara()

  function P(x, y, z) {
    var d = YCAM - y;
    return { x: CX + F * (x - XCAM) / d, y: PY0 + F * (ZCAM - (z || 0)) / d };
  }
  function sueloEn(px, py) {
    if (py <= PY0 + 1) return null;
    var d = F * ZCAM / (py - PY0);
    if (d <= 1) return null;
    return { x: XCAM + (px - CX) * d / F, y: YCAM - d };
  }
  function escala(y) { return F / (YCAM - y); }   // píxeles por metro a esa distancia

  /* ---------------------------------------------------------------- LA LUZ
   * El sol entra por arriba, por la izquierda y por detrás. Cada cara recibe la luz que le toca
   * según hacia dónde mira, y además TODO TIRA SU SOMBRA sobre el suelo. Eso, y no el dibujo,
   * es lo que hace que una cosa parezca de verdad.
   *   0 tapa · 1 costado iluminado (el que mira a la izquierda) · 2 costado en sombra · 3 frente
   * SOMX/SOMY: cuánto se alarga la sombra por cada metro de altura. */
  var CARA = [1.00, 0.86, 0.58, 0.72];
  var SOMX = 0.70, SOMY = 0.44;

  var TINTES = {
    amanecer:  [1.04, .95, .86],
    dia:       [1.00, 1.00, 1.00],
    atardecer: [1.06, .93, .83],
    noche:     [.62, .60, .64]
  };
  function mezcla(hex, k, L) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgb(' + Math.min(255, Math.round(((n >> 16) & 255) * k * L[0])) + ',' +
                    Math.min(255, Math.round(((n >> 8) & 255) * k * L[1])) + ',' +
                    Math.min(255, Math.round((n & 255) * k * L[2])) + ')';
  }
  var _cache = {}, _cacheMom = '', MOM_AHORA = 'dia';
  function mat(base) {
    var m = MOM_AHORA;
    if (m !== _cacheMom) { _cache = {}; _cacheMom = m; }
    var c = _cache[base];
    if (!c) {
      var L = TINTES[m] || TINTES.dia;
      c = _cache[base] = [mezcla(base, CARA[0], L), mezcla(base, CARA[1], L),
                          mezcla(base, CARA[2], L), mezcla(base, CARA[3], L)];
    }
    return c;
  }
  function tono(base, cara) { return mat(base)[cara || 0]; }

  var SALAS = [
    { id:'facturas-drive', nombre:'Recepción',        x:1,  y:1,  w:7,  d:5, suelo:'#C7A376' },
    { id:'facturas-hoja',  nombre:'Contabilidad',     x:9,  y:1,  w:8,  d:5, suelo:'#C19B6E' },
    { id:'emparejar-docs', nombre:'Archivo',          x:18, y:1,  w:7,  d:5, suelo:'#CBA87C' },
    { id:'nota-pedidos',   nombre:'Estudio',          x:26, y:1,  w:5,  d:5, suelo:'#C5A074' },
    { id:'resumen-diario', nombre:'Despacho',         x:1,  y:8,  w:8,  d:8, suelo:'#CDAA7E' },
    { id:'__centro',       nombre:'Centro de mando',  x:11, y:8,  w:11, d:8, suelo:'#BE9A70' },
    { id:'plan-corte',     nombre:'Taller',           x:24, y:8,  w:7,  d:8, suelo:'#C79F70' },
    { id:'retales',        nombre:'Almacén',          x:1,  y:18, w:8,  d:5, suelo:'#BE9468' },
    { id:'pedido-equip',   nombre:'Compras',          x:11, y:18, w:8,  d:5, suelo:'#C5A176' },
    { id:'__descanso',     nombre:'Zona de descanso', x:21, y:18, w:10, d:5, suelo:'#CFAE84' }
  ];
  var CENTRO = SALAS[5], DESCANSO = SALAS[9];

  /* Muebles, en metros dentro de la estancia: [tipo, x, y, ancho, fondo]. */
  var MUEBLES = {
    'facturas-drive': [['alfombra',.5,2,4.4,2.4],['barra',.6,2.4,4.2,.9],
                       ['silla',1.4,3.7,.5,.5],['silla',2.7,3.7,.5,.5],
                       ['sofa',5.1,.6,1.4,2.2],['planta',5.4,3.6,.9,.9],['planta',.5,.5,.8,.8]],
    'facturas-hoja':  [['mesa',.6,1.2,2.8,1],['pantalla',1.2,1.45,.9,.5],['silla',1.6,2.4,.5,.5],
                       ['mesa',.6,3.3,2.8,1],['pantalla',1.2,3.55,.9,.5],['silla',1.6,4.4,.5,.5],
                       ['archivador',4.4,.5,1.2,.8],['archivador',5.8,.5,1.2,.8],
                       ['libros',4.4,2.6,2.8,.8],['planta',7,3.8,.8,.8]],
    'emparejar-docs': [['libros',.5,.5,5.8,.8],['libros',.5,2,5.8,.8],
                       ['mesa',1,3.6,3,1],['silla',2,4.4,.5,.5],
                       ['cajas',4.6,3.4,1.2,1.2],['planta',6,.6,.8,.8]],
    'nota-pedidos':   [['mesa',.6,1,3.2,1.4],['maqueta',1.2,1.3,1.4,.9],['silla',2,2.7,.5,.5],
                       ['libros',.5,3.8,3,.8],['lampara',4,.8,.6,.6],['planta',4,3.6,.8,.8]],
    'resumen-diario': [['alfombra',.8,1.6,5.4,4.4],['mesa',1.2,2,3.6,1.4],
                       ['pantalla',2.4,2.3,1.2,.5],['silla',2.6,3.8,.6,.6],
                       ['sofa',.8,6.2,3,1.1],['mesaCafe',4.2,6.3,1.2,.9],
                       ['lampara',6.4,1.2,.6,.6],['libros',6,2.6,1.4,2],['planta',6.2,6.2,.9,.9]],
    '__centro':       [['consola',.6,.6,2.4,.9],['consola',8,.6,2.4,.9],
                       ['consola',.6,6.4,2.4,.9],['consola',8,6.4,2.4,.9],
                       ['pantalla',4.8,.6,1.6,.5],['planta',.6,3.4,.9,.9],['planta',9.5,3.4,.9,.9]],
    'plan-corte':     [['mesa',.6,1.2,5.4,1.3],['sierra',.6,3.2,4.6,1.8],
                       ['plancha',.8,6.4,5,1.2],['estante',5.8,3.2,1,2.4],
                       ['cajas',5.6,1,1.2,1.2],['planta',5.9,6.3,.9,.9]],
    'retales':        [['plancha',.5,.6,2.8,2.6],['plancha',.65,.75,2.5,2.3],
                       ['plancha',3.8,.6,2.6,1.6],['plancha',3.8,2.6,2.6,1],
                       ['estante',.5,3.8,3.4,.9],['cajas',6,3.4,1.3,1.3],['cajas',6.6,.8,1.1,1.1]],
    'pedido-equip':   [['mesa',.6,1,3,1.1],['pantalla',1.4,1.25,1,.5],['silla',1.8,2.3,.5,.5],
                       ['cajas',4.6,.6,1.5,1.5],['cajas',6.2,.8,1.1,1.1],['cajas',4.8,2.6,1.2,1.2],
                       ['estante',.5,3.7,3.4,.9],['planta',6.6,3.6,.8,.8]],
    '__descanso':     [['alfombra',.6,1.4,8.6,3],['sofa',1,1.8,3,1.1],['sofa',5.4,1.8,3,1.1],
                       ['mesaCafe',4,3.2,1.4,1],['libros',6.6,.5,2.4,.8],
                       ['lampara',9.1,.6,.6,.6],['planta',.6,3.6,.9,.9],['planta',8.5,3.6,.9,.9]]
  };

  /* Materiales: un solo color base cada uno. La luz se encarga del resto. */
  var C = {
    pared:    '#F1EEE5', fachada: '#F4F1E8', zocalo: '#DED9CB',
    mesa:     '#C8A070', pata:    '#8A6E4E', madclara:'#D9BE94',
    silla:    '#6A665D', estante: '#EAE7DE', metal:  '#C4C7C0',
    carton:   '#C9A273', pantalla:'#23271F', plancha:'#D9BE91',
    sofa:     '#D7D4CA', sofaBase:'#C6C3B8', maceta: '#BCAC94',
    consola:  '#DEDBD2', acero:   '#D8DCD2', alfombra:'#B9A286', alfombra2:'#C9B59C'
  };
  var LOMOS = ['#A8703F', '#56794C', '#8A5151', '#3F6A86', '#B09243', '#6A5A8A'];

  var g, lienzo;
  var bichos = [], elegido = null, salaElegida = null, sobre = null, t = 0;

  function cara(pts, color) {
    g.beginPath();
    g.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }

  /* Una caja: la tapa, EL COSTADO que toque y la cara de delante, cada una con su luz.
   * Las caras que la cámara no puede ver no se pintan. */
  function caja(x, y, w, d, h, z0, base) {
    var zb = z0 || 0, zt = zb + h, c = mat(base);
    if (ZCAM > zt) cara([P(x, y, zt), P(x + w, y, zt), P(x + w, y + d, zt), P(x, y + d, zt)], c[0]);
    if (h > 0) {
      if (XCAM < x) cara([P(x, y, zt), P(x, y + d, zt), P(x, y + d, zb), P(x, y, zb)], c[1]);
      else if (XCAM > x + w) cara([P(x + w, y, zt), P(x + w, y + d, zt), P(x + w, y + d, zb), P(x + w, y, zb)], c[2]);
      cara([P(x, y + d, zt), P(x + w, y + d, zt), P(x + w, y + d, zb), P(x, y + d, zb)], c[3]);
    }
  }
  function quadY(x1, x2, yP, z1, z2, col) {
    cara([P(x1, yP, z2), P(x2, yP, z2), P(x2, yP, z1), P(x1, yP, z1)], col);
  }
  function quadX(xP, y1, y2, z1, z2, col) {
    cara([P(xP, y1, z2), P(xP, y2, z2), P(xP, y2, z1), P(xP, y1, z1)], col);
  }

  /* --------------------------------------------------------- LAS SOMBRAS
   * La sombra de una caja es su planta estirada hacia donde el sol la empuja. Se guardan todas y
   * se pintan de una vez sobre el suelo, antes que los muebles: así no se pisan entre ellas ni
   * salen más oscuras donde se solapan. */
  var SOMBRAS = [];
  function echaSombra(x, y, w, d, zt) {
    if (!zt || zt <= .06) return;
    var ox = SOMX * zt, oy = SOMY * zt;
    SOMBRAS.push([x, y, x + w, y, x + w + ox, y + oy, x + w + ox, y + d + oy, x + ox, y + d + oy, x, y + d]);
  }
  function pintaSombras() {
    if (!SOMBRAS.length) return;
    g.beginPath();
    for (var i = 0; i < SOMBRAS.length; i++) {
      var s = SOMBRAS[i];
      for (var k = 0; k < s.length; k += 2) {
        var p = P(s[k], s[k + 1], .012);
        if (k) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y);
      }
      g.closePath();
    }
    g.fillStyle = 'rgba(42,34,24,0.17)';
    g.fill();
    SOMBRAS.length = 0;
  }
  var ALTO_MUEBLE = {
    mesa: .75, mesaCafe: .5, silla: .9, barra: 1.1, archivador: 1.4, estante: 1.9, libros: 1.9,
    plancha: .3, sofa: .85, cajas: 1.05, consola: .9, sierra: 1.25, lampara: 1.7, planta: 1.1,
    pantalla: 0, maqueta: 0, alfombra: 0
  };

  function planta(x, y, w, d) {
    caja(x, y, w, d, .42, 0, C.maceta);
    var e = escala(y + d / 2), c = P(x + w / 2, y + d / 2, .42);
    var r = Math.max(w, d) * .6 * e;
    g.beginPath(); g.arc(c.x, c.y - r * .85, r, 0, Math.PI * 2);
    g.fillStyle = tono('#4F7A3A', 3); g.fill();
    g.beginPath(); g.arc(c.x - r * .36, c.y - r * 1.45, r * .62, 0, Math.PI * 2);
    g.fillStyle = tono('#68964C', 0); g.fill();
    g.beginPath(); g.arc(c.x + r * .3, c.y - r * 1.2, r * .45, 0, Math.PI * 2);
    g.fillStyle = tono('#5C8743', 1); g.fill();
  }

  function libros(x, y, w, d) {
    caja(x, y, w, d, 1.9, 0, C.estante);
    var sombra = 'rgba(40,32,22,0.3)';
    quadY(x + .05, x + w - .05, y + d, .62, .66, sombra);
    quadY(x + .05, x + w - .05, y + d, 1.26, 1.3, sombra);
    for (var i = 0, k = 0; i < w - .25; i += .2, k++) {
      var h1 = .3 + ((k * 7) % 5) * .06;
      quadY(x + i + .06, x + i + .18, y + d, .18, .18 + h1, tono(LOMOS[k % LOMOS.length], 3));
      quadY(x + i + .06, x + i + .18, y + d, .82, .82 + h1, tono(LOMOS[(k + 3) % LOMOS.length], 3));
      quadY(x + i + .06, x + i + .18, y + d, 1.46, 1.46 + h1 * .8, tono(LOMOS[(k + 5) % LOMOS.length], 3));
    }
  }

  function lampara(x, y, w, d) {
    caja(x + w * .4, y + d * .4, w * .2, d * .2, 1.55, 0, C.metal);
    caja(x + w * .15, y + d * .15, w * .7, d * .7, .22, 1.55, '#F2E2C0');
    var c = P(x + w / 2, y + d / 2, 1.72), e = escala(y + d / 2), r = .8 * e;
    var gl = g.createRadialGradient(c.x, c.y, 2, c.x, c.y, r);
    gl.addColorStop(0, 'rgba(255,226,170,0.55)'); gl.addColorStop(1, 'rgba(255,226,170,0)');
    g.fillStyle = gl; g.beginPath(); g.arc(c.x, c.y, r, 0, Math.PI * 2); g.fill();
  }

  function mueble(s, m) {
    var x = s.x + m[1], y = s.y + m[2], w = m[3], d = m[4], tipo = m[0];
    if (tipo === 'planta') { planta(x, y, w, d); return; }
    if (tipo === 'libros') { libros(x, y, w, d); return; }
    if (tipo === 'lampara') { lampara(x, y, w, d); return; }

    if (tipo === 'alfombra') {
      cara([P(x, y, .02), P(x + w, y, .02), P(x + w, y + d, .02), P(x, y + d, .02)], tono(C.alfombra, 0));
      cara([P(x + .28, y + .24, .025), P(x + w - .28, y + .24, .025),
            P(x + w - .28, y + d - .24, .025), P(x + .28, y + d - .24, .025)], tono(C.alfombra2, 0));
      return;
    }
    if (tipo === 'mesa' || tipo === 'mesaCafe') {
      var hm = tipo === 'mesa' ? .75 : .5, pg = .07;
      caja(x + .07, y + .07, pg, pg, hm - .06, 0, C.pata);
      caja(x + w - .07 - pg, y + .07, pg, pg, hm - .06, 0, C.pata);
      caja(x + .07, y + d - .07 - pg, pg, pg, hm - .06, 0, C.pata);
      caja(x + w - .07 - pg, y + d - .07 - pg, pg, pg, hm - .06, 0, C.pata);
      caja(x, y, w, d, .06, hm - .06, tipo === 'mesa' ? C.mesa : C.madclara);
      return;
    }
    if (tipo === 'silla') {
      var pc = .05;
      caja(x + .03, y + .03, pc, pc, .42, 0, C.silla);
      caja(x + w - .03 - pc, y + .03, pc, pc, .42, 0, C.silla);
      caja(x + .03, y + d - .03 - pc, pc, pc, .42, 0, C.silla);
      caja(x + w - .03 - pc, y + d - .03 - pc, pc, pc, .42, 0, C.silla);
      caja(x, y, w, d, .05, .42, C.madclara);
      caja(x, y, w, .05, .43, .47, C.silla);
      return;
    }
    if (tipo === 'sofa') {
      caja(x, y, w, .3, .85, 0, C.sofa);                          // respaldo, al fondo
      caja(x + .2, y + .28, w - .4, d - .34, .42, 0, C.sofaBase); // asiento
      caja(x + .22, y + .32, (w - .5) / 2, d - .44, .12, .42, C.sofa);
      caja(x + .28 + (w - .5) / 2, y + .32, (w - .5) / 2, d - .44, .12, .42, C.sofa);
      caja(x, y + .28, .2, d - .28, .62, 0, C.sofa);              // brazo izquierdo
      caja(x + w - .2, y + .28, .2, d - .28, .62, 0, C.sofa);     // brazo derecho
      return;
    }
    if (tipo === 'cajas') {
      caja(x, y, w, d, .6, 0, C.carton);
      quadY(x + w * .45, x + w * .55, y + d, .05, .58, 'rgba(90,66,40,0.35)');
      caja(x + .16, y + .16, Math.max(.2, w - .45), Math.max(.2, d - .45), .45, .6, C.carton);
      return;
    }
    if (tipo === 'maqueta') {
      caja(x, y, w, d, .03, .75, '#E8E4D8');
      caja(x + .2, y + .2, .45, .32, .4, .78, C.fachada);
      caja(x + .85, y + .3, .38, .38, .6, .78, C.fachada);
      return;
    }
    if (tipo === 'sierra') {
      caja(x + .08, y + .08, .08, .08, .78, 0, C.metal);
      caja(x + w - .16, y + .08, .08, .08, .78, 0, C.metal);
      caja(x + .08, y + d - .16, .08, .08, .78, 0, C.metal);
      caja(x + w - .16, y + d - .16, .08, .08, .78, 0, C.metal);
      caja(x, y, w, d, .1, .78, C.acero);
      caja(x + w * .36, y + d * .28, w * .06, d * .44, .33, .88, '#9AA69A');
      return;
    }
    if (tipo === 'consola') {
      caja(x, y, w, d, .9, 0, C.consola);
      cara([P(x + .1, y + .1, .92), P(x + w - .1, y + .1, .92),
            P(x + w - .1, y + d - .1, .92), P(x + .1, y + d - .1, .92)], 'rgba(120,160,90,0.65)');
      return;
    }
    if (tipo === 'pantalla') {
      caja(x + w * .35, y + d * .3, w * .3, d * .4, .1, .75, C.silla);
      caja(x, y, w, .05, .45, .85, C.pantalla);
      quadY(x + .04, x + w - .04, y + .05, .89, 1.26, 'rgba(150,190,120,0.75)');
      return;
    }
    if (tipo === 'barra')      { caja(x, y, w, d, 1.06, 0, C.madclara);
                                 caja(x - .04, y - .04, w + .08, d + .08, .05, 1.06, C.estante); return; }
    if (tipo === 'archivador') { caja(x, y, w, d, 1.4, 0, C.metal);
                                 quadY(x + .06, x + w - .06, y + d, .5, .54, 'rgba(40,32,22,0.28)');
                                 quadY(x + .06, x + w - .06, y + d, .95, .99, 'rgba(40,32,22,0.28)'); return; }
    if (tipo === 'estante')    { caja(x, y, w, d, 1.9, 0, C.estante);
                                 quadY(x + .05, x + w - .05, y + d, .6, .64, 'rgba(40,32,22,0.3)');
                                 quadY(x + .05, x + w - .05, y + d, 1.25, 1.29, 'rgba(40,32,22,0.3)'); return; }
    if (tipo === 'plancha')    { caja(x, y, w, d, .3, 0, C.plancha); return; }
  }

  /* Cada agente lleva SU color de carrocería, para distinguirlos de un vistazo. El estado va
   * aparte: visor, luz del pecho, antena y el halo del suelo. */
  var PINTURAS = ['#5E93B8', '#B8805E', '#8478B8', '#5EB087', '#B8698B', '#B8A75E',
                  '#86B85E', '#B85E5E', '#5EB8AE', '#9AA096'];
  var COLOR = { trabajando: '#7FB83A', espera: '#5E8C3A', tarde: '#D08A3A', error: '#C94F3A', mano: '#8D9683' };

  function figura(b) { figuraEn(b, b.x, b.y, 0); }

  /* El robot, puesto donde se diga y a la altura que se diga: dentro de la casa va al ras del
   * suelo, y en la torre va sobre la planta que le toque. */
  function figuraEn(b, bx, by, zb) {
    var c = COLOR[b.estado] || COLOR.mano;
    var pin = b.pintura || PINTURAS[0];
    var sel = elegido && elegido.id === b.id;
    var p0 = P(bx, by, zb);
    var trab = b.estado === 'trabajando';
    var fase = (b.id.charCodeAt(0) || 0) * 0.7;
    var z = zb + 0.10 + Math.sin(t * (trab ? .10 : .045) + fase) * (trab ? .07 : .04);
    var x = bx, y = by, yF = y + .22, e = escala(y);

    // Contacto con el suelo, y el halo de su estado
    g.save();
    g.translate(p0.x, p0.y);
    g.transform(F / (YCAM - y), 0, F * (x - XCAM) / ((YCAM - y) * (YCAM - y)),
                F * (ZCAM - zb) / ((YCAM - y) * (YCAM - y)), 0, 0);
    var gr = g.createRadialGradient(0, 0, .08, 0, 0, 1.25);
    gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = trab ? .4 : .2;
    g.beginPath(); g.arc(0, 0, 1.25, 0, Math.PI * 2); g.fillStyle = gr; g.fill();
    g.globalAlpha = .3;
    g.beginPath(); g.arc(0, 0, .42, 0, Math.PI * 2); g.fillStyle = '#2A2218'; g.fill();
    g.globalAlpha = 1;
    if (sel) {
      g.beginPath(); g.arc(0, 0, 1.45, 0, Math.PI * 2);
      g.strokeStyle = c; g.lineWidth = .09; g.stroke();
    }
    g.restore();

    caja(x - .20, y - .12, .13, .3, .42, z, pin);                 // pierna izquierda
    caja(x + .07, y - .12, .13, .3, .42, z, pin);                 // pierna derecha
    caja(x - .40, y - .08, .12, .24, .5, z + .5, pin);            // hombro izquierdo
    caja(x + .28, y - .08, .12, .24, .5, z + .5, pin);            // hombro derecho
    caja(x - .28, y - .14, .56, .36, .66, z + .42, pin);          // torso
    quadY(x - .09, x + .09, yF, z + .62, z + .9, c);              // luz del pecho
    caja(x - .21, y - .12, .42, .32, .44, z + 1.12, pin);         // cabeza
    quadY(x - .16, x + .16, yF, z + 1.24, z + 1.46, c);           // visor

    var a1 = P(x, yF, z + 1.58), a2 = P(x, yF, z + 1.92);
    g.beginPath(); g.moveTo(a1.x, a1.y); g.lineTo(a2.x, a2.y);
    g.strokeStyle = tono(pin, 2); g.lineWidth = Math.max(1.2, .05 * e); g.stroke();
    g.beginPath(); g.arc(a2.x, a2.y, (trab ? .13 : .1) * e, 0, Math.PI * 2);
    g.fillStyle = c; g.fill();
    if (trab) {
      g.globalAlpha = .3 + Math.sin(t * .18 + fase) * .22;
      g.beginPath(); g.arc(a2.x, a2.y, .27 * e, 0, Math.PI * 2);
      g.fillStyle = c; g.fill(); g.globalAlpha = 1;
    }

    // Su nombre, siempre, para saber quién es cada uno
    g.font = (sel ? '600 ' : '500 ') + Math.max(9, Math.min(12, .42 * e)).toFixed(1) +
             'px Inter, Arial, sans-serif';
    g.textAlign = 'center';
    g.fillStyle = 'rgba(255,252,245,0.85)';
    g.fillText(b.corto, p0.x + 1, p0.y + 15);
    g.fillStyle = sel ? '#1E2418' : tono(pin, 2);
    g.fillText(b.corto, p0.x, p0.y + 14);
    g.textAlign = 'start';
  }

  function etiqueta(texto, x, y, z, fuerte) {
    var p = P(x, y, z);
    g.font = (fuerte ? '500 ' : '400 ') + '12px Inter, Arial, sans-serif';
    var an = g.measureText(texto).width + 18;
    g.beginPath();
    var h = 21, rx = p.x - an / 2, ry = p.y - h / 2, r = 6;
    g.moveTo(rx + r, ry);
    g.arcTo(rx + an, ry, rx + an, ry + h, r);
    g.arcTo(rx + an, ry + h, rx, ry + h, r);
    g.arcTo(rx, ry + h, rx, ry, r);
    g.arcTo(rx, ry, rx + an, ry, r);
    g.closePath();
    g.fillStyle = fuerte ? 'rgba(36,50,26,0.92)' : 'rgba(255,253,247,0.9)';
    g.fill();
    g.strokeStyle = fuerte ? '#7FA048' : 'rgba(60,52,40,0.25)';
    g.lineWidth = 1; g.stroke();
    g.fillStyle = fuerte ? '#E6F2CC' : '#3A352C';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(texto, p.x, p.y);
    g.textAlign = 'start'; g.textBaseline = 'alphabetic';
  }

  /* Qué estancia hay en un punto del lienzo: se deshace la perspectiva y se mira en qué
   * rectángulo del suelo cae. */
  function salaEn(px, py) {
    for (var k = 0; k < 4; k++) {
      var p = sueloEn(px, py + k * 12);
      if (!p) continue;
      for (var i = 0; i < SALAS.length; i++) {
        var s = SALAS[i];
        if (p.x >= s.x && p.x <= s.x + s.w && p.y >= s.y && p.y <= s.y + s.d) return s;
      }
    }
    return null;
  }
  function agenteDe(s) {
    for (var i = 0; i < bichos.length; i++) if (bichos[i].sala === s) return bichos[i];
    return null;
  }

  /* El suelo de una estancia: madera con sus lamas y sus testas, que en perspectiva se juntan
   * según se alejan. Es lo que más hace que parezca una casa de verdad. */
  function piso(s, color) {
    var pf = perfSala(s), bor = [], ip;
    for (ip = 0; ip < pf.length; ip++) bor.push(P(pf[ip][0], pf[ip][1], 0));
    cara(bor, tono(color, 0));
    /* Las lamas se recortan contra el borde redondo: si no, asomarían por las esquinas. */
    g.save();
    g.beginPath();
    g.moveTo(bor[0].x, bor[0].y);
    for (ip = 1; ip < bor.length; ip++) g.lineTo(bor[ip].x, bor[ip].y);
    g.closePath();
    g.clip();
    g.beginPath();
    for (var yy = s.y + .4; yy < s.y + s.d - .05; yy += .4) {
      var a = P(s.x, yy, .004), b2 = P(s.x + s.w, yy, .004);
      g.moveTo(a.x, a.y); g.lineTo(b2.x, b2.y);
    }
    var fila = 0;
    for (var yl = s.y; yl < s.y + s.d - .2; yl += .4, fila++) {
      for (var xx = s.x + .7 + (fila % 3) * .8; xx < s.x + s.w - .2; xx += 2.4) {
        var c1 = P(xx, yl, .004), c2 = P(xx, Math.min(yl + .4, s.y + s.d), .004);
        g.moveTo(c1.x, c1.y); g.lineTo(c2.x, c2.y);
      }
    }
    g.strokeStyle = 'rgba(92,66,38,0.22)'; g.lineWidth = 1; g.stroke();
    g.restore();
  }

  /* El perfil de una estancia. Todo lo de dentro (suelo, pared, rincón) sale de aquí, así que
   * cambiando este radio cambia el carácter de TODAS las salas de una vez. */
  function perfSala(s, mete) {
    var rx = s.w / 2, ry = s.d / 2, m = mete || 0;
    var rad = Math.min(rx, ry) * .36;
    return perfRect(s.x + rx, s.y + ry, rx - m, ry - m, Math.max(rad - m, .06), 0, 5);
  }
  function frenteSala(s) {    // de aquí hacia la cámara no hay pared
    return s.y + s.d - Math.min(s.w, s.d) * .36 * .55;
  }

  /* La pared de una estancia: en U, con las esquinas redondeadas y su canto arriba. */
  function muroSala(s, h, col) {
    var ex = perfSala(s), inn = perfSala(s, .22), lim = frenteSala(s);
    var N = ex.length, i, area = 0;
    for (i = 0; i < N; i++) {
      var q = ex[(i + 1) % N];
      area += ex[i][0] * q[1] - q[0] * ex[i][1];
    }
    var sg = area > 0 ? 1 : -1;
    for (i = 0; i < N; i++) {
      var a = ex[i], b = ex[(i + 1) % N], my = (a[1] + b[1]) / 2;
      if (my > lim) continue;
      var mx = (a[0] + b[0]) / 2;
      var nx = (b[1] - a[1]) * sg, ny = -(b[0] - a[0]) * sg;
      var L = Math.sqrt(nx * nx + ny * ny) || 1; nx /= L; ny /= L;
      var ai = inn[i], bi = inn[(i + 1) % N];
      if (nx * (XCAM - mx) + ny * (YCAM - my) > 0)
        cara([P(a[0], a[1], h), P(b[0], b[1], h), P(b[0], b[1], 0), P(a[0], a[1], 0)],
             tonoN(col, nx, 0));
      else
        cara([P(ai[0], ai[1], h), P(bi[0], bi[1], h), P(bi[0], bi[1], 0), P(ai[0], ai[1], 0)],
             tonoN(col, -nx, -.18));
      cara([P(a[0], a[1], h), P(b[0], b[1], h), P(bi[0], bi[1], h), P(ai[0], ai[1], h)],
           tonoN(col, 0, 1));
    }
  }

  /* Oscurecer el rincón donde la pared se junta con el suelo: sin esto todo flota. */
  function rincon(s) {
    var gr = 'rgba(58,44,28,0.18)';
    var a1 = perfSala(s, .22), a2 = perfSala(s, .56), lim = frenteSala(s);
    var N = a1.length;
    for (var i = 0; i < N; i++) {
      var p1 = a1[i], q1 = a1[(i + 1) % N];
      if ((p1[1] + q1[1]) / 2 > lim) continue;
      var p2 = a2[i], q2 = a2[(i + 1) % N];
      cara([P(p1[0], p1[1], .006), P(q1[0], q1[1], .006),
            P(q2[0], q2[1], .006), P(p2[0], p2[1], .006)], gr);
    }
  }

  function plataformaCentro() {
    var cx = CENTRO.x + CENTRO.w / 2, cy = CENTRO.y + CENTRO.d / 2, d = YCAM - cy;
    var p = P(cx, cy, 0);
    g.save();
    g.translate(p.x, p.y);
    g.transform(F / d, 0, F * (cx - XCAM) / (d * d), F * ZCAM / (d * d), 0, 0);
    var gr = g.createRadialGradient(0, 0, .3, 0, 0, 4.4);
    gr.addColorStop(0, 'rgba(150,190,100,0.35)');
    gr.addColorStop(1, 'rgba(150,190,100,0)');
    g.beginPath(); g.arc(0, 0, 4.4, 0, Math.PI * 2); g.fillStyle = gr; g.fill();
    g.strokeStyle = 'rgba(110,150,70,0.8)'; g.lineWidth = .09;
    g.beginPath(); g.arc(0, 0, 3.1, 0, Math.PI * 2); g.stroke();
    g.lineWidth = .13; g.lineCap = 'round';
    g.beginPath(); g.arc(0, 0, 3.7, t * .01, t * .01 + Math.PI * .7); g.stroke();
    g.restore();
  }

  var LOGO = new Image(), logoOk = false;
  LOGO.onload = function () { logoOk = true; };
  LOGO.src = 'logo.png';

  function logoCentro() {
    if (!logoOk) return;
    var cx = CENTRO.x + CENTRO.w / 2, cy = CENTRO.y + CENTRO.d / 2;
    var p = P(cx, cy, 0);
    var alt = 0.95 + Math.sin(t * .03) * .08;
    var c2 = P(cx, cy, alt), e = escala(cy);
    var an = 2.4 * e, al = an * (LOGO.height / LOGO.width);
    g.globalAlpha = .1; g.fillStyle = '#9CC46A';
    g.beginPath();
    g.moveTo(c2.x - an * .36, c2.y + al * .45);
    g.lineTo(c2.x + an * .36, c2.y + al * .45);
    g.lineTo(p.x + 1.4 * e, p.y); g.lineTo(p.x - 1.4 * e, p.y);
    g.closePath(); g.fill();
    var gl = g.createRadialGradient(c2.x, c2.y, 6, c2.x, c2.y, an * .62);
    gl.addColorStop(0, 'rgba(255,255,245,0.55)');
    gl.addColorStop(1, 'rgba(255,255,245,0)');
    g.globalAlpha = 1; g.fillStyle = gl;
    g.beginPath(); g.arc(c2.x, c2.y, an * .62, 0, Math.PI * 2); g.fill();
    g.drawImage(LOGO, c2.x - an / 2, c2.y - al / 2, an, al);
  }

  /* El cielo del fondo. Por la mañana sale el amanecer, que es lo que pidió Eric.
   * En "auto" va con la hora de verdad del reloj; los botones de abajo lo fuerzan. */
  var CIELOS = {
    amanecer:  { a:'#162049', b:'#5B4578', c:'#CE7A52', d:'#FBD29A',
                 sol:'#FFEBC2', sx:.70, sy:54, estrellas:.2, luz:'#FFD9A4',
                 mar1:'#44587A', mar2:'#1E3049', espuma:'#F4E8D4',
                 arena:'#D6BC93', hierba1:'#6E8F4E', hierba2:'#4A6834' },
    dia:       { a:'#3573A0', b:'#6FAACB', c:'#A9D2E0', d:'#E2EFEA',
                 sol:'#FFFCEC', sx:.76, sy:20, estrellas:0, luz:'#FFF6E2',
                 mar1:'#3690AE', mar2:'#155A77', espuma:'#FBFDFB',
                 arena:'#E6D3AC', hierba1:'#78A057', hierba2:'#4E7137' },
    atardecer: { a:'#17162E', b:'#593260', c:'#C4603F', d:'#F7B16A',
                 sol:'#FFC98C', sx:.26, sy:56, estrellas:.32, luz:'#FFC187',
                 mar1:'#463C61', mar2:'#1E1F36', espuma:'#E8D2BE',
                 arena:'#BC9871', hierba1:'#5A6B46', hierba2:'#3C492F' },
    noche:     { a:'#060912', b:'#0C1326', c:'#141F31', d:'#22304A',
                 sol:'#DCE7F5', sx:.80, sy:22, estrellas:1, luz:'#B4C8E4',
                 mar1:'#1A2A42', mar2:'#09111D', espuma:'#92A6BE',
                 arena:'#56596A', hierba1:'#2A3A2A', hierba2:'#1A251C' }
  };
  var MOMENTO = 'auto';
  function momentoReal() {
    var h = new Date().getHours();
    if (h >= 6 && h < 10) return 'amanecer';
    if (h >= 10 && h < 19) return 'dia';
    if (h >= 19 && h < 22) return 'atardecer';
    return 'noche';
  }
  function cieloAhora() { return CIELOS[MOMENTO === 'auto' ? momentoReal() : MOMENTO] || CIELOS.amanecer; }

  var ESTRELLAS = [];
  for (var _e = 0; _e < 90; _e++) {
    ESTRELLAS.push({ x: Math.random() * ANCHO, y: Math.random() * (HOR - 6),
                     r: Math.random() * 1.2 + .4, p: Math.random() * 6.28 });
  }

  /* La orilla NO SE MUEVE: es una línea fija. Lo único que se mueve es el agua. */
  var ORILLA_PTS = [], _orillaHecha = -1;
  function hazOrilla() {
    if (_orillaHecha === ORILLA) return;
    ORILLA_PTS.length = 0;
    for (var o = 0; o <= ANCHO; o += 8) {
      ORILLA_PTS.push([o, ORILLA + Math.sin(o * .012) * 4 + Math.sin(o * .031) * 1.8]);
    }
    _orillaHecha = ORILLA;
  }

  function fondo() {
    hazOrilla();
    var C2 = cieloAhora();
    var noche = MOMENTO === 'noche' || (MOMENTO === 'auto' && momentoReal() === 'noche');

    var grad = g.createLinearGradient(0, 0, 0, HOR);
    grad.addColorStop(0, C2.a); grad.addColorStop(.45, C2.b);
    grad.addColorStop(.78, C2.c); grad.addColorStop(1, C2.d);
    g.fillStyle = grad; g.fillRect(0, 0, ANCHO, HOR);

    if (C2.estrellas) {
      ESTRELLAS.forEach(function (s) {
        g.globalAlpha = C2.estrellas * (.35 + Math.sin(t * .02 + s.p) * .3);
        g.beginPath(); g.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        g.fillStyle = '#FFFFFF'; g.fill();
      });
      g.globalAlpha = 1;
    }

    var sx = C2.sx * ANCHO, sy = C2.sy;
    g.save();
    g.beginPath(); g.rect(0, 0, ANCHO, HOR); g.clip();
    var halo = g.createRadialGradient(sx, sy, 4, sx, sy, 230);
    halo.addColorStop(0, C2.sol); halo.addColorStop(.1, C2.sol);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = .5; g.beginPath(); g.arc(sx, sy, 230, 0, Math.PI * 2);
    g.fillStyle = halo; g.fill(); g.globalAlpha = 1;
    g.beginPath(); g.arc(sx, sy, noche ? 14 : 22, 0, Math.PI * 2);
    g.fillStyle = C2.sol; g.fill();
    g.restore();

    var mar = g.createLinearGradient(0, HOR, 0, ORILLA + 10);
    mar.addColorStop(0, C2.mar1); mar.addColorStop(1, C2.mar2);
    g.fillStyle = mar; g.fillRect(0, HOR, ANCHO, ORILLA + 14 - HOR);

    var rf = g.createLinearGradient(0, HOR, 0, ORILLA);
    rf.addColorStop(0, C2.sol); rf.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = noche ? .18 : .3; g.fillStyle = rf;
    g.beginPath();
    g.moveTo(sx - 13, HOR); g.lineTo(sx + 13, HOR);
    g.lineTo(sx + 48, ORILLA + 6); g.lineTo(sx - 48, ORILLA + 6);
    g.closePath(); g.fill(); g.globalAlpha = 1;

    g.strokeStyle = C2.espuma;
    for (var o1 = 0; o1 < 6; o1++) {
      var yy = HOR + 6 + o1 * ((ORILLA - HOR - 6) / 6);
      var des = (t * (.22 + o1 * .07)) % 150;
      g.globalAlpha = .09 + o1 * .024;
      g.lineWidth = .9 + o1 * .22;
      g.beginPath();
      for (var xx = -150 + des; xx < ANCHO + 150; xx += 150) {
        g.moveTo(xx, yy); g.lineTo(xx + 58 + o1 * 5, yy);
      }
      g.stroke();
    }
    g.globalAlpha = 1;

    g.fillStyle = C2.arena;
    g.beginPath(); g.moveTo(0, ALTO);
    ORILLA_PTS.forEach(function (q) { g.lineTo(q[0], q[1]); });
    g.lineTo(ANCHO, ALTO); g.closePath(); g.fill();

    g.strokeStyle = C2.espuma; g.globalAlpha = .8; g.lineWidth = 2.5;
    g.beginPath();
    ORILLA_PTS.forEach(function (q, i) { if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); });
    g.stroke();
    g.globalAlpha = .3; g.lineWidth = 7; g.stroke();
    g.globalAlpha = 1;

    var ch = g.createLinearGradient(0, ORILLA + 26, 0, ALTO);
    ch.addColorStop(0, C2.hierba1); ch.addColorStop(1, C2.hierba2);
    g.fillStyle = ch;
    g.beginPath(); g.moveTo(0, ALTO);
    ORILLA_PTS.forEach(function (q) { g.lineTo(q[0], q[1] + 28); });
    g.lineTo(ANCHO, ALTO); g.closePath(); g.fill();
  }

  function pintarCasa() {
    MOM_AHORA = MOMENTO === 'auto' ? momentoReal() : MOMENTO;   // una vez por fotograma
    fondo();
    var LUZV = cieloAhora().luz;

    // La sombra que tira la casa entera sobre el césped
    for (var sb = 3; sb >= 1; sb--) {
      var e = sb * .2;
      g.globalAlpha = .1;
      cara([P(-.8 - e + 2, -.8 - e + 1.2, -.65), P(32.8 + e + 2, -.8 - e + 1.2, -.65),
            P(32.8 + e + 2, 24.8 + e + 1.2, -.65), P(-.8 - e + 2, 24.8 + e + 1.2, -.65)], '#2A2218');
    }
    g.globalAlpha = 1;

    // La parcela, con las esquinas redondeadas como las casas de fuera
    volumen(perfRect(16, 12, 16.8, 12.8, 3.8, 0, 8), -.65, .65, C.zocalo);
    var plt = perfRect(16, 12, 16, 12, 3, 0, 8), plc = [];
    for (var ipl = 0; ipl < plt.length; ipl++) plc.push(P(plt[ipl][0], plt[ipl][1], 0));
    cara(plc, tono('#D9D2C2', 0));

    // Los suelos de madera de cada estancia
    SALAS.forEach(function (s) { piso(s, s.suelo); });

    // La fachada de atrás, con sus ventanas
    caja(3, 0, 26, .5, 3.2, 0, C.fachada);
    for (var vx = 4.1; vx < 28; vx += 2.6) {
      quadY(vx, vx + 1.5, .5, 1.05, 2.55, 'rgba(50,46,38,0.55)');
      quadY(vx + .09, vx + 1.41, .5, 1.14, 2.46, LUZV);
    }

    // SOMBRAS: todo lo que tiene alto tira la suya sobre el suelo, antes de pintar nada encima
    echaSombra(3, 0, 26, .5, 3.2);
    SALAS.forEach(function (s) {
      if (s.id !== '__centro') {
        echaSombra(s.x, s.y, s.w, .22, .8);
        echaSombra(s.x, s.y, .22, s.d, .8);
        echaSombra(s.x + s.w - .22, s.y, .22, s.d, .8);
      }
      (MUEBLES[s.id] || []).forEach(function (m) {
        echaSombra(s.x + m[1], s.y + m[2], m[3], m[4], ALTO_MUEBLE[m[0]] || 0);
      });
    });
    bichos.forEach(function (b) { echaSombra(b.x - .3, b.y - .2, .6, .42, 1.9); });
    pintaSombras();

    // El rincón oscuro donde la pared toca el suelo
    SALAS.forEach(function (s) { if (s.id !== '__centro') rincon(s); });

    // Estancia señalada
    SALAS.forEach(function (s) {
      if (salaElegida !== s && sobre !== s) return;
      cara([P(s.x, s.y, .008), P(s.x + s.w, s.y, .008), P(s.x + s.w, s.y + s.d, .008), P(s.x, s.y + s.d, .008)],
           salaElegida === s ? 'rgba(150,190,100,0.26)' : 'rgba(150,190,100,0.14)');
    });

    // Hilos del centro de mando a cada estancia
    var cx = CENTRO.x + CENTRO.w / 2, cy = CENTRO.y + CENTRO.d / 2;
    g.setLineDash([7, 7]); g.lineDashOffset = -t * .7;
    SALAS.forEach(function (s) {
      if (s.id === '__centro') return;
      var a = P(cx, cy, .06), b2 = P(s.x + s.w / 2, s.y + s.d / 2, .06);
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b2.x, b2.y);
      g.strokeStyle = 'rgba(110,150,70,0.45)'; g.lineWidth = 1.4; g.stroke();
    });
    g.setLineDash([]);

    plataformaCentro();

    /* De atrás hacia delante: lo que está más cerca de la cámara se pinta el último.
     * El centro de mando NO lleva paredes, para que se vea el logo. */
    var cosas = [];
    SALAS.forEach(function (s) {
      if (s.id !== '__centro') {
        cosas.push({ z: s.y - .5, f: function () {
          muroSala(s, .8, C.pared);
        } });
      }
      (MUEBLES[s.id] || []).forEach(function (m) {
        cosas.push({ z: s.y + m[2] + m[4] / 2, f: function () { mueble(s, m); } });
      });
    });
    bichos.forEach(function (b) { cosas.push({ z: b.y + .4, f: function () { figura(b); } }); });
    cosas.sort(function (a, b) { return a.z - b.z; });
    cosas.forEach(function (c) { c.f(); });

    logoCentro();

    SALAS.forEach(function (s) {
      var fuerte = salaElegida === s || sobre === s || s.id === '__centro';
      etiqueta(s.nombre, s.x + s.w / 2, s.y + s.d - .3, .35, fuerte);
    });
  }

  /* ==================== EYGHT WORLD ============================= *
   * EYGHT es la holding y de ella cuelgan OCHO EMPRESAS, una por parcela. Se ve EN CÍRCULO: las
   * ocho casas en un anillo y un camino de cada puerta a la plaza, con la bola del mundo en
   * medio. Se pulsa una casa para ver la empresa y otra vez para entrar dentro.
   * Hoy hay tres empresas de verdad; las otras cinco casas están a oscuras A PROPÓSITO: no me
   * invento empresas que no existen. Dar de alta una es rellenar su línea en EMPRESAS[].
   * (Hubo otras dos formas: una torre de ocho plantas, descartada el 21-11-2026, y un pueblo de
   * parcelas con mansiones, borrado el 22-11-2026 cuando Eric se quedó con el círculo.) */
  var EMPRESAS = [
    { id:'eyght',   planta:0, nombre:'EYGHT',               lema:'La holding',
      color:'#B9CE8D', sede:true },
    { id:'ktorce',  planta:1, nombre:'KTORCE',              lema:'Key Contract · mobiliario de hostelería',
      color:'#8FA862', dentro:true },
    /* EL OFICIO DE FUTUREY LO DIJO ERIC (20-12-2026, noche): *"compra y venta de inmuebles"*.
     * Antes ponia "Compraventa de mobiliario", que me invente yo rellenando el hueco, y lo paro
     * el: *"futurey no es mobiliario, cuidado"*. Estuvo vacio hasta que contesto, que es como
     * tenia que estar: un lema vacio no molesta a nadie y uno falso se lee como verdad.
     * NO ES LO MISMO QUE LA PLANTA 4: "Patrimonial / Inmuebles e inversiones del grupo" es un
     * ROL provisional, un sitio guardado sin empresa todavia. Futurey existe y esto es suyo. */
    { id:'futurey', planta:2, nombre:'Futurey Líder Homes', lema:'Compra y venta de inmuebles',
      color:'#6E97B4', ocupada:true },
    { id:'lanette', planta:3, nombre:'Lanette Horta',       lema:'Heladería',
      color:'#D89A64', ocupada:true },
    /* Tres destinos decididos por Eric el 22-11-2026. Los NOMBRES son provisionales (el rol,
     * no una marca): no se inventan nombres de empresa. Cuando Eric diga los de verdad, se
     * cambian en la pestaña Empresas de la hoja y el panel los coge solo. */
    { id:'p4', planta:4, nombre:'Patrimonial',  lema:'Inmuebles e inversiones del grupo',
      color:'#A98B4F', ocupada:true },
    { id:'p5', planta:5, nombre:'Inversión',    lema:'Estudio de mercado y cartera',
      color:'#4A7A8C', ocupada:true },
    { id:'p6', planta:6, nombre:'Tapicería',    lema:'Tapizados a medida',
      color:'#B4654A', ocupada:true },
    /* Provisional, dicho así por Eric el 23-11-2026: "quizás es una carpintería, ponlo así y
     * ya veremos luego". Con ésta, las ocho parcelas tienen destino. */
    { id:'p7', planta:7, nombre:'Carpintería', lema:'Madera a medida',
      color:'#8B6B43', ocupada:true },
    /* La fundación, ARRIBA DEL TODO: parcela 8, a 270 grados, la del fondo. Lo pidió Eric el
     * 23-11-2026 sabiendo que es la que peor se ve desde la cámara; presidiendo el círculo. */
    { id:'p8', planta:8, nombre:'8infinit8', lema:'Fundación',
      color:'#D9B96A', ocupada:true }
  ];

  var VISTA = 'conjunto', EMPRESA = null, sobreEmp = null, TRANS = null, EMPRESA_VISTA = null;

  /* EL NOMBRE QUE VA SOBRE LA CASA. Sólo la primera palabra: encima de un tejado no cabe
   * "Futurey Líder Homes" sin comerse la casa de al lado, y el nombre largo ya sale en la ficha
   * de la derecha al pulsarla. Eric lo pidió así el 23-11-2026. En su sitio irá el logo de cada
   * empresa cuando los tenga. */
  function nombreCorto_(E) {
    if (E.corto) return E.corto;
    return String(E.nombre || '').split(' ')[0];
  }

  function estadoEmpresa(E) {
    if (E.sede) return { color: '#B9CE8D', texto: 'Sede de la holding' };
    if (!E.dentro && !E.ocupada) return { color: '#6E7468', texto: 'Planta libre' };
    if (!E.dentro) return { color: '#9AA096', texto: 'Sin agentes todavía' };
    var mal = 0, trab = 0;
    bichos.forEach(function (b) {
      if (b.estado === 'error' || b.estado === 'tarde') mal++;
      if (b.estado === 'trabajando') trab++;
    });
    if (!bichos.length) return { color: '#9AA096', texto: 'Sin datos' };
    if (mal) return { color: COLOR.error, texto: mal + (mal === 1 ? ' agente con problema' : ' agentes con problema') };
    if (trab) return { color: COLOR.trabajando, texto: trab + (trab === 1 ? ' agente trabajando' : ' agentes trabajando') };
    return { color: COLOR.espera, texto: bichos.length + ' agentes, todo en orden' };
  }

  /* Un árbol. Lo usan las dos formas. */
  function arbol(x, y) {
    caja(x - .3, y - .3, .6, .6, 3.4, 0, '#7A5E42');
    var e = escala(y), c = P(x, y, 3.8);
    g.beginPath(); g.arc(c.x, c.y - 1.5 * e, 2.1 * e, 0, Math.PI * 2);
    g.fillStyle = tono('#4A6E36', 3); g.fill();
    g.beginPath(); g.arc(c.x - 1.1 * e, c.y - 2.7 * e, 1.5 * e, 0, Math.PI * 2);
    g.fillStyle = tono('#5E8A42', 0); g.fill();
    g.beginPath(); g.arc(c.x + 1 * e, c.y - 2.3 * e, 1.25 * e, 0, Math.PI * 2);
    g.fillStyle = tono('#55803C', 1); g.fill();
  }

  /* ---------------------------------------------------------- LA FORMA EN CÍRCULO
   * Como una ciudad radial: EYGHT en el centro, las ocho casas repartidas EN CÍRCULO DE VERDAD
   * (no en elipse) y un camino desde cada puerta hasta la plaza. El TERRENO también es redondo,
   * una finca circular levantada sobre el césped, con su seto alrededor y una sola entrada.
   * POR QUÉ CÍRCULO Y NO ELIPSE: con elipse, repartir a ángulos iguales deja a las casas a
   * distancias distintas, y repartirlas a distancias iguales las deja emparejadas de dos en dos.
   * En un círculo, ángulos iguales SON distancias iguales: las ocho como las horas de un reloj,
   * una abajo, una arriba, una a cada lado y cuatro en diagonal.
   * LO QUE CUESTA: un círculo que llenase el ancho del cuadro se saldría por abajo, porque en
   * perspectiva el fondo se come la altura. Así que la finca es redonda y queda césped a los
   * lados. Es lo honesto: un círculo de verdad no da más de sí en este encuadre.
   *   r  = el anillo donde están las casas.   rt = el borde de la finca. */
  var CIRCULO = { x: 50, y: 32, r: 39, rt: 52, plaza: 16, entrada: 67.5 };
  var CAM_CIRCULO = [50, 200, 94, 1180, 500, -274, 120, 197];

  /* Las ocho, como un reloj: la primera abajo del todo (la más cercana y la que mejor se ve, por
   * eso le toca a KTORCE) y las demás cada 45 grados. */
  var SITIOS = (function () {
    var C2 = CIRCULO, ORDEN = ['ktorce', 'lanette', 'p5', 'p7', 'p8', 'p6', 'p4', 'futurey'];
    var mapa = {};
    for (var k = 0; k < 8; k++) {
      var a = (90 + k * 45) * Math.PI / 180;
      mapa[ORDEN[k]] = { x: C2.x + Math.cos(a) * C2.r, y: C2.y + Math.sin(a) * C2.r, a: a };
    }
    return mapa;
  })();
  function sitioCirculo(id) { return SITIOS[id]; }
  /* ------------------------------------------- EL SÍMBOLO DE EYGHT WORLD
   * El trazo del logo de verdad (el SVG de Eric), pasado a dos polilíneas y guardado en
   * u,v: u va de -0,5 a 0,5 (ancho) y v de 0 (abajo) a 1 (arriba). El símbolo mide
   * 764 x 321, así que es 2,38 veces más ancho que alto, y de ahí sale LOGO_RATIO. */
  var LOGO_RATIO = 764 / 321;
  var LOGO_EYGHT = [
    [-0.5,0.5182, -0.4985,0.4527, -0.4932,0.3826, -0.4777,0.2809, -0.4657,0.2295, -0.4538,0.189, -0.4418,0.1558, -0.4197,0.1075, -0.4025,0.0789, -0.3802,0.0504, -0.3578,0.0291, -0.3344,0.0135, -0.2987,0.0005, -0.2629,0.0005, -0.2299,0.0104, -0.2057,0.0228, -0.1763,0.0446, -0.1481,0.0722, -0.1224,0.1038, -0.0785,0.175, -0.034,0.2736, 0.0059,0.3884, 0.0428,0.5202, 0.0794,0.6776, 0.1233,0.891, 0.1579,0.8453, 0.1974,0.811, 0.2371,0.7923, 0.2792,0.7882, 0.3218,0.798, 0.3589,0.8203, 0.3988,0.8608, 0.4287,0.905, 0.454,0.8302, 0.4736,0.7414, 0.4852,0.6474, 0.4889,0.5488, 0.4841,0.4413, 0.471,0.3411, 0.45,0.2492, 0.4367,0.2066, 0.4206,0.1651, 0.401,0.1251, 0.3837,0.0971, 0.3641,0.0717, 0.3425,0.0504, 0.298,0.0255, 0.2585,0.0213, 0.2175,0.0348, 0.1782,0.066, 0.149,0.1033, 0.1139,0.1661, 0.1363,0.1168, 0.1667,0.0696, 0.2027,0.0322, 0.2343,0.013, 0.2611,0.0062, 0.3041,0.0104, 0.3362,0.026, 0.3698,0.0566, 0.3946,0.0883, 0.413,0.1199, 0.4394,0.1797, 0.4522,0.217, 0.4668,0.2695, 0.4788,0.325, 0.4878,0.3801, 0.4959,0.4585, 0.4985,0.5104, 0.4983,0.5976, 0.4945,0.6573, 0.4878,0.7175, 0.4788,0.771, 0.4642,0.8339, 0.4431,0.8993, 0.4306,0.9283, 0.4271,0.9278, 0.3901,0.8702, 0.353,0.8323, 0.3109,0.8074, 0.274,0.7991, 0.233,0.8043, 0.1948,0.823, 0.1566,0.8567, 0.1222,0.9029, 0.0705,0.6604, 0.0351,0.5161, -0.0017,0.391, -0.0404,0.2845, -0.0857,0.1879, -0.1283,0.122, -0.1745,0.0722, -0.1987,0.0535, -0.228,0.0374, -0.2557,0.0286, -0.2814,0.0265, -0.3113,0.0312, -0.3322,0.0405, -0.3589,0.0597, -0.3824,0.0846, -0.3983,0.1069, -0.4212,0.149, -0.4413,0.1983, -0.454,0.2393, -0.4675,0.2965, -0.4764,0.3484, -0.4832,0.4055, -0.4869,0.459, -0.4878,0.5343, -0.4856,0.5846, -0.4806,0.6371, -0.4773,0.6542, -0.0951,0.6542, -0.0938,0.6604, -0.1012,0.6999, -0.1182,0.7741, -0.1377,0.8333, -0.163,0.8899, -0.188,0.9309, -0.2147,0.9626, -0.2411,0.9839, -0.2674,0.9964, -0.3019,1, -0.3244,0.9932, -0.3551,0.9745, -0.3774,0.9533, -0.4016,0.9216, -0.4315,0.8681, -0.4544,0.811, -0.466,0.7741, -0.4804,0.715, -0.4895,0.6615, -0.4961,0.6018],
    [-0.4764,0.6677, -0.4634,0.7342, -0.445,0.7975, -0.4278,0.8421, -0.4084,0.8816, -0.3844,0.919, -0.3565,0.9502, -0.3233,0.9725, -0.2976,0.9792, -0.2666,0.9782, -0.2393,0.9657, -0.2099,0.9413, -0.1804,0.904, -0.1558,0.8603, -0.1305,0.7996, -0.1102,0.7305, -0.0997,0.6802, -0.0982,0.6636, -0.4758,0.6636]
  ];

  /* El trazo, puesto en un plano vertical a la distancia yy. */
  function trazoLogo(cx, yy, z0, alto) {
    var ancho = alto * LOGO_RATIO, s, i, q, pts;
    g.beginPath();
    for (s = 0; s < LOGO_EYGHT.length; s++) {
      pts = LOGO_EYGHT[s];
      for (i = 0; i < pts.length; i += 2) {
        q = P(cx + pts[i] * ancho, yy, z0 + pts[i + 1] * alto);
        if (i === 0) g.moveTo(q.x, q.y); else g.lineTo(q.x, q.y);
      }
      g.closePath();
    }
  }

  /* LA ESCULTURA. Dos decisiones que conviene no deshacer sin saber por qué están:
   * EL VOLUMEN SON CAPAS. El mismo trazo se dibuja siete veces, cada una un poco más cerca de
   * la cámara (de yy-0,22 a yy+0,22), de oscuro a claro. La pila ES el grosor. Un canto de
   * verdad serían cientos de caras por una diferencia que a esta distancia no se ve.
   * EL stroke NO SOBRA. El logo es un trazo FINO: unos 3 px de 321 de alto, que a esta escala
   * es un alambre de 5 cm, invisible. El stroke lo engorda a los 22 cm de una varilla de acero.
   * De noche la capa de delante se enciende, como las tiras de luz de las casas. */
  function esculturaEyght(cx, cy, zBase, alto) {
    var CAPAS = 4, GRUESO = .8, noche = MOM_AHORA === 'noche';
    // El símbolo, en verde: lo pidió Eric y se despega de la madera de la bola
    /* MADERA DE ROBLE, como las casas y como el logo de KTORCE. Roble medio tirando a oscuro:
     * tiene que recortar contra el planeta, que es claro, y contra el césped. De noche no se
     * pone verde como antes sino ámbar, que es madera iluminada y no madera encendida. */
    var base = noche ? '#5E3F1E' : '#7A5226', c, t, yy, col;
    g.save();
    g.lineJoin = 'round'; g.lineCap = 'round';
    for (c = 0; c < CAPAS; c++) {
      t = c / (CAPAS - 1);
      yy = cy - GRUESO / 2 + GRUESO * t;
      col = (c === CAPAS - 1)
        ? (noche ? '#D9A96B' : tonoN(base, 0, .55))
        : tonoN(base, 0, -.4 + .55 * t);
      trazoLogo(cx, yy, zBase, alto);
      g.fillStyle = col; g.fill('evenodd');
      // 14 cm de varilla: más gordo y los huecos del trazo se cierran y queda una mancha
      g.strokeStyle = col; g.lineWidth = .14 * escala(yy);
      g.stroke();
    }
    g.restore();
    // Sin sombra propia: es un trazo en el aire, y echaSombra lo convertía en un manchón ovalado
  }


  /* ------------------------------------------------- LA BOLA DEL MUNDO
   * Eric: "quiero que vaya metido dentro de una bola del mundo, al ser world". El símbolo va
   * DENTRO de una esfera de varillas, como un globo terráqueo con su eje tumbado.
   * CÓMO SE HACE SIN MOTOR 3D: cada paralelo y cada meridiano es un círculo en el espacio. Se
   * muestrea en puntos, se inclina el globo 20 grados y se proyecta con P(), igual que todo lo
   * demás. Salen elipses solas, por la perspectiva; no hay que calcularlas.
   * EL ORDEN ES LO QUE HACE QUE EL LOGO ESTÉ DENTRO Y NO PEGADO ENCIMA: en este mundo, y menor
   * es más lejos, así que un punto con y < centro va DETRÁS. Las varillas se parten en tramos
   * según de qué lado caen, y se pinta: primero las de atrás, luego el símbolo, luego las de
   * delante. Las de delante le cruzan por encima y es eso lo que lo mete dentro de la bola. */
  var GLOBO_INC = 20 * Math.PI / 180;

  function ptGlobo(cx, cy, zc, R, lat, lon) {
    var la = lat * Math.PI / 180, lo = lon * Math.PI / 180;
    var x = R * Math.cos(la) * Math.cos(lo),
        y = R * Math.cos(la) * Math.sin(lo),
        z = R * Math.sin(la);
    var c = Math.cos(GLOBO_INC), si = Math.sin(GLOBO_INC);
    return [cx + x * c + z * si, cy + y, zc - x * si + z * c];
  }
  /* Tumba el lápiz sobre el suelo en el punto (x,y): a partir de aquí se dibuja en metros del
   * mundo (u hacia +x, v hacia +y) y sale ya en perspectiva. Hay que cerrar con g.restore(). */
  function alSuelo(x, y) {
    var pt = P(x, y, 0), d = YCAM - y;
    g.save();
    g.translate(pt.x, pt.y);
    g.transform(F / d, 0, F * (x - XCAM) / (d * d), F * ZCAM / (d * d), 0, 0);
  }

  /* EYGHT WORLD escrito en el césped, en media luna. Eric lo pidió así el 22-11-2026.
   * LETRA A LETRA, no de una vez: cada una se planta en su punto del arco y se gira para seguir
   * la curva. El giro es el de la tangente: en el ángulo a, la dirección de avance del texto es
   * (sin a, -cos a), así que la letra rota atan2(-cos a, sin a). En el centro del arco (a = 90
   * grados) eso da cero, que es como tiene que estar la letra de en medio: recta.
   * El arco va por delante de la plaza, a 27 m del centro: la plaza acaba en 16 y el paseo de
   * las casas empieza en 33, así que ahí sólo hay césped. */
  function rotuloArco(cx, cy, r, texto, alturaLetra, color) {
    /* La separación entre letras. Con 0,95 el rótulo ocupaba 81 grados del anillo y se quedaba
     * corto; Eric lo quiere abriendo más rotonda. Con 1,45 ocupa 113, de los 33 a los 147
     * grados. NO SE PUEDE SUBIR MUCHO MÁS: los árboles del anillo de 26 m están a 22,5 y a
     * 157,5 grados, y a partir de ahí empezarían a comerse las letras de los extremos (que es
     * justo lo que pasó en la v42 y obligó a quitar dos). */
    var paso = alturaLetra * 1.45 / r;                // separación angular entre letras
    var a0 = Math.PI / 2 + (texto.length - 1) / 2 * paso;
    g.save();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (var i = 0; i < texto.length; i++) {
      var ch = texto.charAt(i);
      if (ch === ' ') continue;
      var a = a0 - i * paso;
      var x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      alSuelo(x, y);
      g.rotate(Math.atan2(-Math.cos(a), Math.sin(a)));
      /* El tipo se pide en metros y se escala a mano: dentro de alSuelo, una unidad ES un
       * metro, así que una fuente de 1 px escalada por la altura deja la letra a su medida. */
      g.font = '600 1px Inter, Arial, sans-serif';
      g.scale(alturaLetra, alturaLetra);
      g.fillStyle = color;
      g.fillText(ch, 0, 0);
      g.restore();
    }
    g.restore();
    g.textAlign = 'start'; g.textBaseline = 'alphabetic';
  }

  /* ------------------------------------------------------------ LA TIERRA
   * Eric pasó un dibujo: el símbolo sobre un planeta con sus continentes y un aro de madera
   * alrededor. La bola deja de ser de alambre y pasa a ser la Tierra DE VERDAD, girando.
   * LOS CONTINENTES van a brocha gorda, en lat/lon: lo justo para reconocerlos cuando pasan.
   * No es cartografía, es un emblema. Cada uno es un polígono cerrado de pares [lat, lon]. */
  /* LA TIERRA, DE VERDAD. Contornos de Natural Earth (ne_110m_land, dominio público), el juego
   * de datos de referencia a escala 1:110M. Bajados, simplificados con Douglas-Peucker a 1,1
   * grados y filtrados los anillos de menos de 8 grados cuadrados, que a este tamaño serían un
   * píxel: quedan 39 masas de tierra y 623 puntos.
   * Van en pares LAT, LON (el GeoJSON viene al revés, lon primero: ojo si se regenera).
   * SE USAN EN DOS SITIOS, la bola y la fuente del suelo: un dato, no dos copias.
   * El script que los genera está en Automatización/logo_eyght/continentes.js, junto al
   * geojson original; si hace falta más o menos detalle, se cambia la tolerancia y se pega.
   * La Antártida entra en la bola pero NO en la fuente: el mapa del suelo corta a 60 grados
   * sur y ella no llega, así que se descarta sola. */
  var CONTINENTES = [
[77.0,107.0, 75.8,114.1, 74.2,109.4, 73.6,127.0, 70.8,131.3, 71.5,139.9, 72.8,140.5, 69.4,160.9, 69.4,178.6, 69.0,180.0, 65.0,180.0, 64.6,177.4, 62.6,179.5, 59.9,170.3, 59.9,163.5, 54.9,162.1, 51.0,156.8, 56.8,155.9, 62.6,164.5, 60.5,160.1, 61.4,156.7, 59.1,155.0, 59.0,142.2, 54.7,135.1, 54.2,139.9, 52.2,141.4, 46.3,138.2, 39.8,127.5, 35.1,129.1, 34.4,126.5, 39.6,125.3, 38.9,121.1, 40.9,121.6, 39.2,118.0, 37.4,118.9, 37.5,122.4, 34.9,119.2, 31.7,121.9, 28.2,121.7, 22.8,115.9, 20.3,110.4, 21.7,108.5, 19.8,105.9, 13.4,109.3, 8.6,105.2, 13.4,100.1, 9.2,99.2, 5.5,103.0, 1.3,104.2, 2.8,101.4, 7.8,98.3, 16.9,97.2, 16.0,94.2, 22.8,91.4, 21.5,87.0, 15.9,80.3, 10.4,79.9, 8.0,77.5, 21.4,72.6, 20.9,70.5, 25.4,66.4, 25.7,57.4, 30.0,48.0, 24.0,51.8, 26.4,56.4, 22.3,59.8, 17.2,55.3, 12.6,43.5, 16.8,42.6, 29.5,34.9, 27.6,33.9, 29.9,32.4, 18.6,37.5, 11.7,42.7, 10.4,44.6, 12.0,51.1, 9.2,50.6, 2.9,46.6, -2.6,40.3, -5.9,38.7, -14.7,40.8, -19.8,34.8, -24.1,35.5, -25.7,32.6, -28.8,32.2, -32.8,28.2, -34.1,18.4, -21.7,13.9, -16.7,11.6, -10.7,13.7, -1.1,8.8, 3.7,9.4, 6.3,4.3, 4.8,-9.0, 12.2,-16.6, 21.9,-17.0, 35.8,-5.9, 37.4,9.5, 36.9,11.1, 33.8,10.3, 30.3,19.1, 32.8,21.5, 31.0,33.8, 36.7,36.2, 36.7,27.6, 39.5,26.2, 42.0,33.5, 42.0,41.7, 45.2,36.7, 47.3,39.1, 46.3,35.0, 45.1,36.3, 44.4,33.9, 46.6,30.7, 42.6,27.7, 41.1,28.8, 40.3,22.6, 37.7,24.0, 36.4,22.5, 41.7,19.5, 45.7,13.1, 44.1,12.6, 40.2,18.5, 40.4,16.9, 38.0,16.1, 44.4,8.9, 43.1,3.1, 36.7,-2.1, 36.9,-8.9, 43.0,-9.4, 44.0,-1.4, 46.0,-1.2, 48.7,-4.6, 53.5,8.1, 57.1,8.5, 57.7,10.6, 55.5,9.7, 54.0,10.9, 54.4,19.7, 57.4,21.6, 57.0,24.1, 59.2,23.3, 60.0,29.1, 60.7,21.3, 63.2,21.5, 65.1,25.4, 65.7,22.2, 62.7,17.8, 61.3,17.1, 60.1,18.8, 56.1,15.9, 55.4,12.9, 59.5,10.4, 58.6,5.7, 62.0,5.0, 67.8,14.8, 71.0,24.5, 67.9,40.3, 66.3,40.0, 66.6,33.2, 63.8,37.0, 65.1,37.2, 66.1,43.9, 68.6,43.5, 68.3,46.3, 66.7,46.3, 68.9,53.7, 68.3,59.9, 69.9,60.6, 68.1,68.5, 71.0,66.7, 72.8,72.6, 68.4,73.7, 66.2,72.4, 67.8,75.1, 71.4,73.1, 72.8,74.7, 71.2,76.4, 71.8,81.5, 73.6,80.5, 75.1,87.2],
    [-64.2,-58.6, -68.0,-65.7, -70.7,-61.8, -73.7,-60.8, -76.6,-70.6, -76.7,-77.2, -77.9,-73.7, -79.2,-78.0, -83.2,-58.2, -80.3,-28.5, -79.5,-35.6, -78.1,-35.3, -75.1,-17.5, -70.9,-6.9, -70.5,27.1, -68.5,33.9, -69.8,38.6, -65.8,54.5, -68.0,61.4, -67.9,68.9, -71.9,67.9, -72.3,69.9, -66.2,88.0, -66.9,117.4, -65.3,135.1, -67.0,137.5, -66.9,145.5, -71.4,170.5, -73.7,169.3, -76.2,163.6, -78.8,167.0, -79.2,161.8, -80.9,159.8, -84.7,180.0, -90.0,180.0, -90.0,-180.0, -84.1,-179.1, -85.0,-143.1, -83.7,-153.6, -82.0,-152.9, -81.1,-156.8, -80.3,-146.4, -79.1,-155.3, -76.9,-158.4, -73.7,-113.9, -75.3,-100.6, -72.6,-103.7, -73.9,-74.9, -72.5,-67.4, -67.3,-67.7],
    [69.5,-90.5, 67.2,-87.4, 69.9,-85.5, 69.7,-82.6, 67.6,-81.3, 62.0,-93.2, 58.9,-94.7, 57.1,-92.3, 55.1,-82.3, 51.2,-79.9, 52.6,-78.6, 54.7,-79.8, 56.5,-76.5, 58.8,-78.5, 62.3,-78.1, 62.4,-73.8, 61.1,-69.6, 58.2,-67.6, 60.3,-64.6, 52.1,-55.7, 50.2,-60.0, 50.2,-66.4, 46.8,-71.1, 49.2,-65.1, 46.2,-64.5, 45.9,-59.8, 43.5,-65.4, 44.5,-66.2, 45.3,-64.4, 45.1,-67.1, 43.0,-70.7, 41.6,-70.0, 39.5,-75.5, 37.2,-75.9, 39.2,-76.3, 35.6,-75.7, 31.4,-81.3, 25.2,-80.4, 30.1,-84.1, 28.3,-96.6, 22.4,-97.9, 19.3,-96.3, 18.7,-92.0, 21.0,-90.3, 21.5,-87.1, 15.9,-88.9, 15.3,-83.4, 11.1,-83.8, 8.8,-81.4, 8.6,-76.8, 12.4,-71.8, 9.1,-71.7, 12.2,-69.9, 10.6,-68.2, 10.7,-61.9, 6.0,-57.1, 4.2,-51.3, -0.1,-50.4, -2.9,-40.0, -5.1,-35.6, -7.3,-34.7, -13.1,-38.7, -21.9,-40.9, -24.9,-47.6, -34.4,-53.8, -33.9,-58.4, -36.9,-56.8, -41.1,-65.1, -42.6,-63.5, -45.6,-67.3, -47.2,-65.6, -50.7,-69.1, -52.3,-68.2, -53.9,-71.4, -51.6,-75.3, -46.9,-74.1, -46.6,-75.6, -42.4,-72.7, -43.2,-74.3, -19.8,-70.2, -14.6,-76.0, -6.1,-81.3, -2.7,-79.8, -1.1,-80.9, 3.8,-77.1, 8.3,-78.2, 7.2,-80.9, 9.9,-85.7, 13.3,-87.5, 18.3,-103.5, 31.6,-113.9, 30.2,-114.7, 23.4,-109.4, 24.7,-112.2, 33.0,-117.3, 34.6,-120.6, 40.3,-124.4, 48.2,-124.7, 47.1,-122.6, 49.0,-122.8, 50.8,-127.4, 58.1,-134.1, 60.9,-147.1, 59.2,-151.7, 61.3,-150.6, 56.0,-158.4, 54.4,-164.8, 58.9,-157.0, 58.7,-162.0, 61.5,-166.1, 64.8,-160.8, 65.7,-168.1, 66.1,-161.7, 68.4,-166.8, 71.4,-156.6, 68.9,-136.5, 70.5,-128.1, 67.4,-108.9, 68.8,-106.2, 67.3,-96.1, 69.1,-94.2, 70.1,-96.5, 71.9,-95.2],
    [-13.8,143.6, -26.1,153.1, -31.6,152.9, -37.8,149.4, -39.0,146.3, -38.0,140.6, -34.4,138.2, -35.3,136.8, -32.9,137.8, -34.9,136.0, -31.5,131.3, -35.0,116.6, -34.2,115.0, -28.5,114.6, -26.1,113.3, -21.8,114.1, -19.7,120.9, -14.2,125.7, -15.0,129.6, -11.1,132.4, -11.9,136.5, -15.0,135.5, -17.7,140.2, -11.0,142.1],
    [83.5,-27.1, 82.7,-20.8, 82.0,-31.4, 81.3,-12.2, 80.2,-20.0, 80.1,-17.7, 78.8,-19.7, 77.0,-18.5, 76.6,-21.7, 74.3,-19.4, 72.3,-24.8, 70.7,-21.8, 71.4,-25.5, 70.2,-26.4, 70.1,-22.3, 65.5,-39.8, 60.1,-43.4, 60.9,-46.3, 61.4,-49.2, 66.1,-53.7, 69.9,-50.9, 69.6,-54.7, 70.6,-51.4, 71.7,-55.8, 72.6,-54.7, 74.7,-57.3, 76.1,-68.5, 77.0,-71.4, 77.4,-66.8, 78.4,-73.2, 82.0,-60.3],
    [73.2,-86.6, 71.6,-72.2, 70.1,-67.9, 69.2,-67.0, 68.7,-68.8, 66.9,-61.9, 65.0,-63.9, 66.3,-68.0, 63.4,-64.7, 63.7,-68.8, 61.9,-66.2, 64.6,-78.6, 65.5,-74.0, 67.7,-72.9, 70.2,-79.0, 70.4,-88.7, 72.2,-90.2],
    [83.1,-68.5, 82.4,-61.9, 79.3,-76.9, 78.5,-75.4, 77.2,-79.8, 76.8,-77.9, 76.5,-89.5, 77.9,-88.3, 77.5,-85.0, 78.4,-88.0, 79.3,-85.1, 80.3,-86.9, 80.5,-81.8, 81.9,-91.6],
    [-1.2,134.1, -3.4,135.5, -1.7,138.3, -3.9,144.6, -10.3,150.8, -7.6,144.7, -9.3,142.6, -8.4,137.6, -5.4,137.9, -4.1,133.0, -2.8,132.0, -2.2,133.7, -0.9,130.5],
    [1.8,117.9, 0.9,119.0, -4.1,114.9, -2.9,110.2, 0.4,109.0, 1.7,110.4, 6.9,116.7, 5.4,119.2],
    [73.1,-114.2, 71.7,-108.2, 73.1,-108.4, 72.7,-105.4, 69.6,-101.1, 69.1,-107.1, 69.2,-116.1, 70.0,-117.3, 70.4,-112.4, 71.6,-119.4],
    [-13.6,50.1, -24.9,47.1, -25.0,44.0, -21.3,43.4, -16.2,44.4, -12.0,49.2],
    [-5.9,105.8, -4.2,102.6, 5.0,95.4, 5.2,97.5, 0.1,103.8, -3.1,106.1],
    [58.6,-3.0, 56.0,-3.1, 52.7,1.7, 51.3,1.4, 50.2,-5.8, 51.4,-3.4, 52.0,-5.3, 54.0,-2.9, 56.8,-6.1],
    [37.1,141.0, 35.1,140.3, 33.5,135.8, 33.9,131.0, 31.0,130.7, 33.3,129.4, 38.2,139.4, 41.2,140.3, 40.0,141.9],
    [70.7,57.5, 72.0,51.5, 75.1,55.6, 76.3,61.2, 76.5,68.9, 74.3,58.5, 72.4,55.4],
    [66.6,-175.0, 66.0,-169.9, 64.3,-173.0, 65.4,-176.2, 65.0,-180.0, 69.0,-180.0],
    [66.5,-14.5, 65.1,-13.6, 63.5,-18.7, 64.0,-22.8, 64.9,-24.0, 65.1,-22.2, 66.3,-23.7],
    [-78.0,-45.2, -80.0,-43.3, -80.2,-54.0],
    [71.4,-120.5, 71.9,-125.9, 73.7,-123.9, 74.3,-124.9, 74.4,-121.5, 73.5,-115.5],
    [79.7,-87.0, 78.2,-90.8, 79.7,-96.1, 81.3,-92.4],
    [77.1,-94.7, 74.7,-80.5, 74.8,-92.4, 76.8,-97.1],
    [79.7,18.3, 79.0,21.5, 76.8,17.1, 78.0,13.2, 79.7,10.4],
    [-40.9,173.0, -41.3,174.2, -43.9,173.1, -46.6,168.4, -45.1,167.0],
    [1.4,125.2, 0.2,120.2, -1.4,120.9, -0.6,123.3, -1.9,121.5, -5.3,123.2, -4.6,121.5, -2.6,121.0, -5.4,119.4, 0.6,120.0],
    [50.7,-56.1, 48.7,-53.1, 46.7,-53.1, 47.8,-54.2, 47.6,-59.3],
    [76.2,-108.2, 75.0,-106.3, 75.0,-116.3, 75.2,-117.7, 76.5,-115.4],
    [78.9,99.9, 80.3,91.2, 81.3,95.9],
    [-36.2,174.6, -37.7,178.5, -41.4,175.1, -34.5,172.6],
    [-71.0,-68.5, -72.5,-71.1, -72.1,-75.0, -71.3,-73.9, -68.9,-70.3],
    [-53.9,-67.8, -54.7,-65.0, -55.6,-68.1, -54.0,-73.3, -52.8,-74.7, -54.1,-71.1, -52.5,-69.3],
    [-6.8,108.6, -8.4,115.7, -8.1,110.6, -6.9,105.4],
    [50.7,143.6, 46.1,143.5, 46.0,142.1, 49.6,142.1, 54.2,142.2],
    [22.8,-79.7, 20.3,-74.2, 19.9,-77.8, 21.6,-79.3, 21.9,-85.0],
    [44.2,143.9, 43.3,145.5, 41.6,140.0, 45.6,142.0],
    [18.5,121.3, 13.0,123.3, 15.0,120.1],
    [52.3,-6.8, 51.8,-10.0, 55.1,-7.6, 54.6,-5.7],
    [73.8,-100.4, 73.5,-97.1, 71.7,-96.7, 71.3,-98.4, 72.5,-102.5],
    [75.6,145.1, 75.3,137.0],
    [8.4,126.4, 5.6,125.4, 7.5,122.8, 9.8,125.4]
  ];

  /* UNA VUELTA CADA 48 SEGUNDOS. Se saca del reloj, no de un contador propio: así da igual
   * cuántas veces se repinte o si la pestaña se queda parada un rato, el planeta siempre está
   * donde le toca. */
  function giroMundo() { return (Date.now() / 48000 * 360) % 360; }

  /* Un punto de la esfera, ya girado, y si se ve o no desde la cámara.
   * EL TRUCO DEL BORDE: un punto de la cara oculta no se puede dibujar donde cae, porque
   * saldría dentro del disco y haría formas imposibles. Se le quita su componente hacia la
   * cámara y se estira al radio: así se queda pegado al borde del planeta, que es justo lo que
   * se ve cuando un continente dobla la esquina. */
  function ptTierra(cx, cy, zc, R, lat, lon, vc) {
    var q = ptGlobo(cx, cy, zc, R, lat, lon);
    var px = q[0] - cx, py = q[1] - cy, pz = q[2] - zc;
    var d = px * vc[0] + py * vc[1] + pz * vc[2];
    if (d >= 0) return { p: q, visible: true };
    px -= d * vc[0]; py -= d * vc[1]; pz -= d * vc[2];
    var L = Math.sqrt(px * px + py * py + pz * pz) || 1;
    return { p: [cx + px / L * R, cy + py / L * R, zc + pz / L * R], visible: false };
  }

  /* La Tierra entera, con el símbolo por delante. zApoyo es donde se posa. */
  function globoEyght(cx, cy, zApoyo, R) {
    var noche = MOM_AHORA === 'noche';
    var zc = zApoyo + R;
    /* EL TAMAÑO DEL SÍMBOLO SALE DEL LOGO DE VERDAD, NO DE LO QUE QUEDE BIEN AQUÍ (17-12-2026).
       Eric: "en la bola del mundo del circulo, el logo de eyght la ey es mas pequeña en el logo
       que modificamos, actualizalo". Tenía razón y se mide, no se ajusta a ojo: en `orbe.js`,
       que es el logo bueno, la bola es `bolaDelMundo(R*0.46)` -radio- y el símbolo
       `simboloEyght(R*0.27)` -alto-. O sea que el símbolo mide **0,27/0,46 = 0,587 del radio de
       su bola**. Aquí estaba en 0,76, un 30% más grande, y por eso la "ey" cantaba. Si algún día
       se cambia el logo en orbe.js, estos dos números son los que hay que volver a dividir. */
    var alto = R * (0.27 / 0.46);        // el símbolo, en la misma proporción que el logo bueno
    var e = escala(cy), i, j;
    var cen = P(cx, cy, zc), rp = R * e;
    var gir = giroMundo();

    // Hacia dónde mira la cámara desde el centro de la bola: con eso se sabe qué cara se ve
    var vx = XCAM - cx, vy = YCAM - cy, vz = ZCAM - zc;
    var vl = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1;
    var vc = [vx / vl, vy / vl, vz / vl];

    // 1) El mar
    g.beginPath(); g.arc(cen.x, cen.y, rp, 0, Math.PI * 2);
    g.fillStyle = noche ? '#2C3B36' : tono('#E4EDDE', 0);
    g.fill();

    // 2) Los continentes, recortados al disco del planeta
    g.save();
    g.beginPath(); g.arc(cen.x, cen.y, rp, 0, Math.PI * 2); g.clip();
    g.fillStyle = noche ? '#4A6B4C' : tono('#A8C48E', 0);
    for (i = 0; i < CONTINENTES.length; i++) {
      var c = CONTINENTES[i], algo = false, pts = [];
      for (j = 0; j < c.length; j += 2) {
        var r2 = ptTierra(cx, cy, zc, R, c[j], c[j + 1] + gir, vc);
        if (r2.visible) algo = true;
        pts.push(r2.p);
      }
      if (!algo) continue;                        // está entero en la cara de atrás
      g.beginPath();
      for (j = 0; j < pts.length; j++) {
        var q2 = P(pts[j][0], pts[j][1], pts[j][2]);
        if (j === 0) g.moveTo(q2.x, q2.y); else g.lineTo(q2.x, q2.y);
      }
      g.closePath(); g.fill();
    }

    // 3) La retícula, girando con el planeta: poca y muy tenue, sólo para que se lea la esfera
    g.strokeStyle = noche ? 'rgba(215,232,176,0.25)' : 'rgba(255,255,255,0.4)';
    g.lineWidth = Math.max(.6, .07 * e);
    for (i = -60; i <= 60; i += 30) reticula(cx, cy, zc, R, vc, gir, i, null);
    for (i = 0; i < 180; i += 45) reticula(cx, cy, zc, R, vc, gir, null, i);
    g.restore();

    // 4) El bulto: un poco de sombra en el borde de abajo para que no parezca una pegatina
    var som = g.createRadialGradient(cen.x - rp * .3, cen.y - rp * .35, rp * .15,
                                     cen.x, cen.y, rp);
    som.addColorStop(0, 'rgba(255,255,255,0)');
    som.addColorStop(.72, 'rgba(40,46,34,0)');
    som.addColorStop(1, noche ? 'rgba(10,14,12,0.5)' : 'rgba(44,52,36,0.33)');
    g.beginPath(); g.arc(cen.x, cen.y, rp, 0, Math.PI * 2);
    g.fillStyle = som; g.fill();

    // 5) El aro de madera que lo rodea
    g.beginPath(); g.arc(cen.x, cen.y, rp + .13 * e, 0, Math.PI * 2);
    g.strokeStyle = noche ? tono('#6E5A3A', 0) : tono('#9A6B3F', 0);
    g.lineWidth = .3 * e; g.stroke();

    // 6) Y el símbolo, por delante del planeta
    esculturaEyght(cx, cy, zc - alto / 2, alto);
  }

  /* Un paralelo (lat fija) o un meridiano (lon fija), dibujado sólo por la cara que se ve. */
  function reticula(cx, cy, zc, R, vc, gir, lat, lon) {
    var t, r2, q2, sigo = false;
    g.beginPath();
    for (t = 0; t <= 360; t += 6) {
      r2 = (lat !== null) ? ptTierra(cx, cy, zc, R, lat, t + gir, vc)
                          : ptTierra(cx, cy, zc, R, t - 180, lon + gir, vc);
      if (!r2.visible) { sigo = false; continue; }
      q2 = P(r2.p[0], r2.p[1], r2.p[2]);
      if (sigo) g.lineTo(q2.x, q2.y); else { g.moveTo(q2.x, q2.y); sigo = true; }
    }
    g.stroke();
  }


  /* ------------------------------------------------- LAS CASAS DEL CÍRCULO
   * Aquí no hay cajas. Son volúmenes de REVOLUCIÓN: cilindros, cúpulas, bóvedas, rosquillas y
   * platillos. Las referencias son reales, no inventadas: la Chemosphere y la Elrod House de
   * John Lautner, la Sculptured House de Charles Deaton (la de "Sleeper"), las burbujas de Antti
   * Lovag y la Shell Villa de ARTechnic.
   *
   * CÓMO SE DIBUJA UNA CURVA EN ESTE MOTOR: se parte en trozos. Un cilindro es un anillo de
   * cuadriláteros; una cúpula, varios anillos apilados con el radio menguando. De cada trozo se
   * sabe HACIA DÓNDE MIRA (su normal), y con eso se hacen dos cosas: tirar el que da la espalda a
   * la cámara, y darle su luz exacta. Por eso las curvas salen sombreadas de verdad y no a
   * franjas: el tono va cambiando trozo a trozo según gira la superficie. */

  /* La misma luz de siempre (sol arriba, a la izquierda y por detrás), pero continua en vez de
   * en cuatro escalones: 0,72 - 0,14*nx + 0,28*nz. Con nx=-1 da 0,86 y con nz=1 da 1,00, o sea
   * exactamente los tonos que ya usaban las cajas. */
  var _cacheN = {}, _cacheNMom = '';
  function tonoN(base, nx, nz) {
    if (MOM_AHORA !== _cacheNMom) { _cacheN = {}; _cacheNMom = MOM_AHORA; }
    var k = .72 - .14 * nx + .28 * (nz || 0);
    k = k < .4 ? .4 : (k > 1.06 ? 1.06 : k);
    var id = base + '|' + Math.round(k * 60);
    var c = _cacheN[id];
    if (!c) c = _cacheN[id] = mezcla(base, k, TINTES[MOM_AHORA] || TINTES.dia);
    return c;
  }

  function perfCirculo(cx, cy, r, n) {
    var pts = [];
    for (var i = 0; i < (n || 24); i++) {
      var t = i / (n || 24) * Math.PI * 2;
      pts.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]);
    }
    return pts;
  }
  function perfCapsula(x, y, w, d, r, n) {
    n = n || 6;
    var pts = [], cx1 = x + r, cx2 = x + w - r, cy1 = y + r, cy2 = y + d - r, i, t;
    for (i = 0; i <= n; i++) { t = -Math.PI / 2 + i / n * Math.PI / 2; pts.push([cx2 + Math.cos(t) * r, cy1 + Math.sin(t) * r]); }
    for (i = 0; i <= n; i++) { t = i / n * Math.PI / 2; pts.push([cx2 + Math.cos(t) * r, cy2 + Math.sin(t) * r]); }
    for (i = 0; i <= n; i++) { t = Math.PI / 2 + i / n * Math.PI / 2; pts.push([cx1 + Math.cos(t) * r, cy2 + Math.sin(t) * r]); }
    for (i = 0; i <= n; i++) { t = Math.PI + i / n * Math.PI / 2; pts.push([cx1 + Math.cos(t) * r, cy1 + Math.sin(t) * r]); }
    return pts;
  }

  /* Extruye un perfil cerrado: los costados que miran a la cámara y la tapa. */
  function volumen(pts, z0, h, base, tapa) {
    var zt = z0 + h, N = pts.length, i, area = 0;
    for (i = 0; i < N; i++) {
      var b2 = pts[(i + 1) % N];
      area += pts[i][0] * b2[1] - b2[0] * pts[i][1];
    }
    var sg = area > 0 ? 1 : -1, caras = [];
    for (i = 0; i < N; i++) {
      var a = pts[i], b = pts[(i + 1) % N];
      var nx = (b[1] - a[1]) * sg, ny = -(b[0] - a[0]) * sg;
      var L = Math.sqrt(nx * nx + ny * ny) || 1; nx /= L; ny /= L;
      var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      var vx = XCAM - mx, vy = YCAM - my;
      if (nx * vx + ny * vy <= 0) continue;
      caras.push({ d: vx * vx + vy * vy, a: a, b: b, nx: nx });
    }
    caras.sort(function (p, q) { return q.d - p.d; });
    for (i = 0; i < caras.length; i++) {
      var c = caras[i];
      cara([P(c.a[0], c.a[1], zt), P(c.b[0], c.b[1], zt),
            P(c.b[0], c.b[1], z0), P(c.a[0], c.a[1], z0)], tonoN(base, c.nx, 0));
    }
    if (tapa !== false && ZCAM > zt) {
      var q = [];
      for (i = 0; i < N; i++) q.push(P(pts[i][0], pts[i][1], zt));
      cara(q, tonoN(base, 0, 1));
    }
  }

  /* Una banda de revolución: el trozo de superficie entre dos radios y dos alturas. Es la pieza
   * con la que se hacen cilindros, cúpulas y platillos. nzv dice cuánto se tumba. */
  function bandaRevol(cx, cy, r0, r1, z0, z1, base, n, nzv, haciaDentro) {
    n = n || 22;
    var caras = [], i;
    for (i = 0; i < n; i++) {
      var t0 = i / n * Math.PI * 2, t1 = (i + 1) / n * Math.PI * 2, tm = (t0 + t1) / 2;
      var nx = Math.cos(tm) * (haciaDentro ? -1 : 1), ny = Math.sin(tm) * (haciaDentro ? -1 : 1);
      var mx = cx + Math.cos(tm) * (r0 + r1) / 2, my = cy + Math.sin(tm) * (r0 + r1) / 2;
      var vx = XCAM - mx, vy = YCAM - my;
      if (nx * vx + ny * vy <= 0) continue;
      caras.push({ d: vx * vx + vy * vy, t0: t0, t1: t1, nx: nx });
    }
    caras.sort(function (p, q) { return q.d - p.d; });
    var co = nzv ? Math.sqrt(Math.max(0, 1 - nzv * nzv)) : 1;
    for (i = 0; i < caras.length; i++) {
      var c = caras[i];
      cara([P(cx + Math.cos(c.t0) * r1, cy + Math.sin(c.t0) * r1, z1),
            P(cx + Math.cos(c.t1) * r1, cy + Math.sin(c.t1) * r1, z1),
            P(cx + Math.cos(c.t1) * r0, cy + Math.sin(c.t1) * r0, z0),
            P(cx + Math.cos(c.t0) * r0, cy + Math.sin(c.t0) * r0, z0)],
           tonoN(base, c.nx * co, nzv || 0));
    }
  }
  function cilindro(cx, cy, r, z0, h, base, n, tapa) {
    bandaRevol(cx, cy, r, r, z0, z0 + h, base, n, 0);
    if (tapa !== false && ZCAM > z0 + h) {
      var q = [], nn = n || 22;
      for (var i = 0; i < nn; i++) {
        var t = i / nn * Math.PI * 2;
        q.push(P(cx + Math.cos(t) * r, cy + Math.sin(t) * r, z0 + h));
      }
      cara(q, tonoN(base, 0, 1));
    }
  }
  function cupula(cx, cy, r, z0, h, base, n, m) {
    m = m || 6;
    for (var k = 0; k < m; k++) {
      var a0 = k / m * Math.PI / 2, a1 = (k + 1) / m * Math.PI / 2;
      bandaRevol(cx, cy, r * Math.cos(a0), r * Math.cos(a1),
                 z0 + h * Math.sin(a0), z0 + h * Math.sin(a1), base, n, Math.sin((a0 + a1) / 2));
    }
  }
  /* Rosquilla: pared de fuera, pared de dentro y la corona de arriba. */
  function rosquilla(cx, cy, rOut, rIn, z0, h, base, n) {
    n = n || 26;
    bandaRevol(cx, cy, rIn, rIn, z0, z0 + h, base, n, 0, true);
    var i;
    if (ZCAM > z0 + h) {
      for (i = 0; i < n; i++) {
        var t0 = i / n * Math.PI * 2, t1 = (i + 1) / n * Math.PI * 2;
        cara([P(cx + Math.cos(t0) * rOut, cy + Math.sin(t0) * rOut, z0 + h),
              P(cx + Math.cos(t1) * rOut, cy + Math.sin(t1) * rOut, z0 + h),
              P(cx + Math.cos(t1) * rIn, cy + Math.sin(t1) * rIn, z0 + h),
              P(cx + Math.cos(t0) * rIn, cy + Math.sin(t0) * rIn, z0 + h)],
             tonoN(base, 0, 1));
      }
    }
    bandaRevol(cx, cy, rOut, rOut, z0, z0 + h, base, n, 0);
  }
  /* Bóveda: medio cilindro tumbado, con el eje a lo largo de x. */
  function boveda(x, y, w, d, z0, base, n) {
    n = n || 14;
    var r = d / 2, cy = y + r, caras = [];
    for (var i = 0; i < n; i++) {
      var t0 = Math.PI * i / n, t1 = Math.PI * (i + 1) / n, tm = (t0 + t1) / 2;
      var ny = -Math.cos(tm), nz = Math.sin(tm);
      var my = cy - Math.cos(tm) * r;
      if (ny * (YCAM - my) + nz * (ZCAM - z0 - r) <= 0) continue;
      caras.push({ d: Math.abs(YCAM - my), t0: t0, t1: t1, ny: ny, nz: nz });
    }
    caras.sort(function (p, q) { return q.d - p.d; });
    for (var k = 0; k < caras.length; k++) {
      var c = caras[k];
      var y0 = cy - Math.cos(c.t0) * r, zz0 = z0 + Math.sin(c.t0) * r;
      var y1 = cy - Math.cos(c.t1) * r, zz1 = z0 + Math.sin(c.t1) * r;
      cara([P(x, y0, zz0), P(x + w, y0, zz0), P(x + w, y1, zz1), P(x, y1, zz1)],
           tonoN(base, 0, c.nz * .9));
    }
    // El testero que se ve
    var lado = XCAM < x ? x : (XCAM > x + w ? x + w : null);
    if (lado !== null) {
      var q = [];
      for (var j = 0; j <= n; j++) {
        var t = Math.PI * j / n;
        q.push(P(lado, cy - Math.cos(t) * r, z0 + Math.sin(t) * r));
      }
      cara(q, tonoN(base, lado === x ? -1 : 1, 0));
    }
  }

  /* ------------------------------------------------- LAS CASAS DEL CÍRCULO
   * Eric pasó tres fotos y las tres dicen lo mismo, aunque parezcan distintas:
   *   - LOSAS CURVAS de canto grueso y morro redondeado, que vuelan por encima,
   *   - el CRISTAL METIDO HACIA DENTRO y en penumbra caliente, debajo de cada losa,
   *   - varias losas APILADAS Y DESPLAZADAS unas sobre otras,
   *   - y hierba encima.
   * O sea: una casa de estas no es una forma, es un MONTÓN DE LOSAS. Así que eso es lo que se
   * dibuja ahora, y las ocho salen del mismo juego cambiando perfiles y desplazamientos.
   *
   * EL PERFIL ES LO QUE LAS HACE ORGÁNICAS: en vez de un círculo, un radio que ondula
   * (r = 1 + k1·cos2t + k2·cos3t). Con k pequeñas salen guijarros, riñones y alas; con k=0, una
   * elipse limpia. Girándolo se cambia hacia dónde apunta el morro. */
  function perfOrg(cx, cy, rx, ry, giro, k1, k2, n) {
    n = n || 30;
    var pts = [];
    for (var i = 0; i < n; i++) {
      var t = i / n * Math.PI * 2;
      var r = 1 + (k1 || 0) * Math.cos(2 * t + (giro || 0)) + (k2 || 0) * Math.cos(3 * t + (giro || 0) * 1.7);
      pts.push([cx + Math.cos(t) * rx * r, cy + Math.sin(t) * ry * r]);
    }
    return pts;
  }
  /* Rectángulo de esquinas redondeadas. rx, ry: medios lados. rad: el radio de la esquina,
   * que es TODO el carácter de la casa: pequeño y es una caja, grande y es una pastilla.
   * nq: puntos por esquina. Recorre en el mismo sentido que perfOrg. */
  function perfRect(cx, cy, rx, ry, rad, giro, nq) {
    nq = nq || 7;
    rad = Math.min(rad, rx * .98, ry * .98);
    var esq = [[rx - rad, ry - rad, 0], [-rx + rad, ry - rad, Math.PI / 2],
               [-rx + rad, -ry + rad, Math.PI], [rx - rad, -ry + rad, -Math.PI / 2]];
    var loc = [], e, i;
    for (e = 0; e < 4; e++) {
      for (i = 0; i <= nq; i++) {
        var a = esq[e][2] + i / nq * (Math.PI / 2);
        loc.push([esq[e][0] + Math.cos(a) * rad, esq[e][1] + Math.sin(a) * rad]);
      }
    }
    var c = Math.cos(giro || 0), si = Math.sin(giro || 0), out = [];
    for (i = 0; i < loc.length; i++)
      out.push([cx + loc[i][0] * c - loc[i][1] * si, cy + loc[i][0] * si + loc[i][1] * c]);
    return out;
  }

  function gira(pts, cx, cy, a) {
    var c = Math.cos(a), s = Math.sin(a), q = [];
    for (var i = 0; i < pts.length; i++) {
      var dx = pts[i][0] - cx, dy = pts[i][1] - cy;
      q.push([cx + dx * c - dy * s, cy + dx * s + dy * c]);
    }
    return q;
  }
  function encoge(pts, f) {
    var cx = 0, cy = 0, i;
    for (i = 0; i < pts.length; i++) { cx += pts[i][0]; cy += pts[i][1]; }
    cx /= pts.length; cy /= pts.length;
    var q = [];
    for (i = 0; i < pts.length; i++) q.push([cx + (pts[i][0] - cx) * f, cy + (pts[i][1] - cy) * f]);
    return q;
  }
  /* Una losa: el canto grueso que se ve por fuera y la tapa, que puede ser de hierba. */
  function losa(pf, z0, gros, muro, verde) {
    volumen(pf, z0, gros, muro, false);
    var cap = [], i;
    for (i = 0; i < pf.length; i++) cap.push(P(pf[i][0], pf[i][1], z0 + gros));
    cara(cap, tono(verde ? '#7FA05C' : muro, 0));
    if (verde) {
      var bor = encoge(pf, .9), c2 = [];
      for (i = 0; i < bor.length; i++) c2.push(P(bor[i][0], bor[i][1], z0 + gros + .01));
      cara(c2, tono('#6B8F4C', 0));
    }
  }

  var FUTURO = {
    ktorce:  { w:17, d:13, muro:'#EDE0C6', acento:'#C9A227', niv:[
                 { rx:7.8, ry:5.4, h:2.8 },
                 { rx:6.4, ry:4.3, dx:-1.5, dy:-1.3, h:2.6 } ] },
    futurey: { w:18, d:13, muro:'#EFE5CE', acento:'#4FA3C4', niv:[
                 { rx:8.2, ry:4.4, h:2.7 },
                 { rx:7, ry:3.8, dx:.9, dy:-1.7, h:2.6 } ] },
    lanette: { w:14, d:11, muro:'#F0E2D0', acento:'#E06A4F', niv:[
                 { rx:6.6, ry:4.6, h:2.9 },
                 { rx:5.3, ry:3.5, dx:.5, dy:-1.2, h:2.5 } ] },
    p4:      { w:17, d:12, muro:'#E6DCC4', acento:'#A98B4F', voladizo:true, niv:[
                 { rx:6.6, ry:4.4, h:3 },
                 { rx:8.2, ry:2.9, dx:1.1, dy:1.4, h:2.9 } ] },
    p5:      { w:18, d:14, muro:'#EBE1C9', acento:'#4A7A8C', patio:true, niv:[
                 { rx:8.4, ry:5.6, h:3 },
                 { rx:6.4, ry:4.1, dx:-.9, dy:-1.5, h:2.5 } ] },
    p6:      { w:15, d:11, muro:'#F0E6D2', acento:'#B4654A', niv:[
                 { rx:6.8, ry:4.2, h:2.8 },
                 { rx:5.3, ry:3.2, dx:.7, dy:-1.1, h:2.4 } ] },
    p7:      { w:18, d:15, muro:'#E8DEC4', acento:'#8B6B43', niv:[
                 { rx:8.4, ry:5.6, h:2.6 },
                 { rx:6.8, ry:4.4, dx:-.6, dy:-1.8, h:2.5 } ] },
    p8:      { w:17, d:13, muro:'#E9E0CC', acento:'#D9B96A', voladizo:true, niv:[
                 { rx:6.8, ry:4.6, h:3.1 },
                 { rx:8.2, ry:2.9, dx:-1.1, dy:1.2, h:3 } ] }
  };
  function altoFuturo(M) {
    if (M._alto === undefined) {
      var z = .06;
      for (var i = 0; i < M.niv.length; i++) z += M.niv[i].h + .62;
      M._alto = z;
    }
    return M._alto;
  }

  /* ----------------------------------------------------- lo que hace que sea una CASA
   * Las formas de antes eran edificios del futuro, no casas: les faltaba la vida de alrededor.
   * Una casa se reconoce por lo que tiene DELANTE, no por su silueta: la terraza, las tumbonas,
   * la sombrilla, la pérgola, las macetas y el coche en la puerta. Todo a escala de persona,
   * que es lo que da la medida: una tumbona mide 2 m y eso le pone tamaño a la casa entera. */
  function tumbona(x, y, col) {
    caja(x, y, .75, 1.95, .14, .28, col || '#E8E2D4');
    caja(x, y, .75, .12, .5, .42, col || '#E8E2D4');
    caja(x + .06, y + .25, .1, .1, .28, 0, '#9A9A92');
    caja(x + .59, y + .25, .1, .1, .28, 0, '#9A9A92');
    caja(x + .06, y + 1.55, .1, .1, .28, 0, '#9A9A92');
    caja(x + .59, y + 1.55, .1, .1, .28, 0, '#9A9A92');
  }
  function sombrilla(x, y, col) {
    caja(x - .07, y - .07, .14, .14, 2.3, 0, '#9A9A92');
    alPlano(x, y, 2.3);
    g.beginPath(); g.arc(0, 0, 1.35, 0, Math.PI * 2);
    g.fillStyle = tonoN('#EDE7DA', 0, 1); g.fill();
    g.beginPath(); g.arc(0, 0, 1.35, 0, Math.PI * 2);
    g.strokeStyle = col || 'rgba(60,52,40,0.25)'; g.lineWidth = .12; g.stroke();
    g.restore();
  }
  function mesaFuera(x, y) {
    cilindro(x, y, .62, 0, .72, '#E4E0D6', 12);
    [[-1.15, 0], [1.15, 0], [0, -1.15], [0, 1.15]].forEach(function (q) {
      caja(x + q[0] - .24, y + q[1] - .24, .48, .48, .45, 0, '#6A665D');
      caja(x + q[0] - .24, y + q[1] + (q[1] >= 0 ? .14 : -.24), .48, .1, .42, .45, '#6A665D');
    });
  }
  function pergola(x, y, w, d, col) {
    [[x, y], [x + w - .18, y], [x, y + d - .18], [x + w - .18, y + d - .18]].forEach(function (q) {
      caja(q[0], q[1], .18, .18, 2.6, 0, '#D9D4C6');
    });
    caja(x - .15, y - .15, w + .3, .2, .16, 2.6, '#D9D4C6');
    caja(x - .15, y + d - .05, w + .3, .2, .16, 2.6, '#D9D4C6');
    for (var lx = x; lx < x + w; lx += .55) caja(lx, y, .18, d, .1, 2.76, '#DCD6C8');
    caja(x - .15, y + d - .05, w + .3, .2, .06, 2.76, col || '#CFC8B6');
  }
  function maceta(x, y, r) {
    cilindro(x, y, r, 0, r * 1.25, '#CFC8B6', 10);
    var c = P(x, y, r * 1.25), e = escala(y);
    g.beginPath(); g.arc(c.x, c.y - r * 1.1 * e, r * 1.5 * e, 0, Math.PI * 2);
    g.fillStyle = tono('#4F7A3A', 3); g.fill();
    g.beginPath(); g.arc(c.x - r * .7 * e, c.y - r * 1.9 * e, r * e, 0, Math.PI * 2);
    g.fillStyle = tono('#68964C', 0); g.fill();
  }
  function cocheEn(x, y, col) {
    caja(x, y, 4.3, 1.85, .62, .22, col || '#5E6A72');
    caja(x + 1, y + .12, 2.2, 1.6, .55, .84, '#2A3036');
    caja(x + 1.05, y + .18, 2.1, 1.5, .1, 1.39, col || '#5E6A72');
    [[.55, .05], [.55, 1.7], [3.3, .05], [3.3, 1.7]].forEach(function (q) {
      caja(x + q[0], y + q[1], .72, .22, .44, 0, '#1E2226');
    });
  }

  /* La vida de alrededor, siempre del lado de la cámara para que se vea. */
  function escenaCasa(E, cx, cy, M) {
    var libre = !E.dentro && !E.ocupada;
    var col = libre ? '#C6C6C0' : M.acento;
    var ty = cy + M.d * .34, tw = Math.min(M.w * .8, 11), tx = cx - tw / 2;
    // El solado de la terraza
    cara([P(tx, ty, .06), P(tx + tw, ty, .06), P(tx + tw, ty + 5.4, .06), P(tx, ty + 5.4, .06)],
         tono('#D9D2C2', 0));
    // Barandilla de cristal
    quadY(tx, tx + tw, ty + 5.4, .08, 1, libre ? 'rgba(134,124,110,0.3)' : 'rgba(216,196,162,0.4)');
    caja(tx, ty + 5.38, tw, .08, .08, 1, '#BFC4BC');
    // Pérgola a un lado y tumbonas al otro
    pergola(tx + .3, ty + .5, 3.6, 3.4, col);
    mesaFuera(tx + 2.1, ty + 2.2);
    tumbona(tx + tw - 3.5, ty + 2.2, '#E8E2D4');
    tumbona(tx + tw - 2.3, ty + 2.2, '#E8E2D4');
    sombrilla(tx + tw - 1, ty + 1.5, col);
    maceta(tx - .7, ty + 4.6, .5);
    maceta(tx + tw + .7, ty + 4.6, .5);
    // El coche, a la entrada
    // Sin coches: aquí no pegaban.
  }

  /* Una casa, losa a losa, de abajo arriba. Cada nivel es lo mismo: el cristal metido hacia
   * dentro y, encima, la losa que vuela y le hace de visera. Lo que cambia de una casa a otra son
   * los perfiles y cuánto se desplaza cada losa respecto a la de abajo. */
  function casaFuturista(E, x0, y0) {
    var M = FUTURO[E.id], libre = !E.dentro && !E.ocupada;
    var LUZV = cieloAhora().luz;
    var cal = libre ? '#6B5B48' : (MOM_AHORA === 'noche' ? '#E8BC80' : '#C99A5E');
    var cx = x0 + M.w / 2, cy = y0 + M.d / 2;
    var tira = libre ? '#6E7476' : M.acento;
    var n0 = M.niv[0];

    // La plataforma, a ras de suelo: marca la parcela sin levantar ningún bulto
    var mr = Math.min(n0.rx + 2.6, 10), mrd = Math.min(n0.ry + 2.6, 10);
    var mon = perfRect(cx, cy, mr, mrd, Math.min(mr, mrd) * .5, n0.g, 5), cm = [];
    for (var i0 = 0; i0 < mon.length; i0++) cm.push(P(mon[i0][0], mon[i0][1], .03));
    cara(cm, tono('#7FA05C', 0));
    var mon2 = encoge(mon, .93), cm2 = [];
    for (var i1 = 0; i1 < mon2.length; i1++) cm2.push(P(mon2[i1][0], mon2[i1][1], .04));
    cara(cm2, tono('#8FAE68', 0));

    var z = .06;
    for (var k = 0; k < M.niv.length; k++) {
      var n = M.niv[k];
      var rad = (n.r !== undefined) ? n.r : Math.min(n.rx, n.ry) * .55;
      var pf = perfRect(cx + (n.dx || 0), cy + (n.dy || 0), n.rx, n.ry, rad, n.g || 0, 7);
      // El cristal, metido hacia dentro y en penumbra caliente
      volumen(encoge(pf, .84), z, n.h, cal, false);
      // Un par de montantes, para que no sea un cristal liso
      var g1 = encoge(pf, .845);
      for (var m = 0; m < g1.length; m += 5) {
        var a1 = g1[m], b1 = g1[(m + 1) % g1.length];
        var nx = b1[1] - a1[1], ny = -(b1[0] - a1[0]);
        if (nx * (XCAM - a1[0]) + ny * (YCAM - a1[1]) <= 0) continue;
        cara([P(a1[0], a1[1], z + n.h - .08), P(b1[0], b1[1], z + n.h - .08),
              P(b1[0], b1[1], z + .06), P(a1[0], a1[1], z + .06)], 'rgba(40,46,50,0.5)');
      }
      // La losa que vuela por encima
      losa(pf, z + n.h, .62, M.muro, n.verde);
      // La tira de luz bajo el canto
      var tl = encoge(pf, .995), caras = [];
      for (var t2 = 0; t2 < tl.length; t2++) {
        var a2 = tl[t2], b2 = tl[(t2 + 1) % tl.length];
        var mx = (a2[0] + b2[0]) / 2, my = (a2[1] + b2[1]) / 2;
        var vx = b2[1] - a2[1], vy = -(b2[0] - a2[0]);
        if (vx * (XCAM - mx) + vy * (YCAM - my) <= 0) continue;
        cara([P(a2[0], a2[1], z + n.h + .06), P(b2[0], b2[1], z + n.h + .06),
              P(b2[0], b2[1], z + n.h - .02), P(a2[0], a2[1], z + n.h - .02)], tira);
      }
      z += n.h + .62;
    }

    // El patio de la casa anillo
    if (M.patio) {
      var pz = .3 + M.niv[0].h + .62;
      var hueco = perfRect(cx + 1.6, cy - .4, 2.6, 1.9, 1.1, 1.1, 5);
      volumen(hueco, .3, pz - .3, '#8FAA70', false);
      var hc = [];
      for (var h2 = 0; h2 < hueco.length; h2++) hc.push(P(hueco[h2][0], hueco[h2][1], .32));
      cara(hc, tono('#86A368', 0));
      caja(cx + 1.4, cy - .6, .5, .5, 2.4, .32, '#7A5E42');
      var ac = P(cx + 1.65, cy - .35, 2.8), ae = escala(cy);
      g.beginPath(); g.arc(ac.x, ac.y - 1.1 * ae, 1.7 * ae, 0, Math.PI * 2);
      g.fillStyle = tono('#4A6E36', 3); g.fill();
    }

    // Sin piscinas: al ras del suelo y pegadas a la casa quedaban mal.
    escenaCasa(E, cx, cy, M);
    pilotoFuturo(E, x0, y0, M.w, M.d, altoFuturo(M));
  }

  function pilotoFuturo(E, x, y, w, d, alto) {
    var st = estadoEmpresa(E);
    var pc = P(x + w / 2, y + d / 2, alto + 1.8), e = escala(y + d / 2);
    var gl = g.createRadialGradient(pc.x, pc.y, 1, pc.x, pc.y, .9 * e);
    gl.addColorStop(0, st.color); gl.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = (!E.dentro && !E.ocupada) ? .3 : .6; g.fillStyle = gl;
    g.beginPath(); g.arc(pc.x, pc.y, .9 * e, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 1; g.fillStyle = st.color;
    g.beginPath(); g.arc(pc.x, pc.y, .16 * e, 0, Math.PI * 2); g.fill();
  }

  /* Tumba el lápiz en un plano horizontal a la altura z, con el metro como unidad. */
  function alPlano(x, y, z) {
    var pt = P(x, y, z), d = YCAM - y;
    g.save();
    g.translate(pt.x, pt.y);
    g.transform(F / d, 0, F * (x - XCAM) / (d * d), F * (ZCAM - z) / (d * d), 0, 0);
  }

  /* Un aro de suelo en perspectiva, punto a punto: nada de aproximaciones, porque un aro de
   * 100 m no cabe en la aproximación lineal de un solo punto. */
  function aro(cx, cy, r, z) {
    var pts = [];
    for (var i = 0; i < 96; i++) {
      var a = i / 96 * Math.PI * 2;
      pts.push(P(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z || .02));
    }
    return pts;
  }
  function rellena(pts, col) {
    g.beginPath();
    for (var i = 0; i < pts.length; i++) { if (i) g.lineTo(pts[i].x, pts[i].y); else g.moveTo(pts[i].x, pts[i].y); }
    g.closePath(); g.fillStyle = col; g.fill();
  }

  /* La finca redonda: su canto (sólo la mitad de delante, que es la que se ve) y su tapa. */
  /* -------------------------------------------- LA FUENTE DEL MUNDO
   * Eric: "que sea una fuente de agua el mapa mundi del suelo, el agua del mapa que sea agua, y
   * el resto tierra o cesped". Así que el planisferio deja de ser un dibujo pintado y pasa a
   * ser una FUENTE DE VERDAD: el mar es una lámina de agua dentro de un vaso de piedra y los
   * continentes son islas de césped que sobresalen 14 cm por encima del agua.
   * LA PROYECCIÓN no cambia, sigue siendo la de la bandera de Naciones Unidas: azimutal polar,
   * polo norte en el centro (debajo del pedestal) y corte en los 60 grados sur.
   * POR QUÉ LOS CONTINENTES SON volumen() Y NO UN RELLENO: al tener altura, cada isla proyecta
   * su propio canto y se ve el escalón contra el agua. Pintados planos se leían como una mancha
   * de color; con 34 cm de bulto se leen como tierra.
   * Las coordenadas salen directas en METROS DEL MUNDO, no en el espacio de alSuelo: así se
   * pueden meter tal cual en volumen(), que es quien sabe levantar un polígono. */
  function fuenteMundo(cx, cy, r, rBola) {
    var LAT_BORDE = -60, i, j, k;
    var noche = MOM_AHORA === 'noche';
    var t = Date.now() / 1000;
    var Z_FONDO = .05, Z_AGUA = .2, H_TIERRA = .34;

    function pt(lat, lon) {
      var rr = (90 - lat) / (90 - LAT_BORDE) * r;
      var a = (lon + 90) * Math.PI / 180;          // Greenwich mirando a la cámara
      return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
    }
    function traza(pts, col, w) {
      g.beginPath();
      for (var q = 0; q < pts.length; q++) {
        if (q) g.lineTo(pts[q].x, pts[q].y); else g.moveTo(pts[q].x, pts[q].y);
      }
      g.closePath(); g.strokeStyle = col; g.lineWidth = w; g.stroke();
    }

    // 1) El vaso de piedra
    rosquilla(cx, cy, r + .75, r, 0, .38, '#CFC8B6', 48);
    // 2) El fondo, que se ve por transparencia donde no hay tierra
    rellena(aro(cx, cy, r, Z_FONDO), tono(noche ? '#16262E' : '#27505F', 0));
    // 3) El agua
    rellena(aro(cx, cy, r, Z_AGUA), noche ? 'rgba(42,86,104,0.72)' : 'rgba(78,142,166,0.62)');

    /* 4) LAS ONDAS. Tres anillos que salen del centro, crecen y se apagan. El reloj manda, como
     * en el giro del planeta: así da igual a qué ritmo se repinte. */
    var e = escala(cy);
    for (k = 0; k < 3; k++) {
      var fase = ((t * .16) + k / 3) % 1;
      traza(aro(cx, cy, Math.max(.4, fase * r), Z_AGUA + .005),
            'rgba(226,241,246,' + (.3 * (1 - fase)).toFixed(3) + ')', Math.max(.6, .07 * e));
    }

    /* 4 bis) EL REFLEJO DE LA BOLA. No es un espejo de verdad: el reflejo exacto de algo que
     * está a 7 m de alto caería fuera del estanque, muy abajo en pantalla. Lo que se hace es lo
     * que hace un pintor: una mancha que sale del pie de la bola HACIA LA CÁMARA, estrechándose
     * y apagándose, partida en bandas que se desplazan con el reloj. Eso es lo que el ojo lee
     * como reflejo en agua movida.
     * Va recortado al disco del agua, para que no se salga del vaso. */
    if (rBola) {
      g.save();
      g.beginPath();
      var ag = aro(cx, cy, r, Z_AGUA);
      for (k = 0; k < ag.length; k++) { if (k) g.lineTo(ag[k].x, ag[k].y); else g.moveTo(ag[k].x, ag[k].y); }
      g.closePath(); g.clip();
      alSuelo(cx, cy);
      var LARGO = rBola * 2.8, BANDAS = 16;
      var rgb = noche ? '215,232,176' : '236,243,230';
      for (k = 0; k < BANDAS; k++) {
        var f = k / BANDAS;
        var w = rBola * 1.5 * (1 - f * .5);
        var dx = Math.sin(t * 1.5 + f * 8) * rBola * .1;
        g.fillStyle = 'rgba(' + rgb + ',' + ((noche ? .3 : .22) * (1 - f) * (1 - f)).toFixed(3) + ')';
        g.fillRect(-w / 2 + dx, f * LARGO, w, LARGO / BANDAS + .03);
      }
      g.restore();   // el de alSuelo
      g.restore();   // el del recorte
    }

    /* 4 ter) LOS FOCOS SUMERGIDOS. Eric los quería DENTRO del agua, no en el borde, y la
     * diferencia se nota: una fuente iluminada por dentro se ve como una lámina que brilla
     * desde el fondo, con la luz repartida bajo la superficie y los continentes recortados en
     * oscuro encima. Con focos alrededor parecía un aparcamiento.
     * CÓMO: ocho manchas de luz TUMBADAS en la lámina (dentro de alSuelo), repartidas por el
     * interior y no por el borde, en composite 'lighter' para que donde se solapan sumen. Y un
     * resplandor general del vaso entero, que es lo que hace que el agua "tenga luz propia".
     * Laten despacio y cada uno a su aire, como el agua movida: el reloj manda, igual que en
     * los chorros y en el giro del planeta.
     * Se dibujan ANTES que las islas a propósito: la luz está bajo el agua, y la tierra que
     * sobresale tiene que taparla. */
    if (noche) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      alSuelo(cx, cy);
      var resp = g.createRadialGradient(0, 0, r * .1, 0, 0, r);
      resp.addColorStop(0, 'rgba(120,205,225,0.3)');
      resp.addColorStop(.6, 'rgba(90,175,205,0.16)');
      resp.addColorStop(1, 'rgba(70,150,185,0)');
      g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2);
      g.fillStyle = resp; g.fill();
      for (k = 0; k < 8; k++) {
        var af = (k / 8) * Math.PI * 2 + .4;
        var rf = r * (k % 2 ? .38 : .66);
        var fx = Math.cos(af) * rf, fy = Math.sin(af) * rf;
        var pulso = .72 + .28 * Math.sin(t * 1.1 + k * 2.1);
        var foco = g.createRadialGradient(fx, fy, .25, fx, fy, 3.9);
        foco.addColorStop(0, 'rgba(206,245,252,' + (.6 * pulso).toFixed(3) + ')');
        foco.addColorStop(.4, 'rgba(130,210,235,' + (.26 * pulso).toFixed(3) + ')');
        foco.addColorStop(1, 'rgba(90,180,210,0)');
        g.beginPath(); g.arc(fx, fy, 3.9, 0, Math.PI * 2);
        g.fillStyle = foco; g.fill();
      }
      g.restore();   // el de alSuelo
      g.restore();   // el del composite
    }

    // 5) Los continentes, islas de césped. De atrás a delante, para que se tapen bien
    var islas = [];
    for (i = 0; i < CONTINENTES.length; i++) {
      var c = CONTINENTES[i], pts = [], vis = false, sy = 0;
      for (j = 0; j < c.length; j += 2) {
        if (c[j] > LAT_BORDE) vis = true;
        var q2 = pt(Math.max(c[j], LAT_BORDE), c[j + 1]);
        pts.push(q2); sy += q2[1];
      }
      if (!vis) continue;
      islas.push({ y: sy / (c.length / 2), pts: pts });
    }
    islas.sort(function (a, b) { return a.y - b.y; });
    for (i = 0; i < islas.length; i++) {
      volumen(islas[i].pts, Z_FONDO, H_TIERRA, noche ? '#4A6B4C' : '#7FA05C');
    }

    /* 6) LOS CHORROS, repartidos por el borde. Suben y bajan con el reloj, cada uno a su aire
     * para que no parezcan un mecanismo. Son una línea y un penacho: a esta distancia, más
     * detalle no se vería y sólo ensuciaría. */
    for (k = 0; k < 8; k++) {
      var ang = (k / 8) * Math.PI * 2 + .39;
      var hx = cx + Math.cos(ang) * r * .88, hy = cy + Math.sin(ang) * r * .88;
      var alt = .85 + .3 * Math.sin(t * 1.5 + k * 1.7);
      var a2 = P(hx, hy, Z_AGUA), b2 = P(hx, hy, Z_AGUA + alt), ee = escala(hy);
      g.save(); g.lineCap = 'round';
      g.beginPath(); g.moveTo(a2.x, a2.y); g.lineTo(b2.x, b2.y);
      g.strokeStyle = noche ? 'rgba(206,232,240,0.5)' : 'rgba(240,250,252,0.62)';
      g.lineWidth = Math.max(.9, .12 * ee); g.stroke();
      g.beginPath(); g.arc(b2.x, b2.y, Math.max(1.2, .2 * ee), 0, Math.PI * 2);
      g.fillStyle = noche ? 'rgba(216,238,244,0.5)' : 'rgba(246,252,253,0.7)';
      g.fill();
      g.restore();
    }

    // 7) El filo de dentro del vaso, para que el agua no acabe en nada
    traza(aro(cx, cy, r, Z_AGUA), 'rgba(226,241,246,0.45)', Math.max(.7, .06 * e));

  }

  function fincaRedonda(cx, cy, r) {
    var ar = [], ab = [];
    for (var i = 0; i <= 48; i++) {
      var a = i / 48 * Math.PI;                       // de 0 a 180: pasa por el frente
      var x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      ar.push(P(x, y, 0)); ab.push(P(x, y, -.75));
    }
    g.beginPath();
    g.moveTo(ar[0].x, ar[0].y);
    for (var j = 1; j < ar.length; j++) g.lineTo(ar[j].x, ar[j].y);
    for (var k = ab.length - 1; k >= 0; k--) g.lineTo(ab[k].x, ab[k].y);
    g.closePath(); g.fillStyle = tono(C.zocalo, 2); g.fill();
    rellena(aro(cx, cy, r, .01), tono('#8FAA70', 0));
  }

  function pintarCirculo() {
    fondo();
    var C2 = CIRCULO, LUZV = cieloAhora().luz;
    var hueco = C2.entrada * Math.PI / 180;

    fincaRedonda(C2.x, C2.y, C2.rt);

    // El paseo de ronda y la plaza
    rellena(aro(C2.x, C2.y, C2.r + 6, .02), tono('#CFC7B4', 0));
    rellena(aro(C2.x, C2.y, C2.r - 6, .02), tono('#8FAA70', 0));

    // Los ocho caminos, de cada puerta a la plaza
    EMPRESAS.forEach(function (E) {
      if (!SITIOS[E.id]) return;
      var q = sitioCirculo(E.id);
      var ax = Math.cos(q.a), ay = Math.sin(q.a), nx = -ay * 2.4, ny = ax * 2.4;
      var x1 = C2.x + ax * (C2.plaza - 1), y1 = C2.y + ay * (C2.plaza - 1);
      cara([P(x1 + nx, y1 + ny, .03), P(q.x + nx, q.y + ny, .03),
            P(q.x - nx, q.y - ny, .03), P(x1 - nx, y1 - ny, .03)], tono('#CFC7B4', 0));
    });

    // El camino de la entrada, del hueco del seto a la ronda
    var ex = Math.cos(hueco), ey = Math.sin(hueco);
    cara([P(C2.x + ex * (C2.r + 6) - ey * 3, C2.y + ey * (C2.r + 6) + ex * 3, .03),
          P(C2.x + ex * C2.rt - ey * 3, C2.y + ey * C2.rt + ex * 3, .03),
          P(C2.x + ex * C2.rt + ey * 3, C2.y + ey * C2.rt - ex * 3, .03),
          P(C2.x + ex * (C2.r + 6) + ey * 3, C2.y + ey * (C2.r + 6) - ex * 3, .03)],
         tono('#CFC7B4', 0));

    // La plaza
    rellena(aro(C2.x, C2.y, C2.plaza, .03), tono('#CFC7B4', 0));
    rellena(aro(C2.x, C2.y, C2.plaza - 2.6, .03), tono('#86A368', 0));
    fuenteMundo(C2.x, C2.y, 12.5, 5.4);  // el disco del centro: planisferio y fuente

    /* El nombre, grabado en el PASEO que rodea la fuente, no en el césped (Eric, 22-11-2026).
     * El anillo de pavimento va de 13,4 a 16 m, así que el texto se centra en 14,7 y la letra
     * baja a 2 m para que quepa holgada entre los dos bordes.
     * Y cambia de color: sobre el pavimento claro, el crema de antes no se leía; va en verde
     * oliva, como si estuviera grabado en la piedra. */
    rotuloArco(C2.x, C2.y, 14.7, 'EYGHT WORLD', 2,
               MOM_AHORA === 'noche' ? 'rgba(215,232,176,0.9)' : 'rgba(82,98,52,0.9)');

    // Sombras
    EMPRESAS.forEach(function (E) {
      if (!SITIOS[E.id]) return;
      var q = sitioCirculo(E.id), M = FUTURO[E.id];
      echaSombra(q.x - M.w / 2 - 1.2, q.y - M.d / 2 - 1.2, M.w + 2.4, M.d + 2.4, altoFuturo(M) * .8);
    });
    echaSombra(C2.x - 3, C2.y - 2.2, 6, 4.4, 11.5);
    pintaSombras();

    // El seto que rodea la finca, con su hueco en la entrada
    var cosas = [];
    for (var i = 0; i < 72; i++) {
      var a = i / 72 * Math.PI * 2;
      var dif = Math.atan2(Math.sin(a - hueco), Math.cos(a - hueco));
      if (Math.abs(dif) < .085) continue;                    // el hueco de la puerta
      var hx = C2.x + Math.cos(a) * (C2.rt - 1.6), hy = C2.y + Math.sin(a) * (C2.rt - 1.6);
      (function (hx, hy) {
        cosas.push({ y: hy, f: function () { caja(hx - .9, hy - .9, 1.8, 1.8, 1.1, 0, '#4F7A3A'); } });
      })(hx, hy);
    }

    // Las casas, los árboles, la columna y la puerta, todo en la misma cola de atrás a delante
    EMPRESAS.forEach(function (E) {
      if (!SITIOS[E.id]) return;
      var q = sitioCirculo(E.id), M = FUTURO[E.id];
      cosas.push({ y: q.y, f: function () {
        var sel = sobreEmp === E;
        /* El radio va TOPADO: las casas estan a 39 del centro y el seto a 50,4, asi que el
         * cesped de cada una no puede pasar de 10,5 o se sale de la finca por fuera. */
        rellena(aro(q.x, q.y + 1, Math.min(M.w / 2 + 4, 10.4), .025), tono(sel ? '#9CB47C' : '#86A368', 0));
        casaFuturista(E, q.x - M.w / 2, q.y - M.d / 2);
      } });
    });
    cosas.push({ y: C2.y, f: columnaEyght });
    cosas.push({ y: C2.y + Math.sin(hueco) * C2.rt, f: puertaCirculo });
    ARBOLES_CIRCULO.forEach(function (t2) {
      var ta = t2[0] * Math.PI / 180, tr = t2[1];
      var tx = C2.x + Math.cos(ta) * tr, ty = C2.y + Math.sin(ta) * tr;
      cosas.push({ y: ty, f: function () { arbol(tx, ty); } });
    });
    cosas.sort(function (a, b) { return a.y - b.y; });
    cosas.forEach(function (c) { c.f(); });

    // Carteles
    EMPRESAS.forEach(function (E) {
      if (!SITIOS[E.id]) return;
      var q = sitioCirculo(E.id), M = FUTURO[E.id];
      var libre = !E.dentro && !E.ocupada;
      etiqueta(libre ? 'Libre' : nombreCorto_(E), q.x, q.y + M.d / 2 - .4,
               altoFuturo(M) + 3.4, sobreEmp === E || !libre);
    });
  }

  /* La puerta de la finca: dos pilares con su farol, en el hueco del seto. */
  function puertaCirculo() {
    var C2 = CIRCULO, a = C2.entrada * Math.PI / 180;
    var ex = Math.cos(a), ey = Math.sin(a);
    [-3.4, 3.4].forEach(function (lado) {
      var px2 = C2.x + ex * (C2.rt - 1.6) - ey * lado;
      var py2 = C2.y + ey * (C2.rt - 1.6) + ex * lado;
      caja(px2 - 1, py2 - 1, 2, 2, 3.4, 0, '#EFEADC');
      caja(px2 - 1.25, py2 - 1.25, 2.5, 2.5, .4, 3.4, '#CFC8B6');
      caja(px2 - .3, py2 - .3, .6, .6, .5, 3.8, '#D7E8B0');
    });
  }

  /* La columna de EYGHT en el centro de la plaza. Aquí puede medir 10 m de sobra: entre su base
   * y la base de la casa del fondo hay 15,8 m de margen. */
  function columnaEyght() {
    var C2 = CIRCULO;
    // El pedestal, escalonado y ancho: la escultura se apoya en él por sus dos puntos bajos
    caja(C2.x - 4, C2.y - 2.6, 8, 5.2, .45, 0, '#D5CFBF');
    caja(C2.x - 3.1, C2.y - 2, 6.2, 4, .8, .45, '#C8C1AE');
    caja(C2.x - 2.2, C2.y - 1.4, 4.4, 2.8, .75, 1.25, '#DAD4C4');
    // El cuenco donde se posa la bola
    cilindro(C2.x, C2.y, 2.3, 1.25, .4, '#CFC8B6', 16);
    /* LA BOLA: 5 m de radio sobre 1,65 de pedestal, o sea 11,65 m de cima, y el eje asoma hasta
     * 12,6. Medido con la proyección: la casa del fondo (p8, a 270 grados) ocupa en pantalla de
     * 236 a 279 y el tope para rozarla está en 15,2 m de altura, así que sigue sin tapar nada. */
    if (ochoEncendido()) ochoEyght(C2.x, C2.y, 1.65, 5.4);
    else globoEyght(C2.x, C2.y, 1.65, 5.4);
  }

  /* EL 8 DEL MUNDO EN LA PLAZA · PRUEBA DEL 23-12-2026, APAGADA.
   * Eric mando el dibujo nuevo y pidio "en la ciudad quiero ver como quedaria". Esto es lo que
   * se le enseño, y se queda apagado hasta que el diga. Se enciende sin recargar la pagina,
   * desde su consola: `URBANIZACION_OCHO = true`. Se mira en cada dibujo a proposito, para
   * poder encenderlo y apagarlo delante de Eric y comparar.
   * NO es lo mismo que la bola: la bola se DIBUJA en 3D (mar, continentes, reticula, sombra) y
   * gira; esto es una fotografia plana de frente. A cambio es el logo de verdad, no una version
   * dibujada del logo. Si algun dia se queda, hay que decidir que pasa al girar la camara. */
  function ochoEncendido() {
    return typeof URBANIZACION_OCHO !== 'undefined' && !!URBANIZACION_OCHO;
  }
  /* LA IMAGEN NO SE PIDE HASTA QUE SE ENCIENDE (lo levantó el supervisor, y tenía razón). Puesta
   * arriba del todo, el navegador se bajaba los 218 KB al abrir la ciudad aunque la prueba
   * estuviera apagada, que es siempre: una imagen empieza a cargar en cuanto se le pone el `src`,
   * no cuando se dibuja. La dirección se calcula desde la del propio script y no desde la de la
   * página, porque la ciudad sale en sitios a distinta profundidad (`/jarvis_voz.html` y
   * `/eyght/`) y una ruta relativa a la página fallaría en uno de los dos. */
  var RAIZ_DEL_SCRIPT = (document.currentScript && document.currentScript.src) || location.href;
  var OCHO = null, ochoOk = false;
  function pideElOcho() {
    if (OCHO) return;
    OCHO = new Image();
    OCHO.onload = function () { ochoOk = true; };
    OCHO.src = new URL('logo-eyght-8-mundo.png', RAIZ_DEL_SCRIPT).href;
  }

  function ochoEyght(cx, cy, zApoyo, R) {
    pideElOcho();
    if (!ochoOk) return globoEyght(cx, cy, zApoyo, R);   // mientras carga, la bola de siempre
    var zc = zApoyo + R, e = escala(cy), c2 = P(cx, cy, zc);
    var al = 2 * R * e, an = al * (OCHO.width / OCHO.height);
    g.drawImage(OCHO, c2.x - an / 2, c2.y - al / 2, an, al);
  }

  /* Los árboles van en [ángulo, radio]: así se colocan solos en los huecos entre casas. */
  var ARBOLES_CIRCULO = [
    [112.5, 46], [157.5, 46], [202.5, 46], [247.5, 46], [292.5, 46], [337.5, 46], [22.5, 46],
    [157.5, 26], [202.5, 26], [247.5, 26], [292.5, 26], [337.5, 26], [22.5, 26]
  ];
  /* SIGUEN FALTANDO a propósito los dos de 26 m a 67,5 y 112,5 grados. Se probó a devolverlos
   * al llevar el rótulo al paseo (más cerca del centro), pensando que ya no estorbarían, y
   * TAPABAN IGUAL: están en el mismo arco que el texto y, por estar más lejos del centro, caen
   * MÁS CERCA de la cámara, así que se dibujan encima. El ángulo es lo que manda, no el radio. */

  function empresaEnCirculo(px, py) {
    var C2 = CIRCULO;
    for (var k = 0; k < 4; k++) {
      var q = sueloEn(px, py + k * 12);
      if (!q) continue;
      var dx = q.x - C2.x, dy = q.y - C2.y;
      if (dx * dx + dy * dy <= C2.plaza * C2.plaza) {
        for (var m = 0; m < EMPRESAS.length; m++) if (EMPRESAS[m].sede) return EMPRESAS[m];
      }
      for (var i = 0; i < EMPRESAS.length; i++) {
        var E = EMPRESAS[i];
        if (!SITIOS[E.id]) continue;
        var s2 = sitioCirculo(E.id), M = FUTURO[E.id];
        if (Math.abs(q.x - s2.x) <= M.w / 2 + 5 && Math.abs(q.y - s2.y - 1) <= M.d / 2 + 5) return E;
      }
    }
    return null;
  }

  /* ------------------------------------------------- el conjunto, visto desde fuera
   * Hubo dos formas (el pueblo de parcelas y el círculo) y Eric se quedó con el círculo el
   * 22-11-2026, así que el pueblo se borró entero. Estas tres funciones se quedan porque son
   * las que llama todo lo demás: si algún día vuelve a haber más de una forma, se cambian
   * aquí y nada más. */
  function camConjunto() { return CAM_CIRCULO; }
  function pintarConjunto() { pintarCirculo(); }
  function empresaEn(px, py) { return empresaEnCirculo(px, py); }

  /* ---------------------------------------------- entrar y salir de una planta
   * Se empuja la cámara hacia la planta, se funde a blanco y aparece por dentro. */
  function entrar(E) {
    if (!E.dentro || TRANS) return;
    camara(camConjunto());
    var q = sitioCirculo(E.id);
    var foco = P(q.x, q.y, altoFuturo(FUTURO[E.id]) / 2);
    TRANS = { fase: 'entra', t0: Date.now(), dur: 520, foco: foco, destino: E };
  }
  function salir() {
    if (TRANS || VISTA !== 'dentro') return;
    TRANS = { fase: 'sale', t0: Date.now(), dur: 380 };
  }

  function pintar() {
    MOM_AHORA = MOMENTO === 'auto' ? momentoReal() : MOMENTO;
    if (!TRANS) {
      if (VISTA === 'dentro') { camara(CAM_DENTRO); pintarCasa(); }
      else { camara(camConjunto()); pintarConjunto(); }
      return;
    }
    var k = Math.min(1, (Date.now() - TRANS.t0) / TRANS.dur), e = k * k;
    if (TRANS.fase === 'entra') {
      g.save();
      g.translate(TRANS.foco.x, TRANS.foco.y);
      g.scale(1 + 2.4 * e, 1 + 2.4 * e);
      g.translate(-TRANS.foco.x, -TRANS.foco.y);
      camara(camConjunto()); pintarConjunto();
      g.restore();
      g.fillStyle = 'rgba(252,250,244,' + e + ')'; g.fillRect(0, 0, ANCHO, ALTO);
      if (k >= 1) {
        VISTA = 'dentro'; EMPRESA = TRANS.destino; salaElegida = null; sobre = null;
        marcoVista();
        TRANS = { fase: 'aparece', t0: Date.now(), dur: 340 };
      }
      return;
    }
    if (TRANS.fase === 'aparece') {
      camara(CAM_DENTRO); pintarCasa();
      g.fillStyle = 'rgba(252,250,244,' + (1 - k) + ')'; g.fillRect(0, 0, ANCHO, ALTO);
      if (k >= 1) TRANS = null;
      return;
    }
    if (TRANS.fase === 'sale') {
      camara(CAM_DENTRO); pintarCasa();
      g.fillStyle = 'rgba(252,250,244,' + e + ')'; g.fillRect(0, 0, ANCHO, ALTO);
      if (k >= 1) {
        VISTA = 'conjunto'; EMPRESA = null; elegido = null; salaElegida = null; sobre = null;
        marcoVista();
        TRANS = { fase: 'vuelve', t0: Date.now(), dur: 340 };
      }
      return;
    }
    camara(camConjunto()); pintarConjunto();
    g.fillStyle = 'rgba(252,250,244,' + (1 - k) + ')'; g.fillRect(0, 0, ANCHO, ALTO);
    if (k >= 1) TRANS = null;
  }

  /* El marco de alrededor (títulos, botón de volver, ficha) según dónde estemos. */
  function marcoVista() {
    var dentro = VISTA === 'dentro';
    EMPRESA_VISTA = null;   // al cambiar de vista, el primer clic vuelve a contar la empresa
    var fuera = 'El círculo';
    $('tituloCasa').textContent = dentro ? (EMPRESA ? EMPRESA.nombre : 'Dentro') : fuera;
    $('donde').textContent = dentro && EMPRESA ? EMPRESA.nombre : 'Jarvis';
    $('volver').hidden = !dentro;
    $('casaPie').textContent = dentro ? bichos.length + ' agentes' : '8 parcelas · 3 empresas';
    var ests = document.querySelectorAll('.pie .est');
    for (var i = 0; i < ests.length; i++) ests[i].hidden = !dentro;
    $('pista').textContent = dentro
      ? 'Pulsa una estancia · cada agente va de su color · los parados se van a la zona de descanso'
      : 'Pulsa una casa para ver su empresa · otra vez para entrar dentro';
    if (dentro) {
      $('fichaPie').textContent = 'pulsa una estancia';
      $('ficha').innerHTML = '<p class="vacio">Pulsa cualquier estancia de la planta y te cuento ' +
        'quién trabaja ahí, qué hace y cómo acabó la última vez.</p>';
    } else fichaConjunto();
  }

  function fichaConjunto() {
    $('fichaPie').textContent = 'eyght world';
    var ocupadas = EMPRESAS.filter(function (E) { return E.dentro || E.ocupada; });
    var h = ['<span class="sala">EYGHT · holding</span>',
             '<h3>' + ocupadas.length + ' de 8 parcelas</h3>',
             '<p style="margin:0;font-size:13.5px">Las ocho casas en anillo, de obra nueva, y EYGHT ' +
             'en el centro de la plaza, con un camino desde cada puerta. Pulsa una casa para ver ' +
             'la suya.</p>'];
    ocupadas.forEach(function (E) {
      var st = estadoEmpresa(E);
      h.push('<span class="dato"><b>' + E.planta + ' · ' + esc(E.nombre.split(' ')[0]) + '</b>' +
             esc(st.texto) + '</span>');
    });
    h.push('<p class="nota">Las otras ' + (8 - ocupadas.length) + ' casas están a oscuras a ' +
           'propósito: cuando me digas qué empresas van, las doy de alta.</p>');
    $('ficha').innerHTML = h.join('');
  }

  function fichaEmpresa(E) {
    $('fichaPie').textContent = E.id;
    if (E.sede) {
      $('ficha').innerHTML = '<span class="sala">La sede</span><h3>EYGHT</h3>' +
        '<p style="margin:0;font-size:13.5px">La holding. De aquí cuelgan las ocho empresas de ' +
        'encima.</p><p class="nota">No tiene edificio propio a propósito: tapaba las casas de atrás. ' +
        'Lo que hay en medio es su símbolo hecho escultura: el logo de verdad, levantado en acero ' +
        'sobre un pedestal, y de noche encendido.</p>';
      return;
    }
    if (!E.dentro && !E.ocupada) {
      $('ficha').innerHTML = '<span class="sala">PARCELA ' + E.planta +
        '</span><h3>Libre</h3><p class="nota">Parcela reservada. Dime qué empresa va aquí y ' +
        'la monto.</p>';
      return;
    }
    var st = estadoEmpresa(E);
    var h = ['<span class="sala">EYGHT · parcela ' + E.planta + '</span>',
             '<h3>' + esc(E.nombre) + '</h3>',
             '<span class="sem" style="color:' + st.color + '"><i style="background:' + st.color +
             ';box-shadow:0 0 8px ' + st.color + '"></i>' + esc(st.texto) + '</span>',
             /* SIN LEMA NO SE PINTA EL RENGLON (20-12-2026, noche). Antes salia siempre, asi
                que una empresa sin lema dejaba un hueco en blanco que pedia que alguien
                escribiera algo ahi. Y asi es como se cuela un dato inventado: Futurey llevaba
                "Compraventa de mobiliario", que no es a lo que se dedica, y lo tuvo que ver
                Eric. Mas vale el renglon que no esta que el renglon que miente. */
             (E.lema ? '<p style="margin:0;font-size:13.5px">' + esc(E.lema) + '</p>' : '')];
    if (E.dentro) h.push('<p class="nota">Pulsa la planta otra vez para entrar.</p>');
    else h.push('<p class="nota">Todavía no tiene agentes en la hoja de Agentes, así que por ' +
                'dentro no habría nada que enseñar. Cuando los tenga, se entra igual que en KTORCE.</p>');
    $('ficha').innerHTML = h.join('');
  }

  /* ------------------------------------------------------------ los agentes */
  var datos = { agentes: [], ejecuciones: [], obras: [], revisar: [], diario: [] };

  /* UN SITIO DONDE ESCRIBIR CUANDO NO HAY MARCO ALREDEDOR  (17-12-2026)
   *
   * POR QUE. Este dibujo nacio DENTRO del panel de EYGHT WORLD y se trajo entero, con los
   * alrededores pegados: da por hecho que a su lado existen 19 huecos del HUD -el titulo, el
   * boton de volver, la ficha, el pie, las cifras...- y escribe en ellos sin mirar. Mientras
   * vivio solo en `jarvis_voz.html`, que los tiene todos, eso no se noto nunca.
   * Eric pidio verlo tambien en la aplicacion (*"no veo en ninguna pantalla el circulo de la
   * ciudad que construimos"*), y alli esos huecos NO existen: la primera vez que se probo, el
   * archivo **reventaba al cargar** en `marcoVista`, en la primera linea que tocaba un hueco
   * que no estaba, y no se dibujaba nada.
   *
   * QUE SE HACE. Cuando el hueco no existe, en vez de `null` se devuelve NADIE: un trasto que
   * se deja escribir y no hace nada. Asi el dibujo funciona **con marco y sin marco**, y la
   * pagina de voz no cambia en nada, porque alli los huecos siguen estando.
   * Es compartido a proposito y nadie lee de el: solo se le escribe.
   * Si algun dia hay que LEER de un hueco, esto ya no vale y hay que mirarlo. */
  var NADIE = {
    textContent: '', innerHTML: '', hidden: true, className: '', value: '',
    style: {},
    /* `classList` se quedo fuera al escribir esto y lo canto el supervisor: `pintaConv()` hace
       `$('conversar').classList.toggle(...)`, asi que donde faltara ese boton se habria roto
       justo en el sitio que este trasto viene a evitar. No se vio al buscar porque el codigo
       guarda el hueco en una variable antes de usarlo (`var b = $('conversar')`), y la busqueda
       solo miraba `$('x').algo`. **Al buscar que se le pide a un hueco, buscar las dos formas.** */
    classList: { toggle: function () {}, add: function () {}, remove: function () {},
                 contains: function () { return false; } },
    addEventListener: function () {},
    removeEventListener: function () {},
    appendChild: function (h) { return h; },
    querySelector: function () { return null; },
    querySelectorAll: function () { return []; },
    getElementsByTagName: function () { return []; },
    getAttribute: function () { return null; },
    setAttribute: function () {},
    focus: function () {}, blur: function () {}, click: function () {}
  };

  var $ = function (id) { return document.getElementById(id) || NADIE; };
  var esc = function (s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };
  function cuando(txt) {
    var m = String(txt || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ ,]+(\d{1,2}):(\d{2}))?/);
    return m ? new Date(+m[3], +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0)) : null;
  }
  function hace(d) {
    if (!d || isNaN(d)) return '';
    var h = (Date.now() - d.getTime()) / 3600000;
    if (h < 1) return 'hace ' + Math.max(1, Math.round(h * 60)) + ' min';
    if (h < 24) return 'hace ' + Math.round(h) + ' h';
    var dd = Math.round(h / 24);
    return 'hace ' + dd + (dd === 1 ? ' día' : ' días');
  }
  function num(v) {
    var s = String(v === null || v === undefined ? '' : v).trim();
    if (!s) return 0;
    s = s.replace(/\./g, '').replace(',', '.').replace(/[^0-9.\-]/g, '');
    var n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  }
  function eur(n) {
    return n ? n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €' : '';
  }

  function ultimas() {
    var u = {};
    datos.ejecuciones.forEach(function (e) {
      var d = cuando(e[0]);
      if (!d) return;
      if (!u[e[1]] || d > u[e[1]].d) u[e[1]] = { d: d, estado: String(e[2] || ''), det: String(e[4] || '') };
    });
    return u;
  }
  function estadoDe(b) {
    if (!b.ult) return b.tipo === 'Automático' ? 'espera' : 'mano';
    var h = (Date.now() - b.ult.d.getTime()) / 3600000;
    if (b.ult.estado === 'Error') return 'error';
    if (h < 0.17) return 'trabajando';
    if (b.tipo === 'Automático' && b.max && h > b.max) return 'tarde';
    return b.tipo === 'Automático' ? 'espera' : 'mano';
  }

  function construir() {
    var u = ultimas(), viejos = {};
    bichos.forEach(function (b) { viejos[b.id] = b; });
    var fuera = 0;
    bichos = datos.agentes.filter(function (a) { return a[0]; }).map(function (a, idx) {
      var id = String(a[0]), sala = null;
      for (var k = 0; k < SALAS.length; k++) if (SALAS[k].id === id) sala = SALAS[k];
      var v = viejos[id];
      var nom = String(a[1] || id);
      var b = {
        id: id, nombre: nom, que: String(a[2] || ''), horario: String(a[3] || ''),
        donde: String(a[4] || ''), tipo: String(a[5] || ''), max: num(a[6]),
        sala: sala, ult: u[id] || null, meta: null,
        pintura: PINTURAS[idx % PINTURAS.length],
        corto: nom.length > 15 ? nom.slice(0, 14).trim() + '…' : nom,
        x: v ? v.x : (sala ? sala.x + sala.w / 2 : CENTRO.x + 2 + (fuera % 3) * 2),
        y: v ? v.y : (sala ? sala.y + sala.d / 2 : CENTRO.y + 1.5 + Math.floor(fuera / 3))
      };
      if (!sala) fuera++;
      b.estado = estadoDe(b);
      return b;
    });
    if (elegido) {
      var sigue = null;
      bichos.forEach(function (b) { if (b.id === elegido.id) sigue = b; });
      elegido = sigue;
      if (elegido) ficha(elegido);
    }
    if (VISTA === 'dentro') $('casaPie').textContent = bichos.length + ' agentes';
    if (VISTA === 'conjunto' && !EMPRESA_VISTA) fichaConjunto();
  }

  function mover() {
    bichos.forEach(function (b) {
      /* Los que NO corren solos y no están trabajando se van a la ZONA DE DESCANSO: así de un
       * vistazo se ve quién tiene trabajo y quién está parado esperando a que se lo pidas. */
      var s = (b.estado === 'mano' ? DESCANSO : b.sala) || DESCANSO;
      var cambia = b.sitio !== s;
      b.sitio = s;
      if (cambia || !b.meta || (Math.abs(b.x - b.meta.x) < .12 && Math.abs(b.y - b.meta.y) < .12)) {
        b.meta = { x: s.x + 1 + Math.random() * Math.max(.5, s.w - 2),
                   y: s.y + 1.4 + Math.random() * Math.max(.5, s.d - 2.2) };
      }
      var dx = b.meta.x - b.x, dy = b.meta.y - b.y;
      var d = Math.sqrt(dx * dx + dy * dy) || 1;
      var v = d > 2.5 ? 0.075 : (b.estado === 'trabajando' ? 0.03 : 0.012);
      b.x += (dx / d) * v; b.y += (dy / d) * v;
    });
  }

  /* EL LIENZO, OTRA VEZ. Esta linea cogia `casa` a pelo, y por eso no bastaba con decirle el
     nombre alla arriba: en la aplicacion volvia a buscar `casa`, se encontraba el titulo de la
     empresa -que no es un lienzo- y reventaba en `getContext`. Se ve al momento, pero solo si
     se abre la pagina: por el codigo parecia hecho. */
  lienzo = $(raiz.LIENZO_CIUDAD || 'casa'); g = lienzo.getContext('2d');
  marcoVista();
  var quieto = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* EL RELOJ SE PARA SOLO CUANDO EL LIENZO SE VA DE LA PAGINA  (17-12-2026)
   *
   * Antes no se paraba nunca, y mientras esto vivio solo en la pagina de voz daba igual: alli el
   * lienzo esta puesto desde que se abre hasta que se cierra. En la APLICACION no: se entra en
   * La torre, se sale al menu, se vuelve a entrar... y cada visita dejaba otro bucle dibujando
   * para siempre contra un lienzo que ya no esta en la pagina. Eso no se ve: se nota en que el
   * movil se calienta y la bateria se va. `animando` ademas impide que haya dos a la vez. */
  var animando = false;
  function animar() {
    if (lienzo && lienzo.ownerDocument && !lienzo.ownerDocument.body.contains(lienzo)) {
      animando = false; return;
    }
    if (!quieto) { t += 1; mover(); }
    pintar();
    requestAnimationFrame(animar);
  }
  /* Arrancarlo es pedirlo: si ya anda, no se pone otro encima. Quien vuelva a poner el lienzo
     en la pagina -la aplicacion, al volver a entrar en La torre- llama a esto otra vez. */
  function animarYa() { if (animando) return; animando = true; animar(); }
  animarYa();

  setInterval(function () {
    bichos.forEach(function (b) { b.estado = estadoDe(b); });
    if (elegido) ficha(elegido);
  }, 30000);

  /* Los botones de la hora del dia son del marco del HUD: por `$` pasan por NADIE si no estan
     (en la aplicacion no hay esa botonera), y entonces esto no engancha nada y ya esta. */
  $('cielos').addEventListener('click', function (ev) {
    var b = ev.target;
    if (!b || !b.getAttribute || !b.getAttribute('data-c')) return;
    MOMENTO = b.getAttribute('data-c');
    var todos = this.getElementsByTagName('button');
    for (var i = 0; i < todos.length; i++) todos[i].className = todos[i] === b ? 'on' : '';
  });

  /* SE PULSA LA ESTANCIA, no el robot: es mucho más fácil de acertar. Fuera, en el conjunto,
   * se pulsa el EDIFICIO: la primera vez lo cuenta, la segunda entra dentro. */
  function puntoDe(ev) {
    var r = lienzo.getBoundingClientRect();
    return [(ev.clientX - r.left) * (ANCHO / r.width), (ev.clientY - r.top) * (ALTO / r.height)];
  }
  lienzo.addEventListener('mousemove', function (ev) {
    var q = puntoDe(ev);
    if (VISTA === 'dentro') {
      sobre = salaEn(q[0], q[1]); sobreEmp = null;
      lienzo.style.cursor = sobre ? 'pointer' : 'default';
    } else {
      sobreEmp = empresaEn(q[0], q[1]); sobre = null;
      lienzo.style.cursor = sobreEmp ? 'pointer' : 'default';
    }
  });
  lienzo.addEventListener('mouseleave', function () { sobre = null; sobreEmp = null; });
  lienzo.addEventListener('click', function (ev) {
    if (TRANS) return;
    var q = puntoDe(ev);
    if (VISTA !== 'dentro') {
      var E = empresaEn(q[0], q[1]);
      if (!E) { fichaConjunto(); return; }
      if (E.dentro && EMPRESA_VISTA === E) { entrar(E); return; }
      EMPRESA_VISTA = E;
      fichaEmpresa(E);
      return;
    }
    var s = salaEn(q[0], q[1]);
    if (!s) return;
    salaElegida = s;
    var b = agenteDe(s);
    if (b) { elegido = b; ficha(b, true); return; }
    elegido = null;
    fichaSala(s);
  });
  $('volver').addEventListener('click', salir);

  /* Las dos estancias que no son de ningún agente: el centro de mando y el descanso. */
  function fichaSala(s) {
    $('fichaPie').textContent = s.nombre.toLowerCase();
    if (s === DESCANSO) {
      var hay = bichos.filter(function (b) { return b.estado === 'mano'; });
      var h = ['<span class="sala">Zona de descanso</span>',
               '<h3>' + (hay.length ? hay.length + (hay.length === 1 ? ' parado' : ' parados') : 'Nadie parado') + '</h3>',
               '<p style="margin:0;font-size:13.5px">Aquí están los agentes que NO corren solos: ' +
               'esperan a que se lo pidas. Si ves a muchos aquí, es que hay trabajo sin pedir.</p>'];
      hay.forEach(function (b) {
        h.push('<span class="dato"><b>Parado</b>' + esc(b.nombre) + '</span>');
      });
      if (!hay.length) h.push('<p class="nota">Ahora mismo todos están en su sitio.</p>');
      $('ficha').innerHTML = h.join('');
      return;
    }
    if (s === CENTRO) {
      var trab = bichos.filter(function (b) { return b.estado === 'trabajando'; }).length;
      var mal = bichos.filter(function (b) { return b.estado === 'error' || b.estado === 'tarde'; }).length;
      $('ficha').innerHTML = '<span class="sala">Centro de mando</span>' +
        '<h3>' + bichos.length + ' agentes</h3>' +
        '<span class="dato"><b>Trabajando</b>' + trab + '</span>' +
        '<span class="dato"><b>Con problema</b>' + mal + '</span>' +
        '<p class="nota">De aquí salen los hilos a cada estancia. Pulsa una para ver quién hay ' +
        'dentro y qué está haciendo.</p>';
      return;
    }
    $('ficha').innerHTML = '<span class="sala">' + esc(s.nombre) + '</span>' +
      '<h3>Sin agente</h3><p class="nota">Esta estancia no tiene ningún agente asignado en la ' +
      'hoja de Agentes.</p>';
  }

  /* --------------------------------------------------- el modo conversación
   * Esto es lo que pidió Eric para el coche: no un botón que se pulsa cada vez, sino una
   * conversación seguida. El ciclo es: escuchar -> callarse al oír el final de la frase ->
   * pensar -> hablar -> VOLVER A ESCUCHAR. Y así hasta que se apague.
   * OJO: hay que parar el micro antes de hablar. Si no, se oye a sí mismo. */
  var conversando = false;
  function pintaConv() {
    var b = $('conversar');
    b.classList.toggle('on', conversando);
    b.textContent = conversando ? 'Conversación encendida' : 'Conversación apagada';
    document.body.classList.toggle('conversando', conversando);
    if (conversando) $('nota').textContent = 'Conversación encendida: habla, te contesto, y para ' +
      'seguir toca la pantalla DONDE SEA. El navegador exige un toque para abrir el micrófono.';
  }
  /* ------------------------------------------------- EL PERMISO DEL MICRÓFONO
   * Eric, 2-12-2026: "le doy a conversación encendida, se abre, pero se apaga de golpe y ya no le
   * puedes volver a dar al botón".
   * LA CAUSA ESTABA AQUÍ MISMO: cuando el micrófono venía denegado, el código hacía
   * `dictado = null`, y a partir de ahí el botón de conversación ya no hacía NADA en toda la
   * sesión. O sea que un "no" de una vez dejaba el panel mudo para siempre, aunque el permiso se
   * volviera a dar. Un permiso denegado NO es una avería permanente: se puede volver a conceder.
   * LO QUE SE HACE AHORA:
   *   1. No se anula nunca el dictado.
   *   2. Se PIDE el permiso con la capacidad `permissions` (que va incorporada, no hay que
   *      declararla), que es lo que saca el diálogo. Eso antes no se hacía en ningún sitio.
   *   3. Si aun así no hay manera, aparece un botón que ABRE el panel de permisos del propio
   *      artifact, que es donde Eric puede volver a activarlo con la mano. */
  var yaPedido = false;
  function conPermisos(hazlo) {
    try {
      claude.use('permissions').then(function (p) { hazlo(p || null); }, function () { hazlo(null); });
    } catch (e) { hazlo(null); }
  }
  function pideMicro(luego) {
    if (yaPedido) { luego(false); return; }      // pedirlo dos veces es dar la lata y no sale nada
    yaPedido = true;
    conPermisos(function (p) {
      if (!p) { luego(false); return; }
      try {
        p.request(['dictation']).then(function () { luego(true); }, function () { luego(false); });
      } catch (e) { luego(false); }
    });
  }
  /* LA OTRA PUERTA. El panel ya traía el micrófono del propio navegador como respaldo, pero sólo
     lo usaba si Claude no daba la capacidad. Si Claude LA DABA y luego fallaba al abrirla —que es
     lo que le pasa a Eric— el respaldo no se llegaba a probar nunca. Ahora sí. */
  var deClaude = true, otroProbado = false;
  function pruebaElOtroMicro(codigo) {
    if (!deClaude || otroProbado) { avisaSinMicro(codigo); return; }
    otroProbado = true;
    var otro = null;
    try { otro = microDelNavegador(); } catch (e) {}
    if (!otro) { avisaSinMicro(codigo); return; }
    deClaude = false;
    enganchaDictado(otro);
    $('nota').textContent = 'El micrófono de Claude no se abre aquí. Pruebo con el del propio ' +
      'navegador: dale otra vez a Conversación.';
  }
  /* QUE LO DIGA EN VOZ ALTA (2-12-2026). Mientras no se sepa POR QUÉ no se abre el micrófono,
     cualquier arreglo es adivinar, así que el motivo tiene que llegarle a Eric sí o sí. Y la
     notita de abajo no vale: es pequeña y queda fuera de la pantalla del móvil. Como LA VOZ DE
     SALIDA SÍ FUNCIONA (eso está comprobado: lee las respuestas), el aviso se DICE en voz alta y
     además se deja escrito en grande en el centro, donde está la respuesta. */
  function avisaSinMicro(codigo) {
    $('permiso').hidden = false;
    var motivo = codigo || 'desconocido';
    var corto = 'No consigo abrir el micrófono. El motivo es: ' + motivo + '.';
    $('respuesta').textContent = corto;
    $('nota').textContent = corto + ' Mira también el candado de Chrome, al lado de la dirección: ' +
      'el micrófono tiene que estar permitido para claude.ai. Mientras tanto, escríbeme aquí abajo.';
    /* se dice aunque la voz esté apagada: este aviso es justo el que no se puede perder */
    try { if (vozApi) vozApi.speak(corto + ' Te lo he dejado escrito en el centro del panel.'); } catch (e) {}
  }
  $('permiso').addEventListener('click', function () {
    conPermisos(function (p) {
      if (!p) { $('nota').textContent = 'Aquí no puedo tocar los permisos. Escríbeme.'; return; }
      var seguir = function () {
        yaPedido = false;
        $('nota').textContent = 'A ver si ahora. Dale a Conversación.';
        $('permiso').hidden = true;
      };
      try {
        p.manage().then(seguir, function () {
          /* si no se abre el panel, al menos que sepa dónde mirar */
          $('nota').textContent = 'Abre el menú del panel (los tres puntos) y entra en Permisos ' +
            'para darle al micrófono.';
        });
      } catch (e) { seguir(); }
    });
  });

  var reintentos = 0;
  function escuchaYa() {
    if (!conversando || !dictado || modo === 'oyendo') return;
    dictado.start().then(function () { reintentos = 0; }, function (e) {
      var c = (e && e.code) || 'desconocido';
      if (c === 'not_granted') {
        /* OJO CON EL BUCLE (2-12-2026). El primer arreglo pedía el permiso cada vez que fallaba,
           y como seguía fallando se quedaba dando vueltas: "le doy, hace el intento, se
           desconecta, me vuelve a pedir permiso, le doy, otra vez". Eso es peor que no hacer
           nada. Ahora: se pide UNA sola vez en toda la sesión; si tampoco, se prueba el OTRO
           micrófono (el del navegador, que es una puerta distinta); y si tampoco, se para y se
           dice el código del error, en vez de seguir insistiendo. */
        conversando = false; pintaConv();
        form.hidden = false;
        if (!yaPedido) {
          pideMicro(function (ok) {
            if (!ok) { pruebaElOtroMicro(c); return; }
            conversando = true; pintaConv();
            $('permiso').hidden = true;
            escuchaYa();
          });
        } else {
          pruebaElOtroMicro(c);
        }
        return;
      }
      if (reintentos < 3) {            // a veces sólo hace falta darle un respiro
        reintentos++;
        setTimeout(escuchaYa, 400 * reintentos);
        return;
      }
      reintentos = 0;
      $('nota').textContent = c === 'no_gesture'
        ? 'El navegador no deja abrir el micrófono solo: toca la pantalla DONDE SEA y sigo escuchando.'
        : 'No he podido volver a abrir el micrófono (' + c + '). Toca la pantalla y seguimos.';
    });
  }
  function sigueConv() {
    estado('listo');
    if (!conversando) return;
    // Se intenta solo por si cuela; si el navegador pide un toque, queda la pantalla entera.
    setTimeout(escuchaYa, 300);
  }
  /* Con la conversación encendida, un toque EN CUALQUIER PARTE de la pantalla vuelve a abrir el
   * micro. Es la vuelta al no_gesture: el toque existe, pero no hay que acertarle a nada. */
  function tocaYSigue(ev) {
    if (!conversando || !dictado || modo !== 'listo') return;
    if (ev.target.closest && ev.target.closest('button, a, input, #casa')) return;
    dictado.start().then(function () { reintentos = 0; }, function () {});
  }
  document.addEventListener('pointerdown', tocaYSigue, true);

  var ROTULO_ESTADO = {
    trabajando: ['Trabajando ahora', 'var(--claro)'],
    espera: ['Esperando su hora', 'var(--verde)'],
    tarde: ['Se le ha pasado la hora', 'var(--cobre)'],
    error: ['Ha dado error', 'var(--rojo)'],
    mano: ['Se ejecuta cuando lo pides', 'var(--gris)']
  };
  function contar(b) {
    var r = ROTULO_ESTADO[b.estado] || ROTULO_ESTADO.mano;
    var p = [b.nombre + '. ' + r[0] + '.'];
    if (b.sala) p.push('Está en ' + b.sala.nombre + '.');
    if (b.horario) p.push('Corre ' + b.horario.toLowerCase() + '.');
    p.push(b.ult ? 'La última vez fue ' + hace(b.ult.d) + ' y acabó ' + b.ult.estado + '.'
                 : 'Todavía no ha anotado ninguna ejecución.');
    return p.join(' ');
  }
  function ficha(b, hablado) {
    var r = ROTULO_ESTADO[b.estado] || ROTULO_ESTADO.mano;
    var h = ['<span class="sala">' + esc(b.sala ? b.sala.nombre : 'Sin estancia asignada') +
             (b.sitio === DESCANSO ? ' · ahora en descanso' : '') + '</span>',
             '<h3>' + esc(b.nombre) + '</h3>',
             '<span class="sem" style="color:' + r[1] + '"><i style="background:' + r[1] +
             ';box-shadow:0 0 8px ' + r[1] + '"></i>' + esc(r[0]) + '</span>',
             '<p style="margin:0;font-size:13.5px">' + esc(b.que) + '</p>'];
    if (b.horario) h.push('<span class="dato"><b>Horario</b>' + esc(b.horario) + '</span>');
    if (b.donde) h.push('<span class="dato"><b>Dónde</b>' + esc(b.donde) + '</span>');
    if (b.ult) {
      h.push('<span class="dato"><b>Última</b>' + esc(hace(b.ult.d) + ' · ' + b.ult.estado) + '</span>');
      if (b.ult.det) h.push('<span class="dato"><b>Hizo</b>' + esc(String(b.ult.det).slice(0, 220)) + '</span>');
    } else h.push('<span class="dato"><b>Última</b>sin ejecuciones anotadas</span>');
    if (b.tipo !== 'Automático') h.push('<p class="nota">No corre solo: se lo pides a Jarvis en Google Chat.</p>');
    $('ficha').innerHTML = h.join('');
    $('fichaPie').textContent = b.id;
    if (hablado) {
      $('respuesta').textContent = contar(b);
      $('chip').hidden = true;
      if (vozOn && vozApi) { estado('hablando'); hablar(contar(b)).catch(function () { estado('listo'); }); }
    }
  }

  function reloj() {
    var d = new Date();
    $('reloj').textContent =
      d.toLocaleDateString('es-ES', { weekday: 'short', day: '2-digit', month: 'short' })
        .replace(/\./g, '').toUpperCase() + '  ' +
      d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
  reloj(); setInterval(reloj, 1000);

  /* ------------------------------------------------------------- más paneles */
  function pinta(id, filas, vacio) {
    $(id).innerHTML = filas.length ? filas.join('') : '<p class="vacio">' + esc(vacio) + '</p>';
  }
  function revisables() {
    return datos.revisar.filter(function (x) {
      return (x[0] || x[1] || x[4]) && String(x[4] || '').indexOf('ERROR') !== 0;
    });
  }
  function pintaObras() {
    var obras = datos.obras.filter(function (o) { return o[0]; }).slice().sort(function (a, b) {
      return num(b[10]) - num(a[10]) || num(b[1]) - num(a[1]);
    });
    pinta('obras', obras.slice(0, 40).map(function (o) {
      var al = num(o[10]), ped = num(o[1]), alb = num(o[2]);
      return '<div class="f"><span class="pt ' + (al >= 5 ? 'mal' : (al > 0 ? 'ojo' : 'ok')) + '"></span>' +
        '<span class="txt"><b>' + esc(o[0]) + '</b><small>' + esc(o[9] || (ped + ' pedidos')) + '</small>' +
        '<span class="barrita"><i style="width:' + (ped ? Math.round(alb / ped * 100) : 0) + '%"></i></span>' +
        '</span><span class="der">' + (al || '·') + '</span></div>';
    }), 'La pestaña "Resumen por obra" está vacía.');
    $('obrasN').textContent = obras.length;
    cifras();
  }
  function pintaRevisar() {
    var r = revisables();
    pinta('facturas', r.slice(-30).reverse().map(function (x) {
      return '<div class="f"><span class="pt ojo"></span><span class="txt">' +
        '<b>' + esc(x[1] || 'Sin proveedor') + (x[2] ? ' · ' + esc(x[2]) : '') + '</b>' +
        '<small>' + esc(String(x[4] || '').slice(0, 110)) + '</small></span>' +
        '<span class="der">' + esc(eur(num(x[3]))) + '</span></div>';
    }), 'Nada que revisar.');
    $('facturasN').textContent = r.length;
    cifras();
  }
  function pintaEjec() {
    pinta('ejecuciones', datos.ejecuciones.filter(function (e) { return e[0]; }).slice(-25).reverse()
      .map(function (e) {
        return '<div class="f"><span class="pt ' + (String(e[2]) === 'Error' ? 'mal' : 'ok') + '"></span>' +
          '<span class="txt"><b>' + esc(e[1]) + '</b><small>' + esc(String(e[4] || '').slice(0, 120)) +
          '</small></span><span class="der">' + esc(hace(cuando(e[0])) || String(e[0] || '').slice(0, 10)) +
          '</span></div>';
      }), 'Sin ejecuciones anotadas.');
    $('ejecN').textContent = datos.ejecuciones.length;
  }
  function cifras() {
    var obras = datos.obras.filter(function (o) { return o[0] && o[0] !== 'Sin obra'; });
    var sum = function (i) { return datos.obras.reduce(function (t2, o) { return t2 + num(o[i]); }, 0); };
    var mal = bichos.filter(function (b) { return b.estado === 'error' || b.estado === 'tarde'; }).length;
    var c = [['Obras abiertas', obras.length, 'var(--tinta)'], ['Pedidos', sum(1), 'var(--tinta)'],
             ['Con albarán', sum(2), 'var(--verde)'], ['Avisos', sum(10), 'var(--cobre)'],
             ['Por revisar', revisables().length, 'var(--cobre)'],
             ['Agentes mal', mal, mal ? 'var(--rojo)' : 'var(--verde)']];
    $('cifras').innerHTML = c.map(function (x) {
      return '<div class="cifra"><b style="color:' + x[2] + '">' + x[1] + '</b><span>' + esc(x[0]) + '</span></div>';
    }).join('');
    $('resumenPie').textContent = 'leído a las ' +
      new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  }

  /* ---------------------------------------------------- conectar con Sheets */
  var FALLO = {
    needs_reauth: 'Vuelve a conectar Google Sheets en claude.ai → Ajustes → Conectores.',
    server_not_connected: 'Añade el conector de Google Sheets en claude.ai → Ajustes → Conectores.',
    selection_required: 'Tienes varias conexiones de Google Sheets. Elige una cuando te lo pregunte.',
    not_in_manifest: 'No le has dado permiso a esta página para usar Google Sheets.',
    blocked_by_policy: 'Tu organización bloquea este conector.',
    approval_required: 'Necesita que apruebes el acceso a Google Sheets.',
    tool_error: 'Google Sheets ha contestado con un error al leer esta hoja.',
    consent_required: 'Falta tu permiso para usar Google Sheets en esta página.'
  };
  var DUROS = ['needs_reauth', 'server_not_connected', 'not_in_manifest', 'blocked_by_policy',
               'approval_required', 'consent_required', 'selection_required'];
  function fallo(id, titulo, e) {
    var c = $(id);
    if (!c) return;
    if (DUROS.indexOf(e.code) < 0 && c.querySelector('.f')) return;
    c.innerHTML = '<p class="aviso"><b>' + esc(titulo) + '</b>' +
      esc(FALLO[e.code] || ('No he podido leer esta hoja (' + e.code + ').')) + '</p>';
  }


  /* ----------------------------------------------------- QUE LA MUEVAN HABLANDO
   * Eric, 3-12-2026: "que se pueda mover dentro de ella para que me lo enseñe según lo que yo le
   * pido". Esto es lo que traduce un nombre dicho de viva voz ("el taller", "Contabilidad",
   * "Lanette", "sal fuera") en un movimiento de la vista.
   * VIVE AQUÍ DENTRO a propósito: desde fuera no se puede señalar una estancia, porque eso es
   * cosa de variables internas del dibujo. Así la página sólo tiene que decir QUÉ quiere ver, y
   * el dibujo se encarga del CÓMO.
   * Devuelve lo que ha encontrado, o null si no ha entendido el sitio: la página decide entonces
   * si decir algo o callarse. */
  function sinTildes(x) {
    return String(x || '').toLowerCase()
      .replace(/[áàä]/g, 'a').replace(/[éèë]/g, 'e').replace(/[íìï]/g, 'i')
      .replace(/[óòö]/g, 'o').replace(/[úùü]/g, 'u').replace(/ñ/g, 'n');
  }
  /* Las palabras con las que Eric llama a cada estancia. Se buscan dentro de la frase, así que
   * "enséñame el taller" o "¿qué pasa en el almacén?" valen igual. */
  var APODOS = {
    'plan-corte':     ['taller', 'sierra', 'corte', 'cortes', 'plan de corte', 'seccionadora'],
    'retales':        ['almacen', 'retales', 'retal', 'planchas', 'tableros'],
    'pedido-equip':   ['compras', 'pedidos', 'pedido', 'equip', 'proveedor', 'proveedores'],
    'facturas-hoja':  ['contabilidad', 'facturas', 'factura', 'facturacion'],
    'facturas-drive': ['recepcion', 'entrada', 'drive'],
    'emparejar-docs': ['archivo', 'albaranes', 'albaran', 'documentos', 'papeles'],
    'nota-pedidos':   ['estudio', 'presupuestos', 'presupuesto', 'notas', 'nota de visita'],
    'resumen-diario': ['despacho', 'resumen', 'diario', 'parte del dia'],
    '__centro':       ['centro de mando', 'centro', 'mando', 'nucleo'],
    '__descanso':     ['descanso', 'parados', 'quietos', 'zona de descanso']
  };
  function mira(loDicho) {
    var txt = sinTildes(loDicho), i, k;
    if (!txt) return null;

    /* 1. salir fuera.
       SIN EXPRESIONES CON BARRAS: aquí la primera versión usaba \b (marca de palabra) y el
       escape acabó interpretándose DOS veces —una al escribir este archivo y otra al generar
       urbanizacion.js—, así que lo que quedaba en la regla era un carácter de RETROCESO
       invisible y no casaba nunca. Se veía igual en el código y no funcionaba. Así que esto se
       hace partiendo la frase en palabras, que no necesita escapes de ninguna clase. */
    var palabras = txt.split(/[^a-z0-9]+/);
    var FUERA = ['fuera', 'salir', 'sal', 'conjunto', 'urbanizacion', 'general', 'atras', 'todas'];
    for (i = 0; i < palabras.length; i++) {
      if (FUERA.indexOf(palabras[i]) >= 0) {
        salir();
        return { que: 'fuera', nombre: 'el conjunto' };
      }
    }

    /* 2. una empresa por su nombre */
    for (i = 0; i < EMPRESAS.length; i++) {
      var E = EMPRESAS[i];
      var nom = sinTildes(E.nombre).split(' ')[0];
      /* EL DICTADO PARTE LOS NOMBRES RAROS: "Lanette" le sale como "la nette" o "la Net", y
         "Futurey" como "futuro y". Por eso se compara también con la frase SIN ESPACIOS, y con
         los primeros cinco caracteres, que es lo que el dictado suele acertar. */
      var pegado = txt.split(' ').join('');
      var trozo = nom.slice(0, 5);
      if (nom.length > 3 && (txt.indexOf(nom) >= 0 || pegado.indexOf(nom) >= 0 ||
                             (trozo.length >= 4 && pegado.indexOf(trozo) >= 0))) {
        if (VISTA === 'dentro' && E.id !== 'ktorce') salir();
        if (E.dentro) { EMPRESA_VISTA = E; entrar(E); }
        else { EMPRESA_VISTA = E; if (typeof fichaEmpresa === 'function') fichaEmpresa(E); }
        return { que: 'empresa', id: E.id, nombre: E.nombre };
      }
    }

    /* 3. una estancia: si hace falta, se entra primero en KTORCE, que es la que tiene dentro */
    for (k in APODOS) {
      if (!APODOS.hasOwnProperty(k)) continue;
      var apodos = APODOS[k];
      for (i = 0; i < apodos.length; i++) {
        if (txt.indexOf(sinTildes(apodos[i])) < 0) continue;
        var S = null;
        for (var j = 0; j < SALAS.length; j++) if (SALAS[j].id === k) S = SALAS[j];
        if (!S) continue;
        if (VISTA !== 'dentro') {
          var K = null;
          for (var m = 0; m < EMPRESAS.length; m++) if (EMPRESAS[m].id === 'ktorce') K = EMPRESAS[m];
          if (K) { EMPRESA_VISTA = K; entrar(K); }
        }
        salaElegida = S;
        var b = agenteDe(S);
        if (b) { elegido = b; ficha(b, true); }
        else { elegido = null; if (typeof fichaSala === 'function') fichaSala(S); }
        return { que: 'estancia', id: S.id, nombre: S.nombre };
      }
    }
    return null;
  }

  /* Lo que la página necesita tocar desde fuera. */
  raiz.URBANIZACION = {
    pintar: pintar,
    entrar: entrar,
    salir: salir,
    camara: camara,
    SALAS: SALAS,
    EMPRESAS: EMPRESAS,
    salaEn: salaEn,
    empresaEn: empresaEn,
    agenteEn: typeof agenteEn === 'function' ? agenteEn : null,
    elige: function (E) { if (typeof fichaEmpresa === 'function' && E) fichaEmpresa(E); },
    construir: construir,
    mira: mira,
    mover: typeof mover === 'function' ? mover : null,
    cifras: typeof cifras === 'function' ? cifras : null,
    datos: function (d) { if (d) { for (var k in d) if (d[k]) datos[k] = d[k]; } return datos; },
    sitioCirculo: sitioCirculo,
    vista: function () { return VISTA; },
    momento: function (m) { if (m) MOMENTO = m; return MOMENTO; },
    lienzo: function (ctx, ancho, alto) { g = ctx; return { ANCHO: ANCHO, ALTO: ALTO }; },
    reloj: function (n) { t = n; },
    /* Para volver a ponerlo en marcha cuando el lienzo vuelve a la pagina (17-12-2026).
       `andando` dice si hay un bucle vivo, que es lo que mira la prueba. */
    animar: animarYa,
    andando: function () { return animando; }
  };
})(window);
