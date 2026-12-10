// =====================================================
// COBRO DE PEDIDOS CON MERCADO PAGO (CHECKOUT PRO)
//
// El cliente paga en la pagina de Mercado Pago, no en la
// tienda: los datos de la tarjeta nunca pasan por la
// plataforma. Quien cobra es la cuenta que la tienda conecto
// (OAuth), y el dinero queda en esa cuenta.
//
// Flujo:
//   1. Al confirmar el pedido se crea una "preferencia" con
//      los productos. Mercado Pago devuelve el link de pago.
//   2. El cliente paga y vuelve a la tienda.
//   3. Mercado Pago avisa por webhook. Nunca creemos el aviso
//      a ciegas: consultamos el pago con el token de la tienda
//      y recien entonces cambiamos el pedido.
// =====================================================

const config = require("../config/env");
const logger = require("../utils/logger");
const { ErrorApp } = require("../utils/errores");
const tenants = require("../repositories/tenants");
const pedidosRepo = require("../repositories/pedidos");
const mpOAuth = require("./mercadopagoOAuth");


const API = "https://api.mercadopago.com";

// Traduce el estado del pago de Mercado Pago al del pedido.
const ESTADO_PAGO = {
    approved: "aprobado",
    pending: "pendiente",
    in_process: "pendiente",
    authorized: "pendiente",
    rejected: "rechazado",
    cancelled: "rechazado",
    refunded: "rechazado",
    charged_back: "rechazado"
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;


async function llamar(token, ruta, { metodo = "GET", cuerpo } = {}) {

    const respuesta = await fetch(`${API}${ruta}`, {
        method: metodo,
        headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
        },
        body: cuerpo ? JSON.stringify(cuerpo) : undefined
    });

    const datos = await respuesta.json().catch(() => ({}));

    if (!respuesta.ok) {
        throw new ErrorApp(`Mercado Pago respondió ${respuesta.status}`, 502);
    }

    return datos;
}


// Adonde vuelve el cliente: el dominio propio de la tienda, o la
// plataforma si la tienda no tiene dominio.
async function baseDeLaTienda(tenantId) {
    const dominio = await tenants.dominioPrincipal(tenantId);
    return dominio
        ? `${config.esProduccion ? "https" : "http"}://${dominio}`
        : config.urlPublica;
}


// -----------------------------------------------------
// PASO 1 · LINK DE PAGO
// Devuelve { url } o null. Si algo falla, el pedido queda
// registrado igual (sin pago) y la tienda lo coordina a mano.
// -----------------------------------------------------

async function iniciarPago(tenantId, pedido) {

    try {
        const token = await mpOAuth.accessTokenDe(tenantId);
        const base = await baseDeLaTienda(tenantId);

        const volver = `${base}/pedido?ref=${pedido.id}`;

        const preferencia = await llamar(token, "/checkout/preferences", {
            metodo: "POST",
            cuerpo: {
                items: pedido.items.map(item => ({
                    id: String(item.producto_id || item.nombre).slice(0, 256),
                    title: String(item.nombre).slice(0, 256),
                    quantity: Number(item.cantidad),
                    unit_price: Number(item.precio_unitario),
                    currency_id: pedido.moneda
                })),
                payer: {
                    email: pedido.comprador.email,
                    name: pedido.comprador.nombre,
                    surname: pedido.comprador.apellido || undefined
                },
                external_reference: pedido.id,
                notification_url: `${config.urlPublica}/api/mercadopago/webhook?tenant=${tenantId}`,
                back_urls: { success: volver, pending: volver, failure: volver },
                auto_return: "approved"
            }
        });

        await pedidosRepo.registrarPago(tenantId, pedido.id, {
            pagoEstado: "pendiente",
            preferenciaMpId: String(preferencia.id)
        });

        return { url: preferencia.init_point };

    } catch (falla) {
        logger.aviso("No se pudo iniciar el cobro con Mercado Pago", {
            pedido: pedido.numero,
            motivo: falla.message
        });
        return null;
    }
}


// -----------------------------------------------------
// PASO 3 · WEBHOOK
// Consulta el pago con el token de la tienda y actualiza el pedido.
// Se puede llamar varias veces para el mismo pago sin problema.
// -----------------------------------------------------

async function procesarPago(tenantId, pagoId) {

    const token = await mpOAuth.accessTokenDe(tenantId);
    const pago = await llamar(token, `/v1/payments/${encodeURIComponent(pagoId)}`);

    // El pago tiene que apuntar a un pedido de ESTA tienda.
    if (!UUID.test(String(pago.external_reference || ""))) return;

    const pedido = await pedidosRepo.porId(tenantId, pago.external_reference);
    if (!pedido) return;

    let pagoEstado = ESTADO_PAGO[pago.status] || "pendiente";

    // Si el monto no coincide con el pedido, no se da por bueno:
    // queda pendiente para revisarlo a mano.
    const montoCoincide = Math.abs(Number(pago.transaction_amount) - Number(pedido.total)) < 0.01;

    if (pagoEstado === "aprobado" && !montoCoincide) {
        logger.aviso("Pago aprobado con monto distinto al pedido", {
            pedido: pedido.numero, pago: pagoId
        });
        pagoEstado = "pendiente";
    }

    await pedidosRepo.registrarPago(tenantId, pedido.id, {
        pagoEstado,
        pagoMpId: String(pago.id)
    });

    if (pagoEstado === "aprobado") {
        await pedidosRepo.confirmarPorPago(tenantId, pedido.id);
    }
}


module.exports = { iniciarPago, procesarPago, UUID };
