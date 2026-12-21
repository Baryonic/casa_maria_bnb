// Datos y montaje del mapa de OpenStreetMap, compartidos por la portada
// (mapa pequeño) y la pagina de contacto (mapa con ruta).
//
// Necesita la libreria Leaflet (variable global L) cargada antes de llamar
// a CasaMariaMapa.crear().

(function () {
    'use strict';

    // coordenadas del alojamiento segun OpenStreetMap
    const COORDENADAS = [10.0053894, -84.1876470];

    // libreria Leaflet, la misma que usa la pagina de contacto, fijada a la version 1.9.4.
    // Los hash SRI hacen que el navegador rechace el archivo si el CDN lo cambiara.
    // Se calcularon descargando los dos archivos de unpkg y de jsDelivr (identicos) con
    //   openssl dgst -sha256 -binary leaflet.js | openssl base64 -A
    // Al cambiar de version hay que recalcularlos (y copiarlos tambien en views/contacto.html
    // y en/views/contacto.html, que cargan Leaflet con su propia etiqueta).
    const LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    const LEAFLET_CSS_SRI = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
    const LEAFLET_JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    const LEAFLET_JS_SRI = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';

    // crea un mapa centrado en el alojamiento, con su capa de teselas y su marcador
    // idContenedor: id del div donde va el mapa
    // opciones: opciones extra de L.map (por ejemplo, desactivar la rueda del raton)
    function crear(idContenedor, opciones) {
        const mapa = L.map(idContenedor, opciones || {}).setView(COORDENADAS, 15);

        // capa de teselas de OpenStreetMap
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        }).addTo(mapa);

        // marcador del alojamiento
        L.marker(COORDENADAS).addTo(mapa).bindPopup('Casa María Airport B&amp;B').openPopup();

        return mapa;
    }

    window.CasaMariaMapa = {
        COORDENADAS: COORDENADAS,
        LEAFLET_CSS: LEAFLET_CSS,
        LEAFLET_CSS_SRI: LEAFLET_CSS_SRI,
        LEAFLET_JS: LEAFLET_JS,
        LEAFLET_JS_SRI: LEAFLET_JS_SRI,
        crear: crear
    };
})();
