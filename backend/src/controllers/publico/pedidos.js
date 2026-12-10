// =====================================================
// CONTROLADOR PUBLICO · PEDIDOS
//
// Es el único punto de la tienda que escribe en la base sin
// que haya nadie autenticado. Por eso está detrás de un
// límite por IP y toda la validación vive en el servicio.
//
// Si el cliente eligió Mercado Pago, el pedido vuelve con el
// link de pago: el frontend lo lleva a pagar.
// =====================================================

const { creado, exito } = require("../../utils/respuesta");
const { errores } = require("../../utils/errores");
const validar = require("../../utils/validar");
const servicio = require("../../services/pedidos");
const cobros = require("../../services/mercadopagoCobro");
const pedidosRepo = require("../../repositories/pedidos");
const configuracion = require("../../repositories/configuracion");


async function crear(req, res) {

    const tenantId = req.tenant.id;

    const pedido = await servicio.crearPedido(tenantId, req.body);

    // El límite por IP cuenta pedidos creados, no intentos: si
    // contara los intentos, quien se equivoca al escribir su email
    // unas cuantas veces quedaría bloqueado sin motivo.
    req.registrarUso?.();

    let pago = null;

    if (pedido.metodo_tipo === "mercadopago") {
        const sitio = await configuracion.sitio(tenantId);

        pago = await cobros.iniciarPago(tenantId, {
            id: pedido.id,
            numero: pedido.numero,
            total: pedido.total,
            items: pedido.items,
            moneda: sitio?.moneda || "ARS",
            comprador: { nombre: pedido.cliente.nombre, email: pedido.cliente.email }
        });
    }

    const mensaje = pago
        ? `¡Listo! Tu pedido #${pedido.numero} quedó registrado. Te llevamos a Mercado Pago para pagarlo.`
        : `¡Listo! Tu pedido #${pedido.numero} quedó registrado. Te vamos a contactar para confirmarlo.`;

    return creado(res, {
        pedido: { ...pedido, pago_url: pago?.url || null },
        mensaje
    });
}


// -----------------------------------------------------
// GET /api/public/pedidos/:id
// Para la página de vuelta desde Mercado Pago. El id es un UUID
// que solo conoce quien hizo el pedido: por eso no usamos el
// número, que es correlativo y se adivina.
// -----------------------------------------------------

async function consultar(req, res) {

    const id = validar.uuid(req.params.id, { campo: "el pedido" });

    const pedido = await pedidosRepo.publicoPorId(req.tenant.id, id);

    if (!pedido) throw errores.noEncontrado("Ese pedido no existe");

    return exito(res, pedido);
}


// -----------------------------------------------------
// POST /api/public/pedidos/seguimiento
// El cliente busca su pedido con número y email. Cada búsqueda
// fallida cuenta contra el límite por IP, así que no se puede
// probar números al azar.
// -----------------------------------------------------

async function seguir(req, res) {

    const cuerpo = req.body || {};

    const textoNumero = String(cuerpo.numero ?? "").trim();
    const email = String(cuerpo.email ?? "").trim();

    // Ningún dato es obligatorio por separado, pero tiene que venir
    // al menos uno: sin ninguno no hay nada que buscar.
    if (!textoNumero && !email) {
        throw errores.solicitudInvalida("Ingresá el número de pedido o el email de la compra");
    }

    const numero = textoNumero
        ? validar.numero(textoNumero, {
            campo: "el número de pedido", requerido: true, min: 1, entero: true
        })
        : null;

    if (email && (email.length > 200 || !email.includes("@"))) {
        throw errores.solicitudInvalida("El email no parece válido");
    }

    const pedidos = await pedidosRepo.publicosPorNumeroOEmail(req.tenant.id, {
        numero,
        email: email || null
    });

    // Mismo mensaje si no hay coincidencias: así no se puede averiguar
    // qué pedidos hay.
    if (pedidos.length === 0) {
        throw errores.noEncontrado("No encontramos pedidos con esos datos");
    }

    req.registrarUso?.();

    return exito(res, pedidos);
}


module.exports = { crear, consultar, seguir };
