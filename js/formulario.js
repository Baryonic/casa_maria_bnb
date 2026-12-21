// Valida los datos de contacto y calcula el presupuesto de forma automatica

const formulario = document.getElementById('formulario_presupuesto');
const total = document.getElementById('total');
const mensaje = document.getElementById('mensaje_envio');

// expresion regular que debe cumplir cada dato de contacto
const reglas = {
    nombre: /^[a-záéíóúüñ ]{1,15}$/i,
    apellidos: /^[a-záéíóúüñ ]{1,40}$/i,
    telefono: /^[0-9]{1,9}$/,
    correo: /^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i
};

// escribe el aviso de un campo, vacio si el dato es correcto
function avisar(nombre, texto) {
    document.getElementById('error_' + nombre).textContent = texto;
}

// comprueba un campo contra su regla y muestra el aviso correspondiente
function validar(campo) {
    const correcto = reglas[campo.name].test(campo.value.trim());
    avisar(campo.name, correcto ? '' : campo.dataset.error);
    return correcto;
}

// producto por noches, menos el descuento del plazo, mas los extras marcados
function calcular() {
    const precio = Number(formulario.producto.value);
    const noches = Number(formulario.noches.value) || 0;
    const extras = [...formulario.extras].reduce(function (suma, extra) {
        return extra.checked ? suma + Number(extra.value) : suma;
    }, 0);
    const descuento = noches >= 14 ? 0.15 : noches >= 7 ? 0.10 : 0;

    total.value = Math.round(precio * noches * (1 - descuento) + extras).toLocaleString('es-CR') + ' ₡';
}

// cualquier cambio recalcula el presupuesto y revalida el campo modificado
formulario.addEventListener('input', function (evento) {
    if (reglas[evento.target.name]) validar(evento.target);
    calcular();
});

// solo se envia si todos los datos son correctos y se aceptan las condiciones
formulario.addEventListener('submit', function (evento) {
    evento.preventDefault();

    const datosCorrectos = Object.keys(reglas)
        .map(function (nombre) { return validar(formulario[nombre]); })
        .every(Boolean);

    const plazoCorrecto = Number(formulario.noches.value) >= 1;
    avisar('noches', plazoCorrecto ? '' : 'Indique al menos una noche.');

    const aceptado = formulario.privacidad.checked;
    avisar('privacidad', aceptado ? '' : 'Debe aceptar las condiciones de privacidad.');

    mensaje.textContent = datosCorrectos && plazoCorrecto && aceptado
        ? 'Versión beta: el formulario aún no envía solicitudes. Presupuesto orientativo: ' + total.value + '. Para reservar escriba a azulaire@gmail.com.'
        : 'Revise los campos marcados antes de enviar el formulario.';
});

// al borrar el formulario se limpian los avisos y se recalcula el presupuesto
formulario.addEventListener('reset', function () {
    setTimeout(function () {
        document.querySelectorAll('.error').forEach(function (aviso) { aviso.textContent = ''; });
        mensaje.textContent = '';
        calcular();
    });
});

// presupuesto inicial al cargar la pagina
calcular();
