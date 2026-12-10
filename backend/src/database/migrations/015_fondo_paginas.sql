-- =====================================================
-- FONDO Y TRANSPARENCIA POR PAGINA
--
-- Cada pagina de texto puede usar su imagen como fondo en
-- vez de mostrarla arriba. La transparencia va de 0 a 100:
-- 100 = la imagen se ve completa, 0 = no se ve.
-- =====================================================

ALTER TABLE paginas_contenido
    ADD COLUMN fondo_imagen   BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN opacidad_fondo INTEGER NOT NULL DEFAULT 100
        CHECK (opacidad_fondo BETWEEN 0 AND 100);
