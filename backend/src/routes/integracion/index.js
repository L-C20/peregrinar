// =====================================================
// RUTAS DE INTEGRACION · SISTEMAS EXTERNOS
//
// Para que otro sistema propio (el panel de GESTIONTEC) pueda
// hacer acciones de plataforma sin tener la sesion del superadmin.
//
// Protegidas por la clave INTEGRACION_CLAVE, que se manda en el
// encabezado X-Integracion-Clave. Sin esa variable cargada, todas
// las rutas responden 503 y nada se crea.
//
// Son solo para sistemas propios: la clave no se comparte con
// clientes ni se usa desde el navegador.
// =====================================================

const crypto = require("crypto");
const express = require("express");

const config = require("../../config/env");
const { ErrorApp, errores } = require("../../utils/errores");
const tiendas = require("../../controllers/platform/tiendas");


const router = express.Router();


function verificarClave(req, res, next) {

    const esperada = config.integracion.clave;

    if (!esperada) {
        return next(new ErrorApp(
            "La integración no está configurada en la plataforma", 503
        ));
    }

    const recibida = String(req.headers["x-integracion-clave"] || "");

    const coincide =
        Buffer.byteLength(recibida) === Buffer.byteLength(esperada) &&
        crypto.timingSafeEqual(Buffer.from(recibida), Buffer.from(esperada));

    if (!coincide) {
        return next(errores.noAutenticado("Clave de integración incorrecta"));
    }

    next();
}


// POST /api/integracion/tiendas
// Mismo cuerpo que POST /api/platform/tiendas:
// { nombre, slug, dominio?, admin_email, admin_nombre?, admin_password? }
router.post("/tiendas", verificarClave, tiendas.crear);

// GET /api/integracion/tiendas
router.get("/tiendas", verificarClave, tiendas.listar);

// PATCH /api/integracion/tiendas/:id/estado   { estado }
router.patch("/tiendas/:id/estado", verificarClave, tiendas.cambiarEstado);


module.exports = router;
