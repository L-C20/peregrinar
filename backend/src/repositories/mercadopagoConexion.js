// =====================================================
// REPOSITORIO · CONEXION MERCADOPAGO DE CADA TIENDA
//
// Todas las consultas filtran por tenant_id. Los tokens se
// guardan cifrados: este repositorio no los descifra.
// =====================================================

const { query } = require("../database/connection");


// Lo que puede ver el panel. Nunca los tokens.
const CAMPOS_PUBLICOS =
    "mp_user_id, public_key, expira_en, conectado_en";


async function publica(tenantId) {

    const resultado = await query(
        `SELECT ${CAMPOS_PUBLICOS}
         FROM tenant_mercadopago
         WHERE tenant_id = $1`,
        [tenantId]
    );

    return resultado.rows[0] || null;
}


// Solo para el servicio que cobra: devuelve los tokens cifrados.
async function cifrada(tenantId) {

    const resultado = await query(
        `SELECT mp_user_id, access_token_cifrado, refresh_token_cifrado, expira_en
         FROM tenant_mercadopago
         WHERE tenant_id = $1`,
        [tenantId]
    );

    return resultado.rows[0] || null;
}


async function guardar(tenantId, datos) {

    const resultado = await query(
        `INSERT INTO tenant_mercadopago (
             tenant_id, mp_user_id, public_key,
             access_token_cifrado, refresh_token_cifrado, expira_en, conectado_en
         )
         VALUES ($1, $2, $3, $4, $5, $6, NOW())
         ON CONFLICT (tenant_id) DO UPDATE SET
             mp_user_id            = EXCLUDED.mp_user_id,
             public_key            = EXCLUDED.public_key,
             access_token_cifrado  = EXCLUDED.access_token_cifrado,
             refresh_token_cifrado = EXCLUDED.refresh_token_cifrado,
             expira_en             = EXCLUDED.expira_en,
             conectado_en          = NOW()
         RETURNING ${CAMPOS_PUBLICOS}`,
        [
            tenantId,
            datos.mpUserId,
            datos.publicKey,
            datos.accessTokenCifrado,
            datos.refreshTokenCifrado,
            datos.expiraEn
        ]
    );

    return resultado.rows[0];
}


async function eliminar(tenantId) {

    await query(
        `DELETE FROM tenant_mercadopago WHERE tenant_id = $1`,
        [tenantId]
    );
}


module.exports = { publica, cifrada, guardar, eliminar };
