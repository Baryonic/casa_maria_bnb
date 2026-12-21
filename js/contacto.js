// Mapa de OpenStreetMap con la ruta mas corta entre el usuario y el alojamiento

// coordenadas del alojamiento segun OpenStreetMap
const CASA_MARIA = [10.0053894, -84.1876470];

// se crea el mapa centrado en el alojamiento
const mapa = L.map('map').setView(CASA_MARIA, 15);

// capa de teselas de OpenStreetMap
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
}).addTo(mapa);

// marcador del alojamiento
L.marker(CASA_MARIA).addTo(mapa).bindPopup('Casa María Airport B&amp;B').openPopup();

// parrafo donde se muestra la distancia y el tiempo de la ruta
const info = document.getElementById('ruta_info');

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

    info.textContent = 'Ruta más corta: ' + (ruta.distance / 1000).toFixed(1) + ' km, ' +
        'unos ' + Math.round(ruta.duration / 60) + ' minutos en coche.';
}

// cuando el navegador da la posicion se marca y se traza la ruta
mapa.on('locationfound', function (e) {
    L.marker(e.latlng).addTo(mapa).bindPopup('Su ubicación');
    trazarRuta(e.latlng).catch(function () {
        info.textContent = 'No se pudo calcular la ruta en este momento.';
    });
});

// si el usuario no comparte su ubicacion se muestra solo el alojamiento
mapa.on('locationerror', function () {
    info.textContent = 'Active la geolocalización en su navegador para ver la ruta desde su ubicación.';
});

// se solicita la ubicacion del usuario
mapa.locate({ enableHighAccuracy: true });
