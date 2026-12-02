// =====================================================
// RUTAS DE MERCADOPAGO · RETORNO DE LA AUTORIZACION
//
// Sin token ni tenantResolver: MercadoPago vuelve al navegador
// de la tienda y la identidad viene del "state" firmado.
//
// Esta URL es la que se registra en la aplicacion de la
// plataforma en MercadoPago. Tiene que coincidir exacta.
// =====================================================

const express = require("express");
const mercadopago = require("../../controllers/mercadopago");

const router = express.Router();

router.get("/callback", mercadopago.callback);

module.exports = router;
