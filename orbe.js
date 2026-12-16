/* EL ORBE DE JARVIS · KTORCE KEY CONTRACT S.L.
 *
 * Este archivo dibuja el orbe y NADA MAS: ni escucha, ni habla, ni sabe de donde salen las
 * respuestas. Eso es a proposito, porque el orbe lo usan dos sitios distintos:
 *   - la pagina de voz (jarvis_voz.html), que habla con el cerebro de Jarvis, y
 *   - la app (eyght), que habla por el portal con el carnet de Google.
 * Mientras el orbe no sepa nada de eso, los dos pueden usar el mismo, y lo que se arregle
 * aqui queda arreglado en los dos a la vez.
 *
 * COMO SE USA:
 *     var orbe = montaOrbe(document.getElementById("orbe"));
 *     orbe.modo("oyendo");      // listo | oyendo | pensando | hablando
 *     orbe.golpe(0.45);         // una palabra dicha u oida: un golpe de luz
 *     if (orbe.modo() === "hablando") { ... }
 *
 * El dibujo empieza solo en cuanto se monta y no para: el giro va siempre igual, hable o no
 * (atarlo a la voz hacia que la rueda diera tirones).
 *
 * PORTABLE: es un .js suelto, sin librerias ni montador. Se abre y se lee tal cual.
 */
