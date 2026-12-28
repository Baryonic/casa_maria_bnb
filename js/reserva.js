// "Reserva directo": un formulario corto (fechas, personas, habitacion) que abre
// WhatsApp con el mensaje para la propietaria ya escrito.
//
// - Se engancha a los enlaces con data-reserva. Esos enlaces ya llevan a WhatsApp por si
//   solos: si este script no carga o el navegador es antiguo, siguen funcionando.
// - No guarda ni envia nada: los datos solo van en el mensaje que manda el visitante.
// - Tampoco comprueba si hay sitio; eso lo contesta la propietaria. Cuando haya
//   calendario, este es el lugar donde consultarlo.
//
// Habitaciones y maximo de personas: los mismos que en views/precios.html.

(function () {
    'use strict';

    const enlaces = document.querySelectorAll('a[data-reserva]');
    if (!enlaces.length || !window.HTMLDialogElement) return;

    const TELEFONO = '50687039005';
    const INGLES = document.documentElement.lang === 'en';

    const T = INGLES ? {
        titulo: 'Book direct',
        intro: 'Fill this in and WhatsApp opens with your message already written. Dora will reply to tell you if there is a room. You don’t pay anything here.',
        llegada: 'Arrival',
        salida: 'Departure',
        personas: 'Guests',
        habitacion: 'Room',
        cualquiera: 'No preference',
        mas: '5 or more',
        hasta: 'up to',
        enviar: 'Continue on WhatsApp',
        cerrar: 'Close',
        saludo: 'Hello, I’d like to book at Casa María Airport B&B.',
        noche: 'night',
        noches: 'nights',
        pregunta: 'Is it available?',
        fecha: 'en-GB'
    } : {
        titulo: 'Reserva directo',
        intro: 'Rellene estos datos y se abre WhatsApp con el mensaje ya escrito. Dora le contesta si hay habitación. Aquí no se paga nada.',
        llegada: 'Llegada',
        salida: 'Salida',
        personas: 'Personas',
        habitacion: 'Habitación',
        cualquiera: 'Sin preferencia',
        mas: '5 o más',
        hasta: 'hasta',
        enviar: 'Seguir en WhatsApp',
        cerrar: 'Cerrar',
        saludo: 'Hola, quisiera reservar en Casa María Airport B&B.',
        noche: 'noche',
        noches: 'noches',
        pregunta: '¿Está disponible?',
        fecha: 'es-CR'
    };

    const HABITACIONES = INGLES ? [
        { nombre: 'Double room with terrace', maximo: 4 },
        { nombre: 'Comfort triple room', maximo: 3 },
        { nombre: 'Small room', maximo: 2 }
    ] : [
        { nombre: 'Habitación doble con terraza', maximo: 4 },
        { nombre: 'Habitación triple confort', maximo: 3 },
        { nombre: 'Habitación pequeña', maximo: 2 }
    ];

    const DIA = 86400000;

    // las fechas van siempre como "2027-01-12"; se calculan en UTC para que el
    // cambio de hora del visitante no sume ni quite un dia
    function sumarDias(fecha, dias) {
        return new Date(Date.parse(fecha) + dias * DIA).toISOString().slice(0, 10);
    }

    // hoy en Costa Rica, no en el pais del visitante
    function hoy() {
        return new Intl.DateTimeFormat('en-CA', {
            timeZone: 'America/Costa_Rica', year: 'numeric', month: '2-digit', day: '2-digit'
        }).format(new Date());
    }

    function escribirFecha(fecha) {
        return new Date(fecha).toLocaleDateString(T.fecha, {
            weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
        });
    }

    let dialogo = null;
    let campos = null;

    function crear() {
        dialogo = document.createElement('dialog');
        dialogo.className = 'reserva';
        dialogo.setAttribute('aria-labelledby', 'reserva_titulo');
        // solo textos fijos de este archivo: aqui no entra nada que escriba el visitante
        dialogo.innerHTML =
            '<form class="reserva_formulario">' +
            '<h2 id="reserva_titulo">' + T.titulo + '</h2>' +
            '<p class="reserva_intro">' + T.intro + '</p>' +
            '<div class="reserva_campos">' +
            '<label>' + T.llegada + '<input type="date" name="llegada" required></label>' +
            '<label>' + T.salida + '<input type="date" name="salida" required></label>' +
            '<label>' + T.personas + '<select name="personas">' +
            '<option>1</option><option selected>2</option><option>3</option><option>4</option>' +
            '<option value="5">' + T.mas + '</option></select></label>' +
            '<label>' + T.habitacion + '<select name="habitacion"><option value="">' + T.cualquiera + '</option>' +
            HABITACIONES.map(function (h, i) {
                return '<option value="' + i + '">' + h.nombre + ' (' + T.hasta + ' ' + h.maximo + ')</option>';
            }).join('') + '</select></label>' +
            '</div>' +
            '<div class="reserva_botones">' +
            '<button type="submit" class="boton boton_whatsapp">' +
            '<svg class="icono_whatsapp" aria-hidden="true" focusable="false"><use href="#i_whatsapp" /></svg>' +
            T.enviar + '</button>' +
            '<button type="button" class="reserva_cerrar">' + T.cerrar + '</button>' +
            '</div></form>';
        document.body.appendChild(dialogo);

        const formulario = dialogo.querySelector('form');
        campos = formulario.elements;

        campos.llegada.addEventListener('change', ajustarSalida);
        campos.personas.addEventListener('change', ajustarHabitaciones);
        formulario.addEventListener('submit', enviar);
        dialogo.querySelector('.reserva_cerrar').addEventListener('click', function () { dialogo.close(); });
        // un clic en el fondo oscuro tambien cierra; el formulario ocupa todo el dialogo
        dialogo.addEventListener('mousedown', function (e) { if (e.target === dialogo) dialogo.close(); });
        ajustarHabitaciones();
    }

    // la salida es, como pronto, el dia despues de la llegada
    function ajustarSalida() {
        if (!campos.llegada.value) return;
        const minimo = sumarDias(campos.llegada.value, 1);
        campos.salida.min = minimo;
        if (campos.salida.value && campos.salida.value < minimo) campos.salida.value = minimo;
    }

    // no se puede elegir una habitacion en la que no caben
    function ajustarHabitaciones() {
        const personas = Number(campos.personas.value);
        Array.from(campos.habitacion.options).forEach(function (opcion) {
            if (opcion.value === '') return;
            opcion.disabled = HABITACIONES[opcion.value].maximo < personas;
            if (opcion.disabled && opcion.selected) campos.habitacion.value = '';
        });
    }

    function abrir() {
        if (!dialogo) crear();
        const primero = hoy();
        const ultimo = sumarDias(primero, 730);
        campos.llegada.min = primero;
        campos.llegada.max = ultimo;
        campos.salida.min = sumarDias(campos.llegada.value || primero, 1);
        campos.salida.max = sumarDias(ultimo, 365);
        dialogo.showModal();
    }

    function mensaje() {
        const noches = Math.round((Date.parse(campos.salida.value) - Date.parse(campos.llegada.value)) / DIA);
        const personas = campos.personas.value === '5' ? T.mas : campos.personas.value;
        const elegida = campos.habitacion.value;
        return [
            T.saludo,
            T.llegada + ': ' + escribirFecha(campos.llegada.value),
            T.salida + ': ' + escribirFecha(campos.salida.value) + ' (' + noches + ' ' + (noches === 1 ? T.noche : T.noches) + ')',
            T.personas + ': ' + personas,
            elegida === '' ? T.habitacion + ': ' + T.cualquiera : HABITACIONES[elegida].nombre,
            T.pregunta
        ].join('\n');
    }

    function enviar(e) {
        e.preventDefault();
        // un enlace de verdad, como los demas de WhatsApp: el navegador no lo bloquea como ventana emergente
        const enlace = document.createElement('a');
        enlace.href = 'https://wa.me/' + TELEFONO + '?text=' + encodeURIComponent(mensaje());
        enlace.target = '_blank';
        enlace.rel = 'noopener';
        document.body.appendChild(enlace);
        enlace.click();
        enlace.remove();
        dialogo.close();
    }

    enlaces.forEach(function (enlace) {
        enlace.addEventListener('click', function (e) {
            // ctrl/cmd/mayus + clic: el visitante quiere el enlace en otra pestaña
            if (e.ctrlKey || e.metaKey || e.shiftKey) return;
            e.preventDefault();
            abrir();
        });
    });
})();
