// Mapa de OpenStreetMap con la ruta mas corta entre el usuario y el alojamiento
// (el mapa base, las coordenadas y el marcador vienen de js/mapa.js)

// coordenadas del alojamiento segun OpenStreetMap
const CASA_MARIA = CasaMariaMapa.COORDENADAS;

// se crea el mapa centrado en el alojamiento
const mapa = CasaMariaMapa.crear('map');

// parrafo donde se muestra la distancia y el tiempo de la ruta
const info = document.getElementById('ruta_info');

// textos en el idioma de la pagina (<html lang="...">)
const TEXTOS_RUTA = {
    es: {
        ruta: function (km, minutos) { return 'Ruta más corta: ' + km + ' km, unos ' + minutos + ' minutos en coche.'; },
        sinRuta: 'No se pudo calcular la ruta en este momento.',
        sinUbicacion: 'Active la geolocalización en su navegador para ver la ruta desde su ubicación.',
        ubicacion: 'Su ubicación'
    },
    en: {
        // en EE. UU. se cuenta en millas: se muestran las dos medidas
        ruta: function (km, minutos) {
            return 'Shortest route: ' + km + ' km (' + (km / 1.609344).toFixed(1) + ' miles), about ' +
                minutos + ' minutes by car.';
        },
        sinRuta: 'The route could not be calculated right now.',
        sinUbicacion: 'Allow location access in your browser to see the route from where you are.',
        ubicacion: 'You are here'
    }
};
const T_RUTA = TEXTOS_RUTA[(document.documentElement.lang || 'es').slice(0, 2).toLowerCase()] || TEXTOS_RUTA.es;

// pide la ruta al servicio OSRM y la dibuja sobre el mapa
async function trazarRuta(origen) {
    const url = 'https://router.project-osrm.org/route/v1/driving/' +
        origen.lng + ',' + origen.lat + ';' + CASA_MARIA[1] + ',' + CASA_MARIA[0] +
        '?overview=full&geometries=geojson';

    const datos = await (await fetch(url)).json();
    if (datos.code !== 'Ok') throw new Error(datos.code);

    const ruta = datos.routes[0];
    const linea = L.geoJSON(ruta.geometry, { style: { color: '#0066cc', weight: 5 } }).addTo(mapa);
    mapa.fitBounds(linea.getBounds(), { padding: [30, 30] });

    info.textContent = T_RUTA.ruta((ruta.distance / 1000).toFixed(1), Math.round(ruta.duration / 60));
}

// cuando el navegador da la posicion se marca y se traza la ruta
mapa.on('locationfound', function (e) {
    L.marker(e.latlng).addTo(mapa).bindPopup(T_RUTA.ubicacion);
    trazarRuta(e.latlng).catch(function () {
        info.textContent = T_RUTA.sinRuta;
    });
});

// si el usuario no comparte su ubicacion se muestra solo el alojamiento
mapa.on('locationerror', function () {
    info.textContent = T_RUTA.sinUbicacion;
});

// se solicita la ubicacion del usuario
mapa.locate({ enableHighAccuracy: true });
