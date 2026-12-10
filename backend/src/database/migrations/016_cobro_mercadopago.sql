-- =====================================================
-- COBRO CON MERCADO PAGO EN EL PEDIDO
--
-- pago_estado: lo que informa Mercado Pago sobre el cobro.
--   sin_pago  = el pedido no se cobra por Mercado Pago
--   pendiente = esperando que el cliente termine de pagar
--   aprobado  = cobrado (el pedido pasa a confirmado)
--   rechazado = el pago no se completó o se devolvió
--
-- preferencia_mp_id y pago_mp_id guardan los ids de Mercado
-- Pago para poder rastrear cada cobro.
-- =====================================================

ALTER TABLE pedidos
    ADD COLUMN pago_estado TEXT NOT NULL DEFAULT 'sin_pago'
        CHECK (pago_estado IN ('sin_pago', 'pendiente', 'aprobado', 'rechazado')),
    ADD COLUMN preferencia_mp_id TEXT,
    ADD COLUMN pago_mp_id TEXT;
