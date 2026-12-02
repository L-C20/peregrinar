// =====================================================
// CIFRADO DE TOKENS
//
// AES-256-GCM con la clave CLAVE_CIFRADO (32 bytes en hex).
// GCM autentica el dato: si alguien altera el texto cifrado,
// descifrar falla en vez de devolver basura.
//
// Formato: base64(iv) . base64(tag) . base64(texto)
// =====================================================

const crypto = require("crypto");
const config = require("../config/env");

const ALGORITMO = "aes-256-gcm";


function clave() {

    const hex = config.mercadopagoOAuth.claveCifrado;

    if (!/^[0-9a-fA-F]{64}$/.test(hex)) {
        throw new Error(
            "CLAVE_CIFRADO no está configurada o no tiene 64 caracteres hexadecimales"
        );
    }

    return Buffer.from(hex, "hex");
}


function cifrar(texto) {

    const iv = crypto.randomBytes(12);
    const cifrador = crypto.createCipheriv(ALGORITMO, clave(), iv);

    const cifrado = Buffer.concat([
        cifrador.update(texto, "utf8"),
        cifrador.final()
    ]);

    return [
        iv.toString("base64"),
        cifrador.getAuthTag().toString("base64"),
        cifrado.toString("base64")
    ].join(".");
}


function descifrar(valor) {

    const [iv, tag, cifrado] = String(valor).split(".");

    if (!iv || !tag || !cifrado) {
        throw new Error("Texto cifrado con formato inválido");
    }

    const descifrador = crypto.createDecipheriv(
        ALGORITMO, clave(), Buffer.from(iv, "base64")
    );

    descifrador.setAuthTag(Buffer.from(tag, "base64"));

    return Buffer.concat([
        descifrador.update(Buffer.from(cifrado, "base64")),
        descifrador.final()
    ]).toString("utf8");
}


module.exports = { cifrar, descifrar };
