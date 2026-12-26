# ADR-0002: Cloudinary solo para fotos, en el plan gratuito

- **Estado:** Aceptada
- **Fecha:** 2026-10-09

## Contexto

El panel permite mostrar anuncios y videos cortos. Subir video a Cloudinary consume rápido los créditos del plan gratuito, y el plan pago cuesta alrededor de USD 89 al mes, demasiado para un comercio pequeño.

## Decisión

Cloudinary guarda **solo fotos** (productos, banners y comprobantes SINPE), con subida firmada desde una Cloud Function y formato y calidad automáticos. Los videos **no se suben**: se pegan enlaces de TikTok, Instagram o YouTube.

## Consecuencias

- El costo de Cloudinary se mantiene en USD 0.
- La subida firmada limita el tipo y el peso de cada archivo.
- Conviene configurar una alerta de uso en Cloudinary.
