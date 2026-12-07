-- =====================================================
-- TRANSPARENCIA DE LA IMAGEN DE FONDO DE LA PORTADA
--
-- Opacidad de la imagen en porcentaje: 100 = se ve completa,
-- 0 = invisible (queda el fondo normal de la tienda). Se
-- conserva aunque se cambie la imagen.
-- =====================================================

ALTER TABLE configuracion_apariencia
    ADD COLUMN opacidad_portada INTEGER NOT NULL DEFAULT 100
        CHECK (opacidad_portada BETWEEN 0 AND 100);
