claves: hallazgo, hallazgos, no conformidad, clasificacion de hallazgos, clasificación de hallazgos, critico, crítico, mayor, menor, observacion, observación, oportunidad de mejora, accion correctiva, acción correctiva, accion preventiva, correccion, corrección, contencion, contención, 8d, ishikawa, 5 porques, verificacion de eficacia, eficacia, escalamiento, plazos, cierre de hallazgos, reincidencia
# Biblioteca: Gestión de hallazgos y acciones (de la detección al cierre eficaz)

## Conceptos que hay que separar
La ISO 19011:2018 define el **hallazgo** como el resultado de evaluar la evidencia recopilada frente a los criterios de auditoría. Puede ser una no conformidad, una conformidad o una oportunidad de mejora.

| Término | Qué es | Ejemplo en el CEDI |
|---|---|---|
| **Corrección** | Arreglar el problema encontrado | Reprocesar el pallet con atún trocado |
| **Contención** | Evitar que el mismo problema salga mientras se investiga | Revisar al 100 % los pallets de esa referencia en el turno |
| **Acción correctiva** | Eliminar la causa para que no se repita | Separar ubicaciones de presentaciones parecidas y exigir escaneo de 1 caja por SKU |
| **Acción preventiva** | Actuar sobre una causa antes de que ocurra la falla | Revisar otras parejas de referencias parecidas que aún no han generado reclamos |
La ISO 9001:2015 ya no usa una cláusula aparte de «acción preventiva»: la prevención se trabaja con el pensamiento basado en riesgos (cláusula 6.1). En el CEDI se sigue usando el término porque todos lo entienden.

## Qué pide la ISO 9001 (cláusula 10.2) ante una no conformidad
1. **Reaccionar**: controlarla, corregirla y hacer frente a las consecuencias.
2. **Evaluar** si hace falta eliminar las causas: revisar y analizar la no conformidad, determinar sus causas y ver si existen otras similares o que podrían ocurrir.
3. **Implementar** las acciones necesarias.
4. **Revisar la eficacia** de las acciones correctivas.
5. Si hace falta, **actualizar los riesgos** y hacer cambios al sistema.
6. Conservar información documentada de la naturaleza del problema, las acciones y sus resultados.

## Clasificación de hallazgos
La ISO 19011 (6.4.8) permite clasificar las no conformidades según el contexto y los riesgos de la organización, de forma cuantitativa o cualitativa (por ejemplo, menor o mayor). Propuesta para el despacho:

| Clase | Criterio | Ejemplos | Respuesta | Plazo sugerido de acción |
|---|---|---|---|---|
| **Crítica** | Riesgo para la salud, la seguridad o pérdida/robo; falla de un ítem crítico que llegó o iba a llegar a tienda | Vencido despachado; ruptura de cadena de frío; precinto distinto al registrado; pallet a punto de volcarse; químicos con alimentos | Detener (no cargar), avisar de inmediato al jefe | Contención el mismo turno; plan en 48 h |
| **Mayor** | Falla de un ítem crítico detectada antes de salir, o falla repetida | 2 de 5 pallets con trocados; faltantes en la misma ruta 2 semanas seguidas | Reproceso y análisis de causa | Plan en 5 días hábiles; cierre ≤ 30 días |
| **Menor** | Falla aislada de un ítem no crítico | Etiqueta sin usuario del auditor; vinipel suelto en la parte superior | Corrección en piso y retroalimentación | Cierre ≤ 15 días |
| **Observación / oportunidad de mejora** | No incumple, pero puede mejorar | Precargue con poca luz en el muelle 6 | Registrar y evaluar | Según prioridad |

Regla: **una menor que se repite 3 veces en el mes con el mismo auditor o la misma ruta sube a mayor**.

## Cómo escribir un hallazgo (4 partes)
1. **Condición** (lo que se vio, con cifras): «En el F2 del 30/11, 2 de 5 pallets de la ruta R12 tenían atún de 80 g en lugar de 170 g».
2. **Criterio** (contra qué se compara): «Ítem 2 del F2: no hay productos trocados».
3. **Causa** (probable o confirmada): «Ubicaciones vecinas; liberación sin escaneo».
4. **Efecto o riesgo**: «Reclamo de tienda y diferencia de inventario en dos tiendas».
Ver modelos de redacción en «Redacción para auditoría de despacho».

## Qué herramienta de causa raíz usar
| Situación | Herramienta | Tiempo |
|---|---|---|
| Problema puntual con causa evidente | **5 porqués** (ejemplo en «Reclamos de tienda y causa raíz») | 15 minutos |
| Problema que se repite o tiene varias causas posibles | **Ishikawa (6M)** + votación de causas + verificación con datos | 1 hora con el equipo |
| Problema crítico, de varias áreas o con cliente afectado | **8D** | 1 a 4 semanas |

## Método 8D adaptado al despacho
El método de 8 disciplinas nació en la industria automotriz (Ford) y hoy se usa en muchos sectores.

