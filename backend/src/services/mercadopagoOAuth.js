// =====================================================
// CONEXION OAUTH CON MERCADOPAGO
//
// La plataforma tiene UNA aplicacion en MercadoPago. Cada
// tienda la autoriza con su propia cuenta y la plataforma
// guarda el token de esa tienda, cifrado.
//
// Flujo:
//   1. El panel pide la URL de autorizacion (iniciarConexion).
//      La URL lleva un "state" firmado con el id de la tienda.
//   2. La tienda autoriza en MercadoPago y MercadoPago vuelve a
//      /api/mercadopago/callback con ?code= y ?state=.
//   3. completarConexion verifica la firma del state, cambia el
//      code por tokens y los guarda cifrados.
//
// El state firmado impide que alguien haga que una tienda quede
// conectada a una cuenta ajena (CSRF / suplantacion).
// =====================================================

const crypto = require("crypto");

const config = require("../config/env");
const { ErrorApp, errores } = require("../utils/errores");
const { cifrar, descifrar } = require("../utils/cifrado");
const conexiones = require("../repositories/mercadopagoConexion");


const AUTORIZACION_URL = "https://auth.mercadopago.com.ar/authorization";
const TOKEN_URL = "https://api.mercadopago.com/oauth/token";

// Tiempo que tiene la tienda para terminar de autorizar.
const VIGENCIA_STATE_MS = 10 * 60 * 1000;


// -----------------------------------------------------
// CONFIGURACION
// -----------------------------------------------------

function verificarConfigurado() {

    const { clientId, clientSecret, claveCifrado } = config.mercadopagoOAuth;

    if (!clientId || !clientSecret || !claveCifrado) {
        throw new ErrorApp(
            "La conexión con MercadoPago todavía no está configurada en la plataforma",
            503
        );
    }
}


function urlCallback() {
    return `${config.urlPublica}/api/mercadopago/callback`;
}


// -----------------------------------------------------
// STATE FIRMADO
// Formato: base64url(datos) . hmac(datos)
// -----------------------------------------------------

function firmar(datos) {
    return crypto
        .createHmac("sha256", config.seguridad.jwtSecret)
        .update("mp-oauth-state|" + datos)
        .digest("base64url");
}


function crearState(tenantId) {

    const datos = Buffer.from(JSON.stringify({
        t: tenantId,
        n: crypto.randomBytes(12).toString("hex"),
        e: Date.now() + VIGENCIA_STATE_MS
    })).toString("base64url");

    return `${datos}.${firmar(datos)}`;
}


// Devuelve el id de la tienda si la firma es valida y no vencio.
function leerState(state) {

    const [datos, firma] = String(state || "").split(".");

    if (!datos || !firma) {
        throw errores.solicitudInvalida("La autorización de MercadoPago no es válida");
    }

    const esperada = Buffer.from(firmar(datos));
    const recibida = Buffer.from(firma);

    if (
        esperada.length !== recibida.length ||
        !crypto.timingSafeEqual(esperada, recibida)
    ) {
        throw errores.solicitudInvalida("La autorización de MercadoPago no es válida");
    }

    let contenido;

    try {
        contenido = JSON.parse(Buffer.from(datos, "base64url").toString("utf8"));
    } catch {
        throw errores.solicitudInvalida("La autorización de MercadoPago no es válida");
    }

    if (!contenido.t || Date.now() > contenido.e) {
        throw errores.solicitudInvalida(
            "La autorización venció. Volvé a intentar conectar MercadoPago"
        );
    }

    return contenido.t;
}


// -----------------------------------------------------
// PASO 1 · URL DE AUTORIZACION
// -----------------------------------------------------

function iniciarConexion(tenantId) {

    verificarConfigurado();

    const url = new URL(AUTORIZACION_URL);

    url.searchParams.set("client_id", config.mercadopagoOAuth.clientId);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("platform_id", "mp");
    url.searchParams.set("state", crearState(tenantId));
    url.searchParams.set("redirect_uri", urlCallback());

    return url.toString();
}


// -----------------------------------------------------
// PASO 2 · CAMBIAR EL CODE POR TOKENS
// -----------------------------------------------------

async function pedirTokens(code) {

    const cuerpo = new URLSearchParams({
        client_id: config.mercadopagoOAuth.clientId,
        client_secret: config.mercadopagoOAuth.clientSecret,
        grant_type: "authorization_code",
        code,
        redirect_uri: urlCallback()
    });

    const respuesta = await fetch(TOKEN_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: cuerpo
    });

    const datos = await respuesta.json().catch(() => ({}));

    if (!respuesta.ok || !datos.access_token) {
        throw new ErrorApp(
            "MercadoPago no autorizó la conexión. Volvé a intentarlo",
            502
        );
    }

    return datos;
}


// Lo que llama el callback. Devuelve el id de la tienda para
// poder redirigir a su panel.
async function completarConexion({ code, state }) {

    verificarConfigurado();

    const tenantId = leerState(state);

    if (!code) {
        throw errores.solicitudInvalida("MercadoPago no devolvió la autorización");
    }

    const tokens = await pedirTokens(code);

    await conexiones.guardar(tenantId, {
        mpUserId: String(tokens.user_id),
        publicKey: tokens.public_key || null,
        accessTokenCifrado: cifrar(tokens.access_token),
        refreshTokenCifrado: tokens.refresh_token ? cifrar(tokens.refresh_token) : null,
        expiraEn: tokens.expires_in
            ? new Date(Date.now() + tokens.expires_in * 1000)
            : null
    });

    return tenantId;
}


// -----------------------------------------------------
// ESTADO Y DESCONEXION
// -----------------------------------------------------

async function estado(tenantId) {

    const conexion = await conexiones.publica(tenantId);

    if (!conexion) {
        return { conectada: false };
    }

    return {
        conectada: true,
        cuenta: conexion.mp_user_id,
        clave_publica: conexion.public_key,
        conectada_en: conexion.conectado_en,
        expira_en: conexion.expira_en
    };
}


async function desconectar(tenantId) {
    await conexiones.eliminar(tenantId);
}


// Para el cobro (etapa siguiente): token en claro de la tienda,
// solo en memoria, nunca en una respuesta.
async function accessTokenDe(tenantId) {

    const fila = await conexiones.cifrada(tenantId);

    if (!fila) {
        throw errores.solicitudInvalida(
            "La tienda todavía no tiene Mercado Pago conectado"
        );
    }

    return descifrar(fila.access_token_cifrado);
}


module.exports = {
    iniciarConexion,
    tenantDeState: leerState,
    completarConexion,
    estado,
    desconectar,
    accessTokenDe
};
