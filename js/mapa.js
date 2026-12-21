// Datos y montaje del mapa de OpenStreetMap, compartidos por la portada
// (mapa pequeño) y la pagina de contacto (mapa con ruta).
//
// Necesita la libreria Leaflet (variable global L) cargada antes de llamar
// a CasaMariaMapa.crear().

(function () {
    'use strict';

    // coordenadas del alojamiento segun OpenStreetMap
    const COORDENADAS = [10.0053894, -84.1876470];

    // libreria Leaflet, la misma que usa la pagina de contacto
    const LEAFLET_CSS = 'https://unpkg.com/leaflet/dist/leaflet.css';
    const LEAFLET_JS = 'https://unpkg.com/leaflet/dist/leaflet.js';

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
        LEAFLET_JS: LEAFLET_JS,
        crear: crear
    };
})();
