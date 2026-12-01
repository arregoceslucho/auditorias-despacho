claves: gmail, teams, chat, whatsapp, whatsapp business, sms, mensaje de texto, tono, formato, mailto, enlace de correo, gmail compose, deeplink, outlook deeplink, enlace para redactar, plantillas de gmail, modo confidencial, programar envio, programar envío, deshacer envio, respuestas rapidas, respuestas rápidas, etiquetas, mensaje de ausencia, mencion, mención, importante, urgente, seguridad, datos sensibles, datos personales, reenviar, ley 1581
# Biblioteca: Redactar en Gmail, Teams, WhatsApp Business y SMS (tono, enlaces y seguridad)

## El canal cambia el tono y el largo
| Canal | Para qué | Tono y formato | Largo |
|---|---|---|---|
| **Correo (Gmail u Outlook)** | Informes, solicitudes formales, evidencia escrita, externos | Formal: asunto claro, saludo, cuerpo, petición con fecha, firma | Lo necesario; adjunto o vínculo para el detalle |
| **Teams (chat o canal)** | Coordinación interna del día, dudas rápidas, aviso a un equipo | Cordial y directo; saludo corto; una idea por mensaje; @mención a quien debe actuar | 1 a 5 líneas |
| **WhatsApp Business** | Tareas y recordatorios a auditores en piso, avisos con enlace | Amable, claro, sin jerga; empieza por la acción | 2 a 6 líneas y un enlace |
| **SMS** | Aviso crítico cuando no hay datos ni WhatsApp | Telegráfico, sin tildes si se quiere caber en un solo mensaje | Máximo 160 caracteres |

Regla práctica: **lo que debe quedar como registro o soporte va por correo**; lo que coordina el turno va por chat; lo que necesita respuesta en minutos, por llamada o WhatsApp y luego se deja por escrito.

## Gmail
- **Plantillas**: en Gmail se puede guardar un borrador como plantilla e insertarla al redactar (menú de tres puntos > Plantillas). Úselas para el informe semanal o el recordatorio de tareas.
- **Programar envío**: flecha junto a «Enviar» > Programar envío. Útil para no escribir fuera del horario del equipo.
- **Deshacer envío**: Gmail permite cancelar el envío durante unos segundos (configurable hasta 30). Ajústelo en Configuración.
- **Adjuntos**: el límite es 25 MB en cuentas personales; si se supera, Gmail cambia el archivo por un vínculo de Google Drive. En cuentas de trabajo el administrador fija el límite. Gmail bloquea ejecutables (.exe).
- **Modo confidencial**: pone fecha de vencimiento, permite revocar el acceso y desactiva reenviar, copiar, imprimir y descargar. **No impide capturas de pantalla ni fotos** y no reemplaza el cifrado: sirve contra el reenvío accidental, no contra el intencional.
- **Formato**: Gmail respeta negrillas y viñetas; evite tablas copiadas de Excel con muchos colores (se desordenan en el celular). Mejor un PDF o un vínculo.

## Teams
- **Chat** para personas; **canal** para el equipo (queda a la vista de todos y ordenado por tema).
- **@mención** a quien debe actuar; @equipo o @canal solo para avisos que de verdad son de todos.
- **Importante** pone la etiqueta «¡IMPORTANTE!» en el mensaje; **Urgente** insiste con notificaciones repetidas. Úselo solo para algo crítico (vehículo detenido, producto fuera de temperatura).
- Escriba en un solo mensaje completo, no en cinco mensajes de una palabra.
- Las decisiones tomadas en chat se pasan al acta o al correo de seguimiento: el chat se pierde con facilidad.

## WhatsApp Business
- **Respuestas rápidas**: mensajes guardados que se insertan con un atajo (ej. «/recordatorio»).
- **Mensaje de bienvenida y de ausencia**: el de ausencia responde fuera del horario del CEDI.
- **Etiquetas**: clasifique chats (Pendiente, Tarea enviada, Resuelto).
- **Enlace «clic para chatear»**: `https://wa.me/57XXXXXXXXXX?text=` + texto codificado. El número va con indicativo de país, sin «+», espacios ni guiones.
- Modelo de tarea: «Hola, Carlos. Tienes asignado el *Chequeo en muelle* para hoy, turno mañana. Ábrelo aquí: [enlace]. Si no puedes, avísame antes de las 9:00 a. m. Gracias». (En WhatsApp el *asterisco* pone negrilla).
- No mande audios para instrucciones que deban quedar claras ni para datos (cifras, placas): se malinterpretan y no se pueden buscar.

## SMS
- Un mensaje simple admite **160 caracteres** con el alfabeto GSM-7. Un carácter fuera de ese alfabeto (emojis, comillas curvas y varias letras con tilde) cambia la codificación a UCS-2 y el límite baja a **70**. Los mensajes largos se parten en segmentos (153 o 67 caracteres cada uno) y cada segmento se cobra.
- Modelo: «CEDI: Ruta 14 retenida por temperatura. Llamar a supervisor de despacho ext 123 antes de 10:00».

