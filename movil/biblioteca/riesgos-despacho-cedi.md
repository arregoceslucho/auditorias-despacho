claves: riesgo, riesgos, matriz de riesgos, mapa de calor, probabilidad, impacto, nivel de riesgo, priorizar, priorizacion, priorización, muestreo por riesgo, amfe, fmea, npr, rpn, faltantes, sobrantes, trocados, vencidos, cadena de frio, cadena de frío, precinto, robo, hurto, perdida, pérdida, daños, averias, controles, iso 31000
# Biblioteca: Matriz de riesgos del despacho y priorización del muestreo

## Para qué sirve
Con pocas horas de supervisión no se puede auditar todo igual. La matriz de riesgos dice **dónde poner los ojos primero**: qué fallas, en qué naves, rutas o referencias, y con qué control. Es la base del programa de auditoría basado en riesgo (ver «Planes de seguimiento»). La ISO 31000 da los principios y el proceso general de gestión del riesgo (identificar, analizar, evaluar y tratar); la matriz de probabilidad × impacto es una forma práctica y muy usada de aplicarlo.

## Escalas (propuesta para el CEDI)
**Probabilidad (P)**
| Valor | Nivel | Guía en el despacho |
|---|---|---|
| 1 | Rara | Menos de una vez al año |
| 2 | Improbable | Algunas veces al año |
| 3 | Posible | Alrededor de una vez al mes |
| 4 | Probable | Alrededor de una vez a la semana |
| 5 | Casi segura | Todos los días o casi |

**Impacto (I)**
| Valor | Nivel | Guía en el despacho |
|---|---|---|
| 1 | Insignificante | Se corrige en el CEDI sin efecto en tienda |
| 2 | Menor | Reclamo leve; ajuste de inventario pequeño |
| 3 | Moderado | Reclamo que afecta la venta de la tienda o varias unidades |
| 4 | Mayor | Pérdida importante, hurto, lesión leve, incumplimiento de ruta |
| 5 | Grave | Riesgo para la salud del consumidor, sanción sanitaria, lesión grave |

**Nivel de riesgo (NR) = P × I** (de 1 a 25).
| NR | Nivel | Tratamiento |
|---|---|---|
| 15 – 25 | Extremo | Control inmediato; auditoría reforzada diaria; seguimiento del jefe del CEDI |
| 10 – 14 | Alto | Plan de acción con fecha; frecuencia reforzada |
| 5 – 9 | Medio | Controles normales; vigilar la tendencia |
| 1 – 4 | Bajo | Mantener controles |

Para estimar P use datos, no opiniones: frecuencia = eventos del tipo (F5, F2, F4) ÷ pallets despachados en el periodo. Ejemplo: 12 trocados en 3.000 pallets del mes = 4 por cada 1.000 pallets → «probable» si pasa todas las semanas.

## Matriz de riesgos del despacho (valores de ejemplo)
Los valores de P e I son ilustrativos: cada CEDI los calibra con sus reclamos y hallazgos de los últimos 3 a 6 meses.

| # | Riesgo | Causas típicas | P | I | NR | Controles existentes | Control de auditoría (formato) |
|---|---|---|---|---|---|---|---|
| 1 | Faltantes | Huecos en el centro del pallet, picking incompleto, stock de sistema que no existe | 4 | 3 | 12 Alto | Escaneo en picking | F2 ítem 1, F4 conteo ciego por capas |
| 2 | Sobrantes | Doble pick, cajas sueltas no registradas | 3 | 2 | 6 Medio | Confirmación en terminal | F4 |
| 3 | Trocados | Presentaciones o sabores parecidos en ubicaciones vecinas | 4 | 3 | 12 Alto | Slotting, lectura de código | F2 ítem 2, F4 |
| 4 | Vencidos o sin vida útil mínima | No se aplica FEFO, lotes mezclados | 2 | 5 | 10 Alto | FEFO en sistema | F2 ítem 3 |
| 5 | Ruptura de cadena de frío | Tiempo largo en muelle, vehículo sin preenfriar | 2 | 5 | 10 Alto | Cargar fríos de últimos | F3 ítem 5 y temperaturas |
| 6 | Mal paletizado / volcamiento | Pesado arriba, vinipel suelto, sobrealtura | 3 | 4 | 12 Alto | Estándar de armado | F2 ítems 4 y 6 |
| 7 | Averías / aplastados | Empaques débiles bajo carga, mala manipulación | 3 | 3 | 9 Medio | Estándar de armado | F2 ítem 5 |
| 8 | Precinto no registrado o distinto | Precinto puesto sin foto, cambio en ruta | 2 | 4 | 8 Medio | Registro de precinto | F3 precinto y foto |
| 9 | Hurto o pérdida en muelle o ruta | Zonas sin vigilancia, pallets abiertos | 2 | 4 | 8 Medio | Vigilancia, precinto | F3, F2 ítem 6, conciliación de reclamos |
| 10 | Vehículo no apto (limpieza, olores, plagas, hermeticidad) | Sin inspección previa | 2 | 4 | 8 Medio | Inspección en portería | F3 ítems 1 a 4 |
| 11 | Pallet cargado en ruta equivocada | Etiqueta ilegible, muelles compartidos | 2 | 3 | 6 Medio | Etiqueta de destino | F2 ítem 7, F3 ítem 6 |
| 12 | Químicos junto a alimentos | Carga mixta sin separación | 1 | 5 | 5 Medio | Regla de separación | F3 ítem 7 |
| 13 | Documentos incompletos | Manifiesto sin imprimir o sin entregar | 3 | 2 | 6 Medio | Lista de salida | F3 ítem 8 |

