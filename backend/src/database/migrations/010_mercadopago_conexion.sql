-- =====================================================
-- 010 · CONEXION MERCADOPAGO POR TIENDA
--
-- Cada tienda conecta SU cuenta de MercadoPago (OAuth). El
-- dinero de las ventas va a esa cuenta, no a la de la
-- plataforma. Los tokens se guardan cifrados (AES-256-GCM,
-- ver utils/cifrado.js): nunca en texto plano.
--
-- Una tienda tiene como mucho una conexion activa.
-- =====================================================

CREATE TABLE tenant_mercadopago (

    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    tenant_id               UUID NOT NULL UNIQUE
                            REFERENCES tenants(id) ON DELETE CASCADE,

    -- ID de la cuenta de MercadoPago de la tienda (user_id)
    mp_user_id              VARCHAR(64) NOT NULL,

    -- Clave pública que MercadoPago devuelve junto con el token
    public_key              VARCHAR(255),

    -- Tokens cifrados: formato "iv.tag.texto" en base64
    access_token_cifrado    TEXT NOT NULL,
    refresh_token_cifrado   TEXT,

    -- Cuándo vence el access_token (se renueva con el refresh_token)
    expira_en               TIMESTAMPTZ,

    conectado_en            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

SELECT agregar_updated_at('tenant_mercadopago');
