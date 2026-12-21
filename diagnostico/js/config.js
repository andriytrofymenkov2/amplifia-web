/* Configuración del Diagnóstico Grupo Amplifia 360
   - endpoint: URL de la Edge Function de Supabase que guarda el diagnóstico y manda los emails.
     Ej: 'https://XXXXXXXX.supabase.co/functions/v1/diagnostico'
     Si queda vacío, el diagnóstico funciona igual pero NO se guarda ni se envía nada (modo prueba).
   - urlPublica: dirección donde va a vivir el diagnóstico (se usa al compartir). */
window.AMPLIFIA_CONFIG = {
  endpoint: 'https://cixkfrakavunzffkdmtr.supabase.co/functions/v1/diagnostico',
  urlPublica: 'https://www.grupoamplifia.com/diagnostico/',
};
