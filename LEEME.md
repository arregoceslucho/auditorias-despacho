# Seguimiento de Auditorías de Despacho

App para el CEDI (Jerónimo Martins / Tiendas ARA): el **administrador** crea los perfiles de los auditores, les asigna formatos y se los manda por **WhatsApp**; cada **auditor** los llena desde su enlace (funciona sin señal y envía después) y cada formato queda en PDF en **su carpeta de Drive con su nombre y SAP**. El tablero tiene diagnóstico, tabla de datos, Excel y PDF. **Arrego** es el agente senior (auditoría de despacho, inventarios, redacción, informes, diagnóstico + bibliotecas de THEMENDO) con Gemini y Groq.

## Partes
| Carpeta | Qué es |
|---|---|
| `movil/` | La pantalla (la misma en la APK y en GitHub Pages para los enlaces de WhatsApp) |
| `movil/js/formatos.js` | Los 5 formatos, cálculo, validación e impresión (compartido con la nube) |
| `movil/js/tablero.js` | Indicadores, semáforo, Pareto y diagnóstico (compartido con la nube) |
| `google/nube/` | La nube en Apps Script (hojas, carpetas, PDF, Arrego) |
| `google/publicar/Codigo.gs` | Todo junto para pegar en Apps Script (`node google/publicar/armar.js`) |
| `biblioteca/` | Conocimiento de Arrego (+ `themendo/`) → `node scripts/armar-biblioteca.js` |
| `android/` | La APK (WebView con la pantalla adentro) |

## Formatos
1. Evaluación mensual (KPIs): la app sugiere el puntaje y el supervisor confirma.
2. Chequeo en muelle de 3 a 5 pallets.
3. Cargue de vehículo y precinto (temperatura en fríos).
4. Conteo ciego de pallet.
5. Reclamo de tienda y causa raíz.

## Pruebas
```
node --test pruebas/formatos.test.mjs
node google/publicar/armar.js && node google/pruebas/simular.js
node google/pruebas/servidor.js 8790 &  node pruebas/pantalla.mjs   # Chrome, 390 px
```

## Poner en marcha
1. Apps Script (cuenta de Google del administrador): pegar `google/publicar/Codigo.gs` y `appsscript.json`, ejecutar `inicializar` (en el registro sale la clave del administrador), implementar como app web (yo / cualquiera).
2. En Propiedades del script pegar `GEMINI_KEY` y `GROQ_KEY` (las pega el dueño; nunca van en el repositorio).
3. GitHub: Settings → Pages → «GitHub Actions»; secreto `AUDITORIAS_LLAVE` (texto de AUDITORIAS_LLAVE.txt), y opcionales `NUBE_URL` y `SUBIR_APK`.
4. En la app: Ajustes → dirección de la nube y «Subir biblioteca a Drive».

Nada se borra: los auditores se desactivan, las tareas se cierran.
