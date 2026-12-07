-- =====================================================
-- IMAGEN DE FONDO DE LA PORTADA
--
-- Imagen opcional detrás del texto de bienvenida de la tienda.
-- tono_portada dice si la zona del texto es clara u oscura,
-- para que la tienda elija el color de la letra:
--
--   claro   -> texto oscuro
--   oscuro  -> texto blanco
--   NULL    -> sin imagen, o sin dato: se usa el diseño de siempre
-- =====================================================

ALTER TABLE configuracion_apariencia
    ADD COLUMN imagen_portada TEXT,
    ADD COLUMN tono_portada TEXT
        CHECK (tono_portada IS NULL OR tono_portada IN ('claro', 'oscuro'));
