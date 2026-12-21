// Portada: el mapa pequeño de la seccion "Como encontrarnos".
//
// Leaflet pesa bastante, asi que no se descarga al abrir la pagina: se pide
// solo cuando el mapa esta a punto de aparecer en pantalla. A diferencia de
// la pagina de contacto, aqui no se pide la ubicacion del usuario.

(function () {
    'use strict';

    const contenedor = document.getElementById('mapa_inicio');
    if (!contenedor || !window.CasaMariaMapa) return;

    let pedido = false;

    // aviso en el idioma de la pagina (<html lang="...">)
    const INGLES = (document.documentElement.lang || '').slice(0, 2).toLowerCase() === 'en';
    const AVISO_ERROR = INGLES
        ? 'The map could not be loaded. Our address is right next to it.'
        : 'No se pudo cargar el mapa. La dirección está aquí al lado.';

    // si Leaflet no llega, se deja un aviso en el hueco del mapa
    function avisarError() {
        contenedor.classList.add('mapa_sin_cargar');
        contenedor.textContent = AVISO_ERROR;
    }

    // añade la hoja de estilo y el script de Leaflet y avisa cuando esten listos
    // LOS DOS: Leaflet saca la ruta de sus iconos de la hoja de estilo, y si el
    // mapa se crea antes de que llegue, el marcador apunta a una imagen rota
    function cargarLeaflet(listo) {
        if (window.L) { listo(); return; }

        let pendientes = 2;
        function unoMenos() {
            pendientes -= 1;
            if (pendientes === 0) listo();
        }

        const estilo = document.createElement('link');
        estilo.rel = 'stylesheet';
        estilo.href = CasaMariaMapa.LEAFLET_CSS;
        // SRI: si el archivo del CDN no coincide con el hash, el navegador no lo usa
        estilo.integrity = CasaMariaMapa.LEAFLET_CSS_SRI;
        estilo.crossOrigin = 'anonymous';
        estilo.onload = unoMenos;
        estilo.onerror = avisarError;
        document.head.appendChild(estilo);

        const script = document.createElement('script');
        script.src = CasaMariaMapa.LEAFLET_JS;
        script.integrity = CasaMariaMapa.LEAFLET_JS_SRI;
        script.crossOrigin = 'anonymous';
        script.onload = unoMenos;
        script.onerror = avisarError;
        document.head.appendChild(script);
    }

    // monta el mapa; la rueda del raton no lo mueve para no atrapar el scroll de la pagina
    function montarMapa() {
        if (pedido) return;
        pedido = true;
        cargarLeaflet(function () {
            CasaMariaMapa.crear('mapa_inicio', { scrollWheelZoom: false });
        });
    }

    // se espera a que el mapa este a menos de 300 px de la pantalla
    if ('IntersectionObserver' in window) {
        const vigia = new IntersectionObserver(function (entradas) {
            if (entradas.some(function (e) { return e.isIntersecting; })) {
                vigia.disconnect();
                montarMapa();
            }
        }, { rootMargin: '300px 0px' });
        vigia.observe(contenedor);
    } else {
        montarMapa();
    }
})();
