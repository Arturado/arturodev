# R04-C02: medición pública

La única fuente del ID y la activación de GTM es `analytics_v1` en Config: `{ "version": 1, "enabled": true, "gtmId": "GTM-…" }`. Si no existe, se conserva el contenedor anterior. Un documento inválido desactiva la carga. El consentimiento del navegador sigue siendo obligatorio. La API no almacena el consentimiento de analítica de cada visitante.

## Estrategia de vistas en GA4

El frontend no emite `page_view`. Configurar **una sola** fuente de vistas en GTM: una etiqueta GA4 para la carga inicial y un disparador de cambios de historial para navegación cliente, verificando que no se dupliquen vistas por el historial automático de GA4. Si la etiqueta GA4 ya mide cambios de historial automáticamente, no añadir otro disparador. Los cambios ES/EN son navegaciones distintas; los cambios de hash y filtros del blog solo deben contarse si se decide expresamente medirlos como vistas.

`generate_lead` es el único evento de conversión de contacto: se emite únicamente tras HTTP 202 con `accepted: true`. No crear otra conversión para el mismo envío. Los demás eventos públicos usan categorías cerradas; no mapear URL completas, textos de formularios, nombre, correo, teléfono, respuestas ni otras variables de datos personales.

## Revisión pendiente del contenedor externo

- Confirmar ID, estado de publicación y que solo hay una etiqueta GA4 y un destino de medición.
- Revisar disparadores de carga inicial, historial, page_view automático y filtros de rutas `/admin`.
- Comprobar que GTM/GA4 no capturan parámetros de consulta, fragmentos ni datos de formularios como dimensiones o eventos.
- Verificar en un entorno controlado consentimiento nuevo, rechazo, aceptación, revocación y navegación pública hacia `/admin`.
- Confirmar una vista por navegación real ES/EN y ninguna en `/admin`; no publicar cambios en GTM sin aprobación separada.