Normas colombianas relacionadas: la Resolución 2674 de 2013 exige, entre otros, rotación por primeras entradas y primeras salidas en el almacenamiento (art. 28), mantener las condiciones de refrigeración o congelación durante el transporte, con equipos que lo garanticen (art. 29), y prohíbe transportar en el mismo vehículo alimentos con sustancias peligrosas (art. 29). Por eso los riesgos 4, 5 y 12 tienen impacto 5.

## Mapa de calor (cómo leerlo)
| P \ I | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| **5** | 5 | 10 | 15 | 20 | 25 |
| **4** | 4 | 8 | **12 (1, 3)** | 16 | 20 |
| **3** | 3 | **6 (2, 13)** | **9 (7)** | **12 (6)** | 15 |
| **2** | 2 | 4 | **6 (11)** | **8 (8, 9, 10)** | **10 (4, 5)** |
| **1** | 1 | 2 | 3 | 4 | **5 (12)** |
Los números entre paréntesis son los riesgos de la matriz. La meta es mover cada riesgo hacia abajo (menos probabilidad) con controles.

## Cómo priorizar el muestreo con la matriz
Reparta la muestra de la semana en proporción al nivel de riesgo, con un mínimo por grupo para que nada quede sin mirar:

Pallets a auditar del grupo i = muestra total × NRᵢ ÷ Σ NR (mínimo 3 por grupo).

**Ejemplo**: 40 pallets por semana para F2 entre cuatro grupos.
| Grupo | NR del grupo | Cálculo | Pallets |
|---|---|---|---|
| Fríos (vida útil y frío) | 20 | 40 × 20 ÷ 54 | 15 |
| Secos con referencias parecidas | 16 | 40 × 16 ÷ 54 | 12 |
| Fruver | 12 | 40 × 12 ÷ 54 | 9 |
| Secos en general | 6 | 40 × 6 ÷ 54 | 4 |
| **Total** | 54 | | **40** |
Dentro de cada grupo, los pallets se eligen **al azar** (ver «Muestreo para auditar pallets»).

## Alternativa: AMFE (análisis de modo y efecto de falla)
El AMFE agrega la **detección**: qué tan difícil es que el control actual descubra la falla antes de que llegue a la tienda.
NPR = Severidad × Ocurrencia × Detección (cada uno de 1 a 10; NPR de 1 a 1.000; detección 10 = casi imposible de detectar).
- Útil cuando dos riesgos tienen el mismo P × I pero uno se detecta fácil (sobrante visible) y el otro no (faltante en el centro del pallet).
- Cuidado: un NPR alto por detección no siempre significa riesgo crítico; revisar siempre primero la severidad.

## Tipos de control
| Tipo | Qué hace | Ejemplos |
|---|---|---|
| **Preventivo** | Evita que ocurra | Slotting separado, escaneo obligatorio, estándar de armado |
| **Detectivo** | Lo descubre antes de salir | Auditoría de pallets (F2), conteo ciego (F4), inspección del vehículo (F3) |
| **Correctivo** | Limita el daño después | Reproceso, gestión del reclamo (F5), ajuste de inventario |
Un riesgo alto que solo tiene controles detectivos depende del cansancio del auditor: agregar un preventivo.

## Hurto y pérdidas: cómo actuar con cuidado
- Señales: faltantes repetidos en la misma tienda, ruta, transportadora o franja horaria; precintos con números que no coinciden; pallets reabiertos.
- El auditor **registra hechos** (fecha, ruta, precinto, foto) y escala de inmediato al jefe del CEDI o al área de seguridad. No acusa a nadie ni comenta el caso con otros.
- Las conclusiones las saca el área responsable con la información completa.

## Revisión de la matriz
- Trimestral, o de inmediato si hay un reclamo crítico, un cambio de proceso o una temporada pico.
- Comparar el NR estimado con lo que muestran los datos del tablero; si un riesgo «medio» genera la mayoría de los reclamos, se recalifica.
- Registrar la fecha de revisión y quién la aprobó.

Fuentes:
- ISO 31000, Gestión del riesgo: https://www.iso.org/iso-31000-risk-management.html
- Resolución 2674 de 2013, artículos 28 y 29: https://normas.cra.gov.co/Gestor/Docs/resolucion_minsaludps_2674_2013.htm
- Número de prioridad de riesgo (NPR/RPN) en AMFE: https://support.ptc.com/help/wrr/r13.0.2.0/en/wrr/PractitionersGuide/RPNs.html
