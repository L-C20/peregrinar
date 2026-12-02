// =====================================================
// MONTAJE DE RUTAS
//
// Cuatro superficies con reglas de tenant distintas:
//
//   /api/auth/*      login: todavia sin token. El tenant sale
//                    del dominio, porque el mismo email puede
//                    existir en dos tiendas.
//
//   /api/public/*    tienda: sin token. El tenant lo determina
//                    tenantResolver (dominio -> tenant_dominios,
//                    con fallback a DEFAULT_TENANT_SLUG).
//
//   /api/admin/*     panel: token obligatorio. El tenant sale
//                    EXCLUSIVAMENTE del JWT. Nunca del body,
//                    del query ni de un header.
//
//   /api/platform/*  superadmin: crea y administra tenants.
//
// Esta separacion es la que impide que la tienda publica
// devuelva datos de otro tenant.
// =====================================================

const express = require("express");

const { exito } = require("../utils/respuesta");
const { probarConexion } = require("../database/connection");

const rutasAuth = require("./auth");
const rutasPublicas = require("./public");
const rutasAdmin = require("./admin");
const rutasPlataforma = require("./platform");
const rutasMercadoPago = require("./mercadopago");
const rutasIntegracion = require("./integracion");


const router = express.Router();


// -----------------------------------------------------
// ESTADO DEL SERVICIO
// -----------------------------------------------------

router.get("/health", async (req, res) => {

    const baseDatos = await probarConexion();

    return exito(res, {
        servicio: "peregrinar-platform",
        estado: "activo",
        baseDatos: baseDatos.conectada ? "conectada" : "sin conexión",
        detalle: baseDatos.conectada ? undefined : baseDatos.motivo
    });

});


router.use("/auth", rutasAuth);
router.use("/public", rutasPublicas);
router.use("/admin", rutasAdmin);
router.use("/platform", rutasPlataforma);
router.use("/mercadopago", rutasMercadoPago);
router.use("/integracion", rutasIntegracion);


module.exports = router;
