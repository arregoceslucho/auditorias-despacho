claves: plantilla, plantillas, formato nuevo, crear formato, disenar formato, diseñar formato, lista de chequeo, checklist, item, ítem, escala, item critico, ítem crítico, encabezado, firmas, version, versión, control documental, codigo de formato, digitalizar, formato en papel, campos, no aplica
# Biblioteca: Diseño de plantillas y formatos de auditoría (listas de chequeo)

## Para qué sirve este documento
Para que Arrego pueda **crear una plantilla nueva a pedido** (o mejorar una existente) con la misma calidad de los 5 formatos del CEDI: encabezado completo, ítems que se puedan observar y medir, escala clara, ítems críticos, evidencia, firmas y control de versión.

## Anatomía de un buen formato
| Parte | Qué lleva | Ejemplo en los formatos del CEDI |
|---|---|---|
| **Identificación** | Código, título, versión, fecha de vigencia | «FORMATO 2 – AUDITORÍA AL AUDITOR – VERIFICACIÓN EN MUELLE» |
| **Encabezado** | Quién, cuándo, dónde, a quién se audita | Fecha, turno, auditor y SAP, ruta, muelle, supervisor |
| **Instrucciones** | 1 a 3 líneas: cómo se llena y qué no hacer | «Inspección aleatoria de 3 a 5 pallets ya liberados» |
| **Cuerpo** | Ítems de verificación, tablas de conteo o campos numéricos | 8 ítems por pallet (F2), líneas contado/sistema (F4) |
| **Resultado** | Cálculo automático: conformidad, nota, diferencias | Nota ponderada (F1), % de pallets conformes (F2) |
| **Acciones** | Reproceso, compromisos, observaciones | «Compromisos de mejora inmediata» |
| **Firmas** | Quien audita y quien es auditado (nombre y cédula/SAP) | Supervisor y auditor; auditor y conductor (F3) |

## Campos del encabezado (lista mínima)
- Fecha (y hora si el resultado depende del momento: cargue, temperatura).
- Nave (Secos, Fríos, Fruver) y turno (Mañana, Tarde, Noche).
- Persona auditada (nombre y SAP) y quien audita.
- Objeto auditado: ruta, tienda, pallet (LPN), placa, pedido o tarea.
- Lugar: muelle o zona de precargue.
Regla: todo lo que después se quiera **filtrar en el tablero** debe ser un campo propio (no escrito dentro de una observación).

## Cómo escribir ítems medibles y observables
Un ítem bien escrito se puede responder igual por dos auditores distintos. Reglas:
1. **Una sola cosa por ítem.** «Etiqueta visible y vinipel firme» son dos ítems.
2. **Describe la condición que se espera**, no la acción del auditor: «La etiqueta de destino es visible y legible».
3. **Criterio explícito** cuando hay un número: «vida útil restante ≥ la mínima de la ficha del producto», «temperatura del producto dentro del rango de la ficha».
4. **Observable en el momento**: si no se puede ver en piso, va en otro formato o se verifica en el sistema.
5. **Sin palabras vagas**: «adecuado», «correcto», «buen estado» solo si se dice qué significa.

| Mal escrito | Por qué falla | Bien escrito |
|---|---|---|
| «Pallet bien armado» | No dice qué es «bien» | «Base pesada, liviano arriba, sin cajas sobresalidas del borde de la estiba» |
| «Revisar fechas» | Es una acción, no un criterio | «Los perecederos cumplen la vida útil mínima exigida» |
| «Vehículo limpio y sin olores» | Dos condiciones | Ítem 1: «Carrocería limpia y seca»; ítem 2: «Sin olores extraños» |
| «Temperatura OK» | Sin rango ni unidad | «Temperatura del producto (°C) registrada y dentro del rango de la ficha» |

## Escalas
| Escala | Cuándo usarla | Cuidado |
|---|---|---|
| **Cumple / No cumple / No aplica** | Listas de chequeo en piso (F2, F3) | «No aplica» solo cuando el ítem no corresponde (ej. unidad de frío en secos); nunca para «no alcancé a revisar» |
| **1 a 5 con descriptores** | Desempeño (F1) | Cada número necesita un texto ancla («4 – Cumple la meta sin novedades relevantes»); sin anclas cada evaluador califica distinto |
| **Numérica con meta** | Conteos, temperaturas, tiempos | Indicar unidad, decimales y rango válido (ej. −30 a 40 °C) |
| **Lista de opciones** | Tipo de novedad, origen, estado | Incluir «Otro» con campo de texto y revisar cada mes si «Otro» crece |

**Conformidad de una lista de chequeo** = ítems que cumplen ÷ (ítems evaluados − ítems «No aplica») × 100.
**Unidad conforme** (pallet, vehículo) = todos sus ítems cumplen. Es más exigente y más útil para el tablero que el promedio de ítems.

## Ítems críticos
Un ítem es **crítico** cuando su falla puede causar daño a la salud, pérdida económica directa o un reclamo grave: cantidades, trocados, FEFO, estabilidad del pallet, limpieza y frío del vehículo, carga asegurada.
- Regla de decisión: **un crítico que falla vuelve no conforme la unidad completa** y dispara una acción inmediata (reproceso, no cargar).
- Marcar los críticos en el formato (en la app: `critico: true`) y explicar en las instrucciones qué pasa si fallan.
- No abusar: si todo es crítico, nada lo es. Lo normal es que sean entre un tercio y la mitad de los ítems.