function montaOrbe(lienzo) {
  if (!lienzo || !lienzo.getContext) return { modo: function () { return 'listo'; }, golpe: function () {} };

  /* ------------------------------------------------------------------ el orbe */
  var orbe = lienzo, o = orbe.getContext('2d');
  /* EL ORBE: el HUD de los vídeos, pero de KTORCE (Eric, 2-12-2026, con dos fotos delante).
     De la primera foto salió la forma: CIRCUNFERENCIAS PERFECTAS. Aros finos y brillantes, arcos
     partidos que giran, bandas de marcas de escala a tramos. Nada se deforma; lo que cambia es
     el giro y el brillo.
     De la segunda salió el fondo: "con la bola del mundo y el logo de eyght, y ponlo en verde si
     juega con el verde el blanco y la madera". Así que dentro de los aros no hay un rótulo: está
     la Tierra girando con el símbolo de EYGHT WORLD delante, que es la marca de verdad.
     El cian de la foto pasa a VERDE, y el naranja de la foto pasa a MADERA. Es la misma pieza
     en los colores de la casa.
     La voz entra por los DESTELLOS DE LUZ (uno por palabra) y por las marcas de escala, que se
     alargan como un ecualizador puesto en redondo. El GIRO NO: gira siempre igual, hable o no,
     porque atarlo a la voz hacía que la rueda diera tirones. La geometría no se toca. */
  /* UN SOLO VERDE, SIEMPRE EL MISMO (Eric, 2-12-2026: "el color verde quiero el mismo siempre
     [...] en escuchando queda feo naranja"). Antes cada estado tenía su tono y quedaba como si
     la pantalla cambiara de humor. El estado se lee en el rótulo y en los destellos, no en el
     color. Se deja la tabla por estados para poder tocar uno suelto si alguna vez hace falta,
     pero hoy los cuatro son el verde de la casa. */
  var VERDE    = '#8FA862';        // el verde de KTORCE, y punto
  var TONO     = { listo:VERDE, oyendo:VERDE, pensando:VERDE, hablando:VERDE };
  var MADERA   = '#C89A5C';        // el acento, donde la foto llevaba naranja
  var HUESO    = '#E8EDE0';        // el blanco de la casa
  var LUZ      = '#D8EFA8';        // el verde claro de los destellos: luz, no pintura
  var modo = 'listo', t = 0, energia = 0;
  /* El sorteo de siempre: para el mismo número da el mismo resultado, pero sin orden aparente.
     Sirve para que cada marca de escala tenga su propio vaivén y no se muevan todas a la vez. */
  function sorteo(x) { var n = Math.sin(x * 12.9898) * 43758.5453; return n - Math.floor(n); }
  function tinte(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n>>16)&255) + ',' + ((n>>8)&255) + ',' + (n&255) + ',' + a + ')';
  }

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
  var LOGO_EYGHT = [
    [-0.5,0.5182, -0.4985,0.4527, -0.4932,0.3826, -0.4777,0.2809, -0.4657,0.2295, -0.4538,0.189, -0.4418,0.1558, -0.4197,0.1075, -0.4025,0.0789, -0.3802,0.0504, -0.3578,0.0291, -0.3344,0.0135, -0.2987,0.0005, -0.2629,0.0005, -0.2299,0.0104, -0.2057,0.0228, -0.1763,0.0446, -0.1481,0.0722, -0.1224,0.1038, -0.0785,0.175, -0.034,0.2736, 0.0059,0.3884, 0.0428,0.5202, 0.0794,0.6776, 0.1233,0.891, 0.1579,0.8453, 0.1974,0.811, 0.2371,0.7923, 0.2792,0.7882, 0.3218,0.798, 0.3589,0.8203, 0.3988,0.8608, 0.4287,0.905, 0.454,0.8302, 0.4736,0.7414, 0.4852,0.6474, 0.4889,0.5488, 0.4841,0.4413, 0.471,0.3411, 0.45,0.2492, 0.4367,0.2066, 0.4206,0.1651, 0.401,0.1251, 0.3837,0.0971, 0.3641,0.0717, 0.3425,0.0504, 0.298,0.0255, 0.2585,0.0213, 0.2175,0.0348, 0.1782,0.066, 0.149,0.1033, 0.1139,0.1661, 0.1363,0.1168, 0.1667,0.0696, 0.2027,0.0322, 0.2343,0.013, 0.2611,0.0062, 0.3041,0.0104, 0.3362,0.026, 0.3698,0.0566, 0.3946,0.0883, 0.413,0.1199, 0.4394,0.1797, 0.4522,0.217, 0.4668,0.2695, 0.4788,0.325, 0.4878,0.3801, 0.4959,0.4585, 0.4985,0.5104, 0.4983,0.5976, 0.4945,0.6573, 0.4878,0.7175, 0.4788,0.771, 0.4642,0.8339, 0.4431,0.8993, 0.4306,0.9283, 0.4271,0.9278, 0.3901,0.8702, 0.353,0.8323, 0.3109,0.8074, 0.274,0.7991, 0.233,0.8043, 0.1948,0.823, 0.1566,0.8567, 0.1222,0.9029, 0.0705,0.6604, 0.0351,0.5161, -0.0017,0.391, -0.0404,0.2845, -0.0857,0.1879, -0.1283,0.122, -0.1745,0.0722, -0.1987,0.0535, -0.228,0.0374, -0.2557,0.0286, -0.2814,0.0265, -0.3113,0.0312, -0.3322,0.0405, -0.3589,0.0597, -0.3824,0.0846, -0.3983,0.1069, -0.4212,0.149, -0.4413,0.1983, -0.454,0.2393, -0.4675,0.2965, -0.4764,0.3484, -0.4832,0.4055, -0.4869,0.459, -0.4878,0.5343, -0.4856,0.5846, -0.4806,0.6371, -0.4773,0.6542, -0.0951,0.6542, -0.0938,0.6604, -0.1012,0.6999, -0.1182,0.7741, -0.1377,0.8333, -0.163,0.8899, -0.188,0.9309, -0.2147,0.9626, -0.2411,0.9839, -0.2674,0.9964, -0.3019,1, -0.3244,0.9932, -0.3551,0.9745, -0.3774,0.9533, -0.4016,0.9216, -0.4315,0.8681, -0.4544,0.811, -0.466,0.7741, -0.4804,0.715, -0.4895,0.6615, -0.4961,0.6018],
    [-0.4764,0.6677, -0.4634,0.7342, -0.445,0.7975, -0.4278,0.8421, -0.4084,0.8816, -0.3844,0.919, -0.3565,0.9502, -0.3233,0.9725, -0.2976,0.9792, -0.2666,0.9782, -0.2393,0.9657, -0.2099,0.9413, -0.1804,0.904, -0.1558,0.8603, -0.1305,0.7996, -0.1102,0.7305, -0.0997,0.6802, -0.0982,0.6636, -0.4758,0.6636]
  ];

  /* --- las piezas con las que se dibuja el HUD --- */
  var cx = 0, R = 0, C = TONO.listo, u1 = 1;   // centro, radio y grosor base, para no pasarlos mil veces

  function aro(r, grosor, alfa, brillo, color) {
    o.beginPath(); o.arc(cx, cx, r, 0, Math.PI*2);
    o.strokeStyle = tinte(color || C, alfa); o.lineWidth = grosor * u1;
    o.shadowBlur = brillo ? 14 * u1 : 0; o.shadowColor = tinte(color || C, 0.8);
    o.stroke(); o.shadowBlur = 0;
  }
  /* Un aro partido: trozos de circunferencia girando juntos. Los trozos van en vueltas (0 a 1),
     que es más fácil de leer que los radianes: [dónde empieza, cuánto ocupa]. */
  function partido(r, trozos, vuelta, grosor, alfa, brillo, color) {
    var TAU = Math.PI*2;
    o.strokeStyle = tinte(color || C, alfa); o.lineWidth = grosor * u1; o.lineCap = 'butt';
    o.shadowBlur = brillo ? 12 * u1 : 0; o.shadowColor = tinte(color || C, 0.9);
    for (var i = 0; i < trozos.length; i++) {
      var a0 = (trozos[i][0] + vuelta) * TAU, a1 = a0 + trozos[i][1] * TAU;
      o.beginPath(); o.arc(cx, cx, r, a0, a1); o.stroke();
    }
    o.shadowBlur = 0;
  }
  /* La banda de marcas de escala. Es por donde entra la voz: con energía se alargan y brillan,
     cada una a su ritmo. Los sectores son los huecos: en la foto la escala tampoco da toda la
     vuelta seguida, va a tramos. */
  function escala(r, cuantas, largo, vuelta, grosor, alfa, E, reactiva, sectores) {
    var TAU = Math.PI*2;
    o.lineCap = 'butt'; o.lineWidth = grosor * u1;
    for (var i = 0; i < cuantas; i++) {
      var sitio = i / cuantas;
      if (sectores) {
        var dentro = false;
        for (var k = 0; k < sectores.length; k++) {
          var d = sitio - sectores[k][0];
          if (d < 0) d += 1;
          if (d <= sectores[k][1]) { dentro = true; break; }
        }
        if (!dentro) continue;
      }
      var ang = (sitio + vuelta) * TAU;
      var l = largo, a = alfa;
      if (reactiva) {
        var s1 = sorteo(i * 2.3), s2 = sorteo(i * 7.1 + 5);
        var v = Math.sin(t * (0.05 + s1 * 0.09) + s2 * TAU) * 0.5 + 0.5;   // 0 a 1, cada una la suya
        l = largo * (0.45 + 0.55 * v) + largo * E * 2.6 * v;
        a = alfa + E * 0.45 * v;
      }
      var cosA = Math.cos(ang), sinA = Math.sin(ang);
      o.beginPath();
      o.moveTo(cx + cosA * r, cx + sinA * r);
      o.lineTo(cx + cosA * (r + l), cx + sinA * (r + l));
      o.strokeStyle = tinte(C, Math.min(0.95, a));
      o.stroke();
    }
  }

  /* --- LA BOLA DEL MUNDO ---
   * Proyección ortográfica, que es la de mirar un globo desde lejos: un punto de la Tierra cae
   * donde lo verías, y si queda en la cara de atrás no se pinta. El eje va inclinado 20 grados,
   * como el de verdad, para que no parezca una diana.
   * Los contornos son los de Natural Earth que ya usa el panel de EYGHT WORLD: UN dato, no dos
   * copias que luego se separan. */
  var INCLINA = 20 * Math.PI/180, SENO_I = Math.sin(INCLINA), COSENO_I = Math.cos(INCLINA);
  function puntoTierra(lat, lon, r) {
    var la = lat * Math.PI/180, lo = lon * Math.PI/180, cl = Math.cos(la);
    var X = cl * Math.sin(lo), Y = Math.sin(la), Z = cl * Math.cos(lo);
    var Y2 = Y * COSENO_I + Z * SENO_I;          // inclinar el eje hacia quien mira
    var Z2 = Z * COSENO_I - Y * SENO_I;
    return { x: X * r, y: -Y2 * r, visible: Z2 > 0 };
  }
  /* Un meridiano o un paralelo, sólo el trozo que se ve. */
  function reticula(r, gir, lat, lon) {
    var primero = true, i, p;
    o.beginPath();
    for (i = 0; i <= 72; i++) {
      if (lat === null) p = puntoTierra(-90 + i * 2.5, lon + gir, r);
      else              p = puntoTierra(lat, -180 + i * 5 + gir, r);
      if (!p.visible) { primero = true; continue; }
      if (primero) { o.moveTo(cx + p.x, cx + p.y); primero = false; }
      else o.lineTo(cx + p.x, cx + p.y);
    }
    o.stroke();
  }

  /* LA TIERRA FIRME, RECORTADA COMO ES DEBIDO.
   * Aquí estaba "la sombra cuadrada que pasa por encima del mapa" que vio Eric el 2-12-2026, y
   * conviene dejar escrito por qué salía: antes, los puntos de un contorno que caían en la cara
   * de atrás se empujaban al borde del disco. Con un continente pequeño eso cuela, pero Eurasia
   * y la Antártida dan la vuelta entera al planeta, así que medio contorno estaba detrás y al
   * empujarlo al borde el relleno se cerraba CRUZANDO el disco: una banda oscura atravesando el
   * mapa. No era una sombra, era un continente mal cosido.
   * Lo correcto es esto: se parte el contorno en los TRAMOS que de verdad se ven, y cada tramo
   * se cierra siguiendo el BORDE del planeta (por el camino corto), que es por donde pasa de
   * verdad la línea del horizonte. */
  function tierraFirme(r, gir, alfa) {
    var i, j, k, m;
    o.fillStyle = tinte(C, alfa);
    for (i = 0; i < CONTINENTES.length; i++) {
      var cn = CONTINENTES[i], n = cn.length / 2, ps = [], hay = false, todos = true;
      for (j = 0; j < n; j++) {
        var p = puntoTierra(cn[j*2], cn[j*2+1] + gir, r);
        if (p.visible) hay = true; else todos = false;
        ps.push(p);
      }
      if (!hay) continue;                       // está entera en la cara de atrás
      if (todos) { rellenaTramo(ps, r, false); continue; }

      /* se empieza justo donde asoma por el horizonte, para no partir un tramo por la mitad */
      var arranque = -1;
      for (k = 0; k < n; k++) {
        if (ps[k].visible && !ps[(k - 1 + n) % n].visible) { arranque = k; break; }
      }
      if (arranque < 0) { rellenaTramo(ps, r, false); continue; }
      var tramo = [];
      for (m = 0; m < n; m++) {
        var idx = (arranque + m) % n;
        if (ps[idx].visible) tramo.push(ps[idx]);
        else if (tramo.length) { rellenaTramo(tramo, r, true); tramo = []; }
      }
      if (tramo.length) rellenaTramo(tramo, r, true);
    }
  }
  /* Pinta un tramo. Si va cortado, se cierra por el borde del planeta. */
  function rellenaTramo(pts, r, cortado) {
    if (pts.length < 3) return;
    var i;
    o.beginPath();
    o.moveTo(cx + pts[0].x, cx + pts[0].y);
    for (i = 1; i < pts.length; i++) o.lineTo(cx + pts[i].x, cx + pts[i].y);
    if (cortado) {
      var ult = pts[pts.length - 1];
      var a1 = Math.atan2(ult.y, ult.x), a0 = Math.atan2(pts[0].y, pts[0].x);
      /* por el camino corto: el largo se iría por el otro lado del planeta */
      var vuelta = a0 - a1;
      while (vuelta > Math.PI) vuelta -= Math.PI*2;
      while (vuelta < -Math.PI) vuelta += Math.PI*2;
      o.arc(cx, cx, r, a1, a1 + vuelta, vuelta < 0);
    }
    o.closePath();
    o.fill();
  }

  function bolaDelMundo(r, gir, E) {
    var TAU = Math.PI*2, i;
    /* el mar: casi nada, sólo lo justo para que se note que hay una esfera */
    var mar = o.createRadialGradient(cx - r*0.3, cx - r*0.35, r*0.1, cx, cx, r);
    mar.addColorStop(0, tinte(HUESO, 0.22 + E*0.10));
    mar.addColorStop(1, tinte(HUESO, 0.06));
    o.beginPath(); o.arc(cx, cx, r, 0, TAU); o.fillStyle = mar; o.fill();

    o.save();
    o.beginPath(); o.arc(cx, cx, r, 0, TAU); o.clip();

    tierraFirme(r, gir, 0.60 + E*0.22);

    /* la retícula, poca y muy tenue: sólo para que se lea el giro */
    o.strokeStyle = tinte(HUESO, 0.17 + E*0.08);
    o.lineWidth = Math.max(0.6, 0.9 * u1);
    for (i = -60; i <= 60; i += 30) reticula(r, gir, i, null);
    for (i = 0; i < 180; i += 45) reticula(r, gir, null, i);
    o.restore();

    /* SIN SOMBRA EN EL BORDE: Eric la quitó el 2-12-2026. Lo que recorta la bola contra el
       fondo es el filo, no una sombra. */
    aro(r, 1.2, 0.55, false, HUESO);
  }

  /* EL SÍMBOLO DE EYGHT WORLD, delante de la bola. Es el trazo del logo de verdad (el SVG de
     Eric), en u de -0,5 a 0,5 y v de 0 abajo a 1 arriba.

     EN MADERA, NO EN HUESO (Eric, 13-12-2026: *"Las letras ey del logo, salen en blanco, ponlas en
     el color que toca"*). En el logo de EYGHT el símbolo es de madera; aqui salia en hueso, que es
     el blanco de la casa, y un simbolo de marca del color equivocado es otra marca.
     Es madera LISA, no veteada: un trazo de canvas no tiene veta. La veta esta en el logo de
     verdad, el PNG; esto es el dibujo en movimiento, y a este tamaño la veta no se veria.
     El resplandor va tambien en madera: trazo de un color y luz de otro ensucia el borde.

     PISA UNA DECISION ANTERIOR, Y SE HACE A SABIENDAS: `hacer_icono.js` (lineas 100-105) deja las
     letras en hueso en la pieza de Jarvis *porque* lleva aros de madera alrededor, y en madera el
     centro se confunde con los aros. Este orbe TAMBIEN lleva aros de madera, asi que el riesgo es
     el mismo. Aqui no pasa por dos razones que alli no se daban: el simbolo va SOBRE LA BOLA, que
     es verde y azul, no sobre el fondo oscuro; y el orbe se dibuja grande, no a 192 px. Mirado en
     el movil el 13-12-2026 y se lee. El icono de Jarvis NO se ha tocado: sigue en hueso. Si algun
     dia se ve emborronado en una pantalla pequeña, el culpable es esto. */
  /* QUE SE LEA, QUE ES LO QUE NO PASABA (Eric, 16-12-2026: *"no se ve con la luz que tiene el
     orbe las letras ey en la bola mundo, no se aprecia bien"*). Mirado con los ojos, no deducido:
     se monto la pagina con el orbe solo y se amplio. Tres cosas lo tapaban a la vez, y hacen
     falta las tres, porque arreglando una sola seguia sin leerse:

     1. EL RESPLANDOR ERA DEL MISMO COLOR QUE EL TRAZO. Un halo de madera alrededor de un trazo de
        madera no separa nada: rellena los huecos de la "e" y de la "y" y se come el filo. Era lo
        que mas tapaba. Ahora el resplandor es la MITAD y se queda como brillo, no como relleno.
     2. EL SIMBOLO COMPETIA CON LOS AROS, que son del mismo color madera y estan justo alrededor.
        Con el trazo fino, el ojo no distinguia la marca de la decoracion. Se engrosa.
     3. NO TENIA SOBRE QUE APOYARSE: madera sobre el verde de los continentes tiene contraste de
        color, pero casi ninguno de luz, que es el que de verdad hace legible un trazo. Se pone
        detras un velo oscuro redondo y muy suave -no una caja, que se notaria el borde- y un
        contorno oscuro pegado al trazo.

     LO QUE NO SE TOCA, Y POR QUE: el color sigue siendo MADERA. Eric ya lo corrigio una vez el
     13-12 -*"Las letras ey del logo, salen en blanco, ponlas en el color que toca"*- y lo que
     pide ahora es verlo mejor, no cambiarlo otra vez. Aclararlo hacia el hueso seria desobedecer
     aquello para cumplir esto. */
  /* SE PROBO A UNIR LA "E" Y LA "Y" Y ERIC DIJO QUE NO. Lo pidio el 16-12-2026 -*"no puedes unir
     la punta de la y a la punta de la e?"*, luego *"formando un simbolo de infinito"*- y despues
     de verlo lo descarto el mismo dia: **"nada, dejalo como antes sin unir"**. Asi que el logo va
     como siempre, sin añadidos: ESTO NO ES UN OLVIDO, ES UNA DECISION SUYA. Antes de volver a
     proponerlo, preguntarselo.
     Lo que llego a probarse, por si algun dia lo pide otra vez, esta contado entero en
     JARVIS_Registro_y_Estado.md, y el codigo que lo dibujaba se recupera del historial de git
     (commits del 16-12-2026 sobre el puente). No hace falta volver a averiguar nada.
     LO QUE SI SE QUEDA es el arreglo de arriba, que las letras se lean: eso es otra cosa y esa
     si la dio por buena. */

  var LOGO_RATIO = 764 / 321;
  function simboloEyght(alto, alfa) {
    var ancho = alto * LOGO_RATIO, s, i, pts;
    o.save();
    o.lineJoin = 'round'; o.lineCap = 'round';

    /* EL VELO. Redondo y difuminado hasta nada, para que no se vea de donde sale: lo unico que
       hace es bajar la luz de la bola justo donde va el simbolo. Va con la opacidad del propio
       simbolo, asi que cuando el orbe se apaga, el velo se apaga con el. */
    var velo = o.createRadialGradient(cx, cx, 0, cx, cx, ancho * 0.62);
    velo.addColorStop(0,    'rgba(0,0,0,' + (0.50 * alfa).toFixed(3) + ')');
    velo.addColorStop(0.55, 'rgba(0,0,0,' + (0.34 * alfa).toFixed(3) + ')');
    velo.addColorStop(1,    'rgba(0,0,0,0)');
    o.beginPath(); o.arc(cx, cx, ancho * 0.62, 0, Math.PI * 2);
    o.fillStyle = velo; o.fill();

    /* Las dos pasadas: primero el contorno oscuro, encima la madera. El mismo recorrido dos
       veces, para no tener dos copias del dibujo que luego se desparejen. */
    var grueso = Math.max(2.0, 3.0 * u1);
    for (var pasada = 0; pasada < 2; pasada++) {
      if (pasada === 0) {
        o.strokeStyle = 'rgba(0,0,0,' + (0.55 * alfa).toFixed(3) + ')';
        o.lineWidth = grueso + Math.max(1.6, 2.4 * u1);
        o.shadowBlur = 0;
      } else {
        o.strokeStyle = tinte(MADERA, alfa);
        o.lineWidth = grueso;
        o.shadowBlur = 6 * u1; o.shadowColor = tinte(MADERA, 0.55);
      }
      for (s = 0; s < LOGO_EYGHT.length; s++) {
        pts = LOGO_EYGHT[s];
        o.beginPath();
        for (i = 0; i < pts.length; i += 2) {
          var x = cx + pts[i] * ancho;
          var y = cx + (0.5 - pts[i+1]) * alto;
          if (i === 0) o.moveTo(x, y); else o.lineTo(x, y);
        }
        o.stroke();
      }
    }
    o.restore();
  }

  /* --- LOS DESTELLOS DE LUZ (Eric, 2-12-2026: "¿no puedes hacer como en la foto, que salgan
   * destellos de luz cuando habla?") ---
   * En la foto son haces que salen de dentro y atraviesan los aros. Aquí nace uno cada vez que
   * la energía pega un salto, y en la página de verdad la energía pega un salto POR CADA PALABRA
   * que dice. Así que no es un adorno que da igual lo que hable: son las palabras, una a una.
   * Cada haz entra de golpe, se estira hacia fuera y se apaga. Se pintan sumando luz
   * ('lighter'), que es lo que hace que parezcan luz y no pintura. */
  var destellos = [], eAntes = 0, ultimoBrote = 0;
  function nuevoDestello() {
    if (destellos.length > 34) return;              // ni se amontonan ni se come el móvil
    destellos.push({
      ang: Math.random(),                           // dónde sale, en vueltas
      nace: t,
      vida: 30 + Math.random() * 34,                // medio segundo largo, cada uno el suyo
      ancho: 0.012 + Math.random() * 0.030,
      fuerza: 0.55 + Math.random() * 0.45
    });
  }
  function pintaDestellos() {
    if (!destellos.length) return;
    var TAU = Math.PI*2;
    o.save();
    o.globalCompositeOperation = 'lighter';         // la luz se suma, no tapa
    for (var i = destellos.length - 1; i >= 0; i--) {
      var d = destellos[i], p = (t - d.nace) / d.vida;
      if (p >= 1) { destellos.splice(i, 1); continue; }
      /* entra de golpe y se va despacio: así se ve el golpe de la palabra */
      var fuerza = d.fuerza * (p < 0.12 ? p / 0.12 : Math.pow(1 - (p - 0.12) / 0.88, 0.65));
      /* el haz atraviesa los aros y se sale por fuera, como en la foto */
      var r0 = R * 0.48, r1 = R * (0.56 + 0.74 * p);
      var med = d.ang * TAU, mitad = d.ancho * TAU / 2;
      var gr = o.createRadialGradient(cx, cx, r0, cx, cx, r1);
      gr.addColorStop(0, tinte(LUZ, 0.95 * fuerza));
      gr.addColorStop(0.35, tinte(LUZ, 0.55 * fuerza));
      gr.addColorStop(1, tinte(LUZ, 0));
      o.beginPath();
      o.arc(cx, cx, r0, med - mitad, med + mitad);
      o.arc(cx, cx, r1, med + mitad, med - mitad, true);
      o.closePath();
      o.fillStyle = gr; o.fill();
      /* el filamento de dentro: una raya fina y casi blanca, que es lo que da el chispazo */
      var gl = o.createLinearGradient(cx + Math.cos(med)*r0, cx + Math.sin(med)*r0,
                                      cx + Math.cos(med)*r1, cx + Math.sin(med)*r1);
      gl.addColorStop(0, tinte(HUESO, 0.95 * fuerza));
      gl.addColorStop(1, tinte(HUESO, 0));
      o.beginPath();
      o.moveTo(cx + Math.cos(med)*r0, cx + Math.sin(med)*r0);
      o.lineTo(cx + Math.cos(med)*r1, cx + Math.sin(med)*r1);
      o.strokeStyle = gl; o.lineWidth = Math.max(1.2, 2.6 * u1); o.lineCap = 'round';
      o.shadowBlur = 10 * u1; o.shadowColor = tinte(LUZ, 0.8 * fuerza);
      o.stroke(); o.shadowBlur = 0;
    }
    o.restore();
  }

  (function pinta() {
    t++;
    var w = orbe.width, TAU = Math.PI*2;
    cx = w/2; R = w*0.38; C = TONO[modo] || TONO.listo; u1 = w/520;
    o.clearRect(0,0,w,w);
    energia *= 0.90;
    if (modo === 'hablando') energia = Math.max(energia, 0.30 + Math.sin(t*0.09)*0.12);
    else if (modo === 'oyendo') energia = Math.max(energia, 0.12 + Math.sin(t*0.03)*0.05);
    else if (modo === 'pensando') energia = Math.max(energia, 0.20 + Math.sin(t*0.12)*0.08);
    var E = energia;
    /* El salto de energía es una palabra dicha: ahí nace el destello. */
    /* DE DÓNDE SALEN LOS DESTELLOS. Esto estuvo MAL Y HAY QUE RECORDARLO (2-12-2026): los hacía
       nacer SÓLO con el aviso de palabra del navegador (onboundary), los probé en la página de
       prueba —que ese aviso lo FINGE— y canté victoria. En el móvil de Eric no salía ninguno,
       porque Chrome en Android no siempre avisa por palabra. Probar una cosa contra su propia
       imitación no es probarla.
       Ahora hay dos fuentes, y la primera no depende de nadie:
         1. MIENTRAS HABLA, a su ritmo: cada pocos fotogramas nace un grupo. Esto funciona
            siempre, avise el navegador o no.
         2. SI EL NAVEGADOR AVISA por palabra, ese golpe de energía suelta otro grupo y de paso
            reengancha el ritmo, así que donde sí avisa van clavados con la frase. */
    var brote = false;
    if (E - eAntes > 0.10) { brote = true; }                    // el navegador ha avisado
    else if (modo === 'hablando' && t - ultimoBrote > 11 + Math.random() * 9) { brote = true; }
    if (brote) {
      ultimoBrote = t;
      nuevoDestello(); nuevoDestello(); nuevoDestello();
      if (Math.random() < 0.5) nuevoDestello();
    }
    eAntes = E;
    /* EL GIRO ES CONSTANTE Y SE ACABÓ (Eric, 2-12-2026: "que no haga esos giros intermitentes
       la rueda, o que no se mueva o que se mueva constante").
       EL FALLO ERA MÍO: tenía la velocidad atada a la energía de la voz, así que con cada
       palabra la rueda aceleraba y frenaba, aceleraba y frenaba. Eso es lo que se veía como
       tirones. Ahora la velocidad NO DEPENDE DE NADA: gira siempre igual, hable o no hable.
       Que esté hablando se enseña con los destellos de luz y con el brillo, que para eso están.
       Y despacio, porque esta pantalla va a estar horas en el soporte del coche. */
    var g = t * 0.00024;                   // la vuelta lenta de la que cuelga todo lo demás

    /* el resplandor de detrás, que es lo que lo despega del fondo */
    var halo = o.createRadialGradient(cx,cx,R*0.3,cx,cx,R*1.35);
    halo.addColorStop(0, tinte(C, 0.10 + E*0.14));
    halo.addColorStop(0.65, tinte(C, 0.05 + E*0.08));
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    o.fillStyle = halo; o.beginPath(); o.arc(cx,cx,R*1.35,0,TAU); o.fill();

    /* 1. EL ARO DE FUERA, doble y brillante: es el que da la forma. */
    aro(R, 2.6 + E*1.4, 0.85 + E*0.15, true);
    aro(R*0.962, 1.1, 0.40, false);

    /* 2. Justo por dentro, un aro partido en trozos desiguales que gira despacio. */
    partido(R*0.915, [[0,0.17],[0.22,0.07],[0.37,0.26],[0.70,0.12],[0.86,0.05]],
            g*1.4, 4.5 + E*2, 0.75, true);

    /* 3. LA ESCALA GRANDE: 76 marcas a cuatro tramos. Aquí es donde se ve la voz. */
    escala(R*0.80, 76, R*0.055, -g*0.8, 1.5, 0.30, E, true,
           [[0.00,0.30],[0.355,0.195],[0.60,0.135],[0.775,0.175]]);

    /* 4. EL ARCO DE MADERA, que es el acento: donde la foto llevaba naranja. */
    aro(R*0.735, 1.0, 0.35, false);
    partido(R*0.690, [[0.05,0.22],[0.33,0.09],[0.50,0.30],[0.88,0.07]],
            -g*1.9, 6 + E*2.5, 0.80, true, MADERA);

    /* 5. LA ESCALA PEQUEÑA, más apretada y girando al contrario que la grande. */
    escala(R*0.600, 52, R*0.038, g*1.5, 1.2, 0.26, E, true,
           [[0.08,0.26],[0.42,0.16],[0.66,0.22]]);

    /* 6. El aro de dentro: el marco de la Tierra. */
    aro(R*0.545, 1.6 + E*0.8, 0.70 + E*0.2, true);
    partido(R*0.498, [[0.12,0.13],[0.60,0.18]], g*2.4, 2.5, 0.55, false, MADERA);

    /* 7. LA TIERRA, girando, y el símbolo de EYGHT delante. */
    /* LA BOLA GIRA DE VERDAD: una vuelta al minuto. A 0,028 grados por fotograma tardaba tres
       minutos y medio y parecía quieta (Eric: "la bola del mundo tiene que girar"). */
    bolaDelMundo(R*0.46, t * 0.10, E);
    simboloEyght(R*0.27, 0.92 + E*0.08);

    /* 8. LOS DESTELLOS DE LUZ, encima de todo: son las palabras saliendo. */
    pintaDestellos();

    /* 9. EL PULSO: un aro que sale de la bola y se deshace contra el borde. */
    if (E > 0.06) {
      var p = (t % 120) / 120;                     // de 0 a 1, una y otra vez
      aro(R*0.48 + R*0.50*p, 1.4, (1-p) * E * 0.45, false);
    }

    requestAnimationFrame(pinta);
  })();

  /* Lo unico que se puede tocar desde fuera. */
  return {
    modo: function (e) { if (e === undefined) return modo; modo = e; return modo; },
    golpe: function (cuanto) { energia = Math.min(1, energia + (cuanto || 0)); },
    /* MUDARSE A OTRO CANVAS. En la app, cada vez que se abre una pantalla se vuelve a pintar el
       cuerpo entero, asi que el canvas de antes ya no esta en la pagina y el de ahora es otro.
       Montar un orbe nuevo cada vez dejaria bucles de dibujo girando de fondo, uno por visita,
       calentando el movil sin que se vea por que. Asi que el orbe es el mismo y se muda. */
    mudate: function (otro) {
      if (!otro || !otro.getContext) return;
      orbe = otro;
      o = orbe.getContext('2d');
    }
  };
}
