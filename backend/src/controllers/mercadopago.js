// =====================================================
// CALLBACK DE MERCADOPAGO
//
// MercadoPago devuelve al navegador de la tienda a esta ruta.
// No lleva token: la tienda se identifica por el "state"
// firmado que se creo al pedir la conexion.
//
// Siempre termina con una redireccion al panel de la tienda,
// con ?mp=conectado o ?mp=error. Nunca devuelve JSON, porque
// quien lo ve es una persona en el navegador.
// =====================================================

const config = require("../config/env");
const logger = require("../utils/logger");
const tenants = require("../repositories/tenants");
const mpOAuth = require("../services/mercadopagoOAuth");


const PANEL = "/admin/configuracion.html";


async function destinoDelPanel(tenantId, resultado) {

    const dominio = tenantId ? await tenants.dominioPrincipal(tenantId) : null;

    // Sin dominio propio (desarrollo, o tienda en DEFAULT_TENANT_SLUG)
    // se vuelve a la URL publica de la plataforma.
    const base = dominio
        ? `${config.esProduccion ? "https" : "http"}://${dominio}`
        : config.urlPublica;

    return `${base}${PANEL}?mp=${resultado}`;
}


// GET /api/mercadopago/callback?code=...&state=...
async function callback(req, res) {

    // Primero se averigua la tienda, para poder volver a SU panel
    // aunque falle el intercambio de tokens. Si el state no sirve,
    // no hay tienda y se vuelve a la plataforma.
    let tenantId = null;

    try {
        tenantId = mpOAuth.tenantDeState(req.query.state);
    } catch (falla) {
        logger.aviso("Callback de MercadoPago sin state válido", { motivo: falla.message });
    }

    try {
        await mpOAuth.completarConexion({
            code: req.query.code,
            state: req.query.state
        });

        return res.redirect(await destinoDelPanel(tenantId, "conectado"));

    } catch (falla) {

        if (falla.esErrorApp) {
            logger.aviso("Conexión con MercadoPago rechazada", { motivo: falla.message });
        } else {
            logger.error("Falló la conexión con MercadoPago", { mensaje: falla.message });
        }

        return res.redirect(await destinoDelPanel(tenantId, "error"));
    }
}


module.exports = { callback };