## Evidencia
- **Foto obligatoria** cuando el hallazgo puede discutirse después: precinto, carga antes de cerrar, producto averiado, reclamo de tienda.
- **Dato del sistema** cuando se compara contra el WPMS (cantidad, LPN, tarea).
- **Observación escrita** corta en cada «No cumple»: qué se vio, cuánto y dónde.
- La ISO 19011 llama evidencia de auditoría a los «registros, declaraciones de hechos o cualquier otra información pertinente para los criterios de auditoría»: sin evidencia no hay hallazgo.

## Firmas
- Quien audita y quien es auditado; si hay un tercero (conductor), también.
- La firma del auditado significa «conozco el resultado», no «estoy de acuerdo». Si no está de acuerdo, se escribe en observaciones.

## Versión y control documental (ISO 9001, 7.5)
La ISO 9001:2015 pide que la información documentada tenga identificación, formato adecuado, revisión y aprobación, y control de cambios. En la práctica:
- **Código** único (FORMATO 6, F6) y **versión** (v1, v2…) con fecha de vigencia.
- Registro de cambios: qué cambió, por qué, quién aprobó.
- Retirar las versiones viejas impresas del piso; en la app solo debe quedar activa la vigente.
- Los registros llenos no se borran ni se editan después de firmados; si hay un error, se anota la corrección.

## Errores comunes al diseñar formatos
1. Demasiados ítems: un chequeo en piso de más de 10 a 12 ítems por unidad se llena a la carrera.
2. Ítems dobles o vagos (ver tabla).
3. Sin espacio para la acción tomada: se registra el problema, pero no qué se hizo.
4. Campos de texto libre donde debería haber opciones: después no se puede hacer Pareto.
5. Sin regla de «No aplica»: inflan la conformidad.
6. Pedir datos que nadie va a usar.
7. No probarlo antes: el formato «perfecto» en la oficina no se puede llenar en el muelle con guantes y frío.

## Cómo digitalizar un formato en papel
1. **Inventario**: fotografiar el formato y listar cada campo, su tipo y si es obligatorio.
2. **Limpiar**: quitar duplicados, separar ítems dobles, convertir textos libres repetidos en opciones.
3. **Asignar tipo de campo** (los que usa la app hoy): texto, numero, fecha, hora, mes, opciones, area (texto largo), foto, firma, auto (se llena con el perfil del auditor: nombre, SAP, nave, turno).
4. **Definir cálculos**: conformidad, nota, diferencias, alertas, ítems críticos.
5. **Prueba piloto** de una semana con 2 o 3 auditores; medir el tiempo de llenado y preguntar qué sobra.
6. **Calibrar**: dos personas llenan el mismo caso y se comparan resultados (ver «Calibración de auditores»).
7. **Publicar la versión 1**, retirar el papel y comunicar el cambio.
8. Mantener una **versión imprimible** para cuando no haya señal o falle el teléfono.

## Lo que Arrego pregunta antes de crear una plantilla
1. ¿Qué proceso se audita y qué problema se quiere controlar?
2. ¿Quién la llena, dónde y en cuánto tiempo?
3. ¿Contra qué criterio se compara (procedimiento, norma, ficha técnica)?
4. ¿Qué ítems son críticos y qué pasa si fallan?
5. ¿Qué evidencia es obligatoria?
6. ¿Qué indicador debe salir para el tablero?

## Ejemplo: plantilla nueva «Auditoría de devoluciones en muelle»
| Sección | Campo o ítem | Tipo | Crítico |
|---|---|---|---|
| Encabezado | Fecha, turno, auditor (auto), tienda origen, placa, N.º de devolución | fecha, opciones, auto, texto | — |
| Ítem 1 | Las cantidades físicas coinciden con el documento de devolución | Cumple/No cumple/NA | Sí |
| Ítem 2 | Los productos están separados por motivo (avería, vencido, sobrante) | Cumple/No cumple/NA | No |
| Ítem 3 | Los productos de cadena de frío llegan dentro del rango de la ficha | Cumple/No cumple/NA | Sí |
| Ítem 4 | Las averías tienen foto y quedan en zona identificada | Cumple/No cumple/NA | No |
| Campos | Unidades recibidas, unidades según documento, temperatura (°C) | numero | — |
| Evidencia | Foto de la devolución | foto | — |
| Cierre | Observaciones, firma de quien recibe y del conductor | area, firma | — |

Fuentes:
- ISO 19011:2018, definición de evidencia de auditoría (3.9): https://www.unidadvictimas.gov.co/wp-content/uploads/2020/07/norma-iso-19011-2018.pdf
- ISO 9001:2015, cláusula 7.5 (información documentada): https://www.iso.org/standard/62085.html
- Resolución 2674 de 2013 (criterios sanitarios de almacenamiento y transporte que sirven de criterio en ítems): https://normas.cra.gov.co/Gestor/Docs/resolucion_minsaludps_2674_2013.htm