## Enlaces que abren un correo ya redactado
Sirven para que la app o Arrego dejen listo un correo (destinatario, asunto y cuerpo) y la persona solo revise y envíe.

**1. mailto (estándar, RFC 6068)**
`mailto:ana@correo.com?cc=jefe@correo.com&subject=Informe%20semana%2048&body=Buenos%20d%C3%ADas...`
- Campos: `to` (la dirección va antes del «?»), `cc`, `bcc`, `subject`, `body`.
- Todo va **codificado** (encodeURIComponent): espacio = `%20`, salto de línea = `%0D%0A`, tildes en UTF-8.
- Abre el programa de correo predeterminado del equipo. Si no hay ninguno configurado, no pasa nada.
- **No admite adjuntos**. Los vínculos muy largos pueden cortarse según el navegador o el programa: mantenga el cuerpo corto y ponga el detalle en un vínculo.

**2. Gmail en el navegador**
`https://mail.google.com/mail/?view=cm&fs=1&to=ana@correo.com&su=Asunto&body=Texto`
- `su` es el asunto; también acepta `cc` y `bcc`.
- Este formato **no está documentado oficialmente** por Google: funciona hoy, pero puede cambiar. Ofrezca siempre la alternativa mailto o copiar el texto.

**3. Outlook en la web (Microsoft 365)**
`https://outlook.office.com/mail/deeplink/compose?to=&subject=&body=`
- Acepta `to` (varias direcciones separadas por coma), `cc`, `subject` y `body`; cada parámetro después del primero va con `&`.
- Codifique con encodeURIComponent: si se usa «+» para los espacios, pueden aparecer «+» en el texto.
- Se han reportado casos en que, si la sesión expiró, el primer intento abre el correo vacío; al repetir funciona.
- Tampoco permite adjuntos. Para cuentas personales existe la variante de outlook.live.com.
- No es una interfaz con garantía oficial: pruebe el vínculo en la cuenta real antes de entregarlo al equipo.

**Recomendación para la app**: ofrecer tres botones —«Abrir en Outlook», «Abrir en Gmail» y «Copiar texto»— y nunca enviar solos: la persona revisa y envía.

## Seguridad: qué no se manda por ningún canal
- **Datos personales** de auditores, conductores o clientes (cédula completa, teléfono, dirección, salud, evaluaciones) solo a quien los necesita, por el canal oficial y no por grupos. Colombia los protege con la **Ley 1581 de 2012**.
- **Contraseñas, claves de acceso o códigos de verificación**: nunca por correo, chat ni WhatsApp.
- **Evaluaciones de desempeño**: solo al evaluado y su jefe; no en grupos ni con copia a otras áreas.
- **Reenvíos**: antes de reenviar, borre el historial que no le corresponde al nuevo destinatario.
- **Vínculos compartidos**: permiso de solo lectura y, si es interno, restringido a la organización. Revise quién tiene acceso cuando termine el proyecto.
- **Fotos de evidencia**: sin rostros ni documentos personales si no aportan al hallazgo.
- **Correos sospechosos** (urgencia extraña, remitente parecido, vínculos raros, pedido de datos o pagos): no abra adjuntos, verifique por otro canal y reporte a sistemas.
- **Destinatario correcto**: el autocompletado suele equivocarse con nombres parecidos. Revise «Para» antes de enviar.

Fuentes:
- Gmail, adjuntar archivos y límite de 25 MB: https://support.google.com/mail/answer/6584?hl=es
- Gmail, crear plantillas: https://support.google.com/mail/answer/14864208?hl=es
- Gmail, programar correos: https://support.google.com/mail/answer/9214606?hl=es
- Gmail, modo confidencial: https://support.google.com/mail/answer/7674059?hl=es
- Teams, marcar un mensaje como importante o urgente: https://support.microsoft.com/office/mark-a-message-as-important-or-urgent-in-teams-ea99d5b6-1317-4550-8d75-86ff14cd4462
- Teams, @menciones: https://support.microsoft.com/en-us/topic/eb4f059d-320e-454e-b111-03361d4d6855
- WhatsApp Business, funciones (respuestas rápidas, mensaje de ausencia, etiquetas): https://www.whatsappbusiness.com/products/business-app-features/
- WhatsApp, cómo usar «clic para chatear»: https://whatsapp.com/faq/en/general/26000030
- RFC 6068, esquema URI mailto: https://www.rfc-editor.org/rfc/rfc6068
- Comunidad de Microsoft (Q&A), parámetros del deeplink de Outlook en la web: https://learn.microsoft.com/en-us/answers/questions/4619953/want-to-pre-populate-to-cc-subject-body-by-passing
- Límites de caracteres de SMS (GSM-7 y UCS-2), guía técnica: https://www.twilio.com/docs/glossary/what-sms-character-limit
- Ley 1581 de 2012, protección de datos personales: https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=49981