| Disciplina | Qué se hace en el CEDI |
|---|---|
| D0 Preparación y respuesta de emergencia | Bloquear lo que pueda salir con el mismo problema; avisar al jefe |
| D1 Equipo | Auditoría, picking, inventario, transporte y quien tenga datos |
| D2 Describir el problema | Qué, dónde, cuándo, cuánto, quién lo detectó, cómo se sabe (5W2H) |
| D3 Contención | Revisión al 100 % de la referencia o ruta; separar producto sospechoso |
| D4 Causa raíz y punto de escape | Causa de que ocurrió **y** causa de que el control no lo detectó |
| D5 Elegir y verificar la solución | Probar en una ruta o turno antes de extenderla |
| D6 Implementar | Aplicar en todo el CEDI, con evidencia |
| D7 Prevenir la repetición | Actualizar procedimiento, formato, capacitación y slotting; buscar casos parecidos |
| D8 Reconocer al equipo | Cerrar formalmente y reconocer el trabajo |
El **punto de escape** (D4) es clave en auditoría: no basta saber por qué picking se equivocó; hay que saber por qué el auditor lo liberó.

## Acciones fuertes y acciones débiles
| Fuerza | Tipo de acción | Ejemplo |
|---|---|---|
| Fuerte | Elimina la posibilidad del error (diseño, bloqueo, sistema) | El WPMS no deja confirmar la línea sin escanear el código; separar físicamente referencias parecidas |
| Media | Facilita hacerlo bien | Etiquetas de color por presentación; lista de chequeo en la terminal; mejor iluminación |
| Débil | Depende de la memoria o la voluntad | «Capacitar al auditor», «recordar tener cuidado», memorando |
Una acción débil sola casi nunca cierra un hallazgo mayor que se repite. Combinar una acción fuerte o media con la capacitación.

## Verificación de eficacia
La ISO 19011 (6.7, seguimiento de la auditoría) lo dice así: «Debería verificarse si se completaron las acciones y su eficacia»; esa verificación puede hacerse en una auditoría posterior. El criterio se define **antes** de ejecutar la acción, con un indicador, una meta y una ventana de tiempo:
- «Cero reclamos por trocados en la ruta R12 durante 30 días y conformidad del ítem 2 del F2 ≥ 98 % en 8 chequeos».
- Quien verifica no debe ser quien ejecutó la acción.
- Resultado: **eficaz** (se cierra), **no eficaz** (se reabre con nuevo análisis de causa) o **no verificable aún** (se amplía la ventana).
- Tasa de eficacia = acciones eficaces ÷ acciones verificadas × 100.

## Estados de un hallazgo
Abierto → En análisis → Acción en curso → Pendiente de verificación → Cerrado eficaz.
Desvíos: **Vencido** (pasó la fecha sin evidencia) y **Reabierto** (la verificación falló o el problema volvió).

## Escalamiento
| Nivel | Cuándo | A quién |
|---|---|---|
| 1 | Hallazgo menor o mayor dentro del plazo | Supervisor de turno |
| 2 | Hallazgo vencido más de 5 días o mayor repetido | Coordinador o jefe de despacho |
| 3 | Hallazgo crítico, vencido más de 15 días o que involucra a otra área | Jefe del CEDI |
| 4 | Riesgo sanitario, de seguridad o posible hurto | Jefe del CEDI con Calidad, SST o Seguridad según el caso |
Escalar no es acusar: es pedir recursos o decisiones que el nivel anterior no tiene.

## Registro mínimo de cada hallazgo
| Campo | Ejemplo |
|---|---|
| ID y fecha | H-2026-11-045, 30/11/2026 |
| Fuente | F2, F3, F4, F5, reclamo, comité |
| Clase | Mayor |
| Condición, criterio, causa, efecto | (4 partes) |
| Corrección y contención | Reproceso de 2 pallets; revisión al 100 % de atún en el turno |
| Acción correctiva | Separar ubicaciones; escaneo obligatorio |
| Responsable y fecha | Supervisor turno mañana, 07/12 |
| Criterio de eficacia | 0 trocados de atún en 30 días |
| Estado y fecha de cierre | Pendiente de verificación |

## Indicadores de la gestión de hallazgos
- Hallazgos cerrados a tiempo (%) · tiempo promedio de cierre (días) · eficacia de acciones (%) · reincidencia (%). Fórmulas en «Indicadores de seguimiento del despacho».

Fuentes:
- ISO 19011:2018, definiciones y cláusula 6.4.8 (generación de hallazgos): https://www.unidadvictimas.gov.co/wp-content/uploads/2020/07/norma-iso-19011-2018.pdf
- ISO 9001:2015, cláusula 10.2 (no conformidad y acción correctiva): https://www.iso.org/standard/62085.html
- Método 8D (Eight disciplines problem solving): https://en.wikipedia.org/wiki/Eight_disciplines_problem_solving
