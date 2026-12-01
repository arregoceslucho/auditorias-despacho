claves: indicadores, kpi, kpis, formulas, fórmulas, exactitud de despacho, otif, on time in full, pedido perfecto, perfect order, conformidad, reincidencia, tiempo de cierre, tasa de escape, cobertura de auditoria, reclamos por mil, ppm, semaforo, semáforo, tendencia, media movil, grafico p, gráfico p, grafico de control, limites de control, control estadistico, causa especial
# Biblioteca: Indicadores de seguimiento del despacho y de la auditoría

## Dos familias de indicadores
- **Del despacho** (resultado del proceso): ¿la tienda recibió lo correcto, completo, a tiempo y en buen estado?
- **De la auditoría** (resultado del control): ¿el equipo de auditoría detecta, registra y cierra a tiempo?
Un tablero solo con indicadores de auditoría puede verse verde mientras las tiendas reclaman. Siempre cruzar las dos familias.

## Indicadores del despacho
| Indicador | Fórmula | Fuente | Comentario |
|---|---|---|---|
| **Exactitud por línea** | Líneas sin diferencia ÷ líneas verificadas × 100 | F4 | Meta de referencia del CEDI ≥ 99 % |
| **Exactitud por unidad** | 1 − (Σ unidades con diferencia ÷ Σ unidades verificadas) | F4 | Útil cuando las líneas tienen cantidades muy distintas |
| **Pedidos o pallets sin reclamo** | Pallets despachados sin reclamo ÷ pallets despachados × 100 | F5 + WPMS | Base del KPI 1 del F1 |
| **Reclamos por cada 1.000 pallets** | Reclamos ÷ pallets despachados × 1.000 | F5 + WPMS | Permite comparar meses con volúmenes distintos |
| **OTIF** | Cajas entregadas a tiempo y completas ÷ cajas pedidas × 100 | Transporte + tienda | Definir y escribir la regla (ver abajo) |
| **Pedido perfecto** | % a tiempo × % completo × % sin daño × % documentos correctos | Varias | Multiplica las fallas: es más exigente |
| **Rutas despachadas a tiempo** | Rutas que salen en la hora programada ÷ rutas × 100 | F3 / garita | Cruzar con productividad del auditor |
| **Vehículos aptos** | Vehículos con todos los ítems críticos conformes ÷ inspeccionados × 100 | F3 | Meta del tablero ≥ 95 % |
| **Cadena de frío conforme** | Vehículos de fríos con temperatura en rango ÷ vehículos de fríos × 100 | F3 | Meta: 100 % |

### OTIF: escribir la regla antes de medir
No existe una definición única de OTIF; cada cliente y empresa lo calcula distinto. Un estudio de McKinsey sobre el sector de consumo propone medirlo **por cajas**: cantidad de cajas entregadas en destino en la fecha solicitada, sin contar sobrantes ni producto equivocado. Para el CEDI conviene dejar escrito:
- ¿«A tiempo» es la fecha pedida por la tienda o la ventana de entrega de la ruta?
- ¿«Completo» se mide por pedido, por línea o por caja? (por caja da crédito a entregas parciales; por pedido es más estricto).
- Los sobrantes y trocados **no** suman como entregados.
Ejemplo: la tienda pidió 1.000 cajas para el martes; llegaron el martes 960, de ellas 10 trocadas → OTIF por cajas = 950 ÷ 1.000 = 95 %.

### Pedido perfecto (ejemplo)
APQC lo calcula multiplicando el porcentaje de entregas a tiempo, completas, sin daño y con documentación correcta.
0,97 × 0,985 × 0,995 × 0,99 = 0,941 → **94,1 %**. Cuatro indicadores «buenos» por separado dan un pedido perfecto bastante más bajo.

## Indicadores de la auditoría
| Indicador | Fórmula | Meta sugerida |
|---|---|---|
| **Conformidad en muelle** | Pallets sin hallazgos ÷ pallets revisados en F2 × 100 | ≥ 95 % (tablero) |
| **Efectividad de detección** | 1 − (pallets con reclamo ÷ pallets auditados y despachados) | ≥ 99,5 % (KPI 1) |
| **Tasa de escape** | Errores encontrados en tienda ÷ (errores detectados en el CEDI + errores en tienda) × 100 | Bajar mes a mes |
| **Cobertura de auditoría** | Pallets auditados ÷ pallets despachados × 100 | Según el plan |
| **Cumplimiento del plan** | Formatos ejecutados ÷ programados × 100 | ≥ 90 % |
| **Tiempo de cierre** | Promedio de (fecha de cierre − fecha del hallazgo), en días | Menor al plazo de su clase |
| **Cierre a tiempo** | Hallazgos cerrados dentro del plazo ÷ hallazgos con plazo vencido en el periodo × 100 | ≥ 90 % |
| **Eficacia de acciones** | Acciones eficaces ÷ acciones verificadas × 100 | ≥ 80 % |
| **Reincidencia** | Hallazgos repetidos (mismo ítem y mismo auditor o ruta en 90 días) ÷ hallazgos del periodo × 100 | Bajar mes a mes |
| **Concordancia** | Kappa entre auditores (ver «Calibración») | ≥ 0,75 |

**Ejemplo de tasa de escape**: en noviembre el CEDI detectó y corrigió 190 errores de picking antes de cargar, y las tiendas reportaron 10 → escape = 10 ÷ 200 = **5 %**. Es decir, la auditoría atrapó el 95 % de los errores conocidos.

## Normalizar antes de comparar
- Comparar auditores con **tasas**, no con conteos: 3 reclamos en 900 pallets no es lo mismo que 3 en 150.
- Reclamos por cada 1.000 pallets: 18 reclamos ÷ 12.000 pallets × 1.000 = **1,5**.
- Si una persona tiene muy pocos casos en el mes (menos de 30 pallets auditados), mostrar el dato pero no calificar solo con él; sumar dos o tres meses.

## Semáforos
Un semáforo útil tiene **tres franjas escritas** y no cambia cada mes:
| Indicador | Verde | Amarillo | Rojo |
|---|---|---|---|
| Conformidad en muelle | ≥ 95 % | 90 – 94,9 % | < 90 % |
| Exactitud por línea | ≥ 99 % | 98 – 98,9 % | < 98 % |
| Cierre a tiempo | ≥ 90 % | 75 – 89,9 % | < 75 % |
| Reclamos críticos del auditor en el mes | 0 | 1 | ≥ 2 |
Las franjas amarillas son una propuesta: el CEDI las ajusta, pero las deja fijas al menos un trimestre.

## Tendencias
- Mirar **mínimo 6 periodos** antes de hablar de tendencia.
- **Media móvil de 4 semanas** = promedio de las últimas 4 semanas; suaviza los saltos de una semana.
- No reaccionar a un solo dato: primero ver si está fuera de los límites de control (abajo).

## Gráfico de control p (proporción de no conformes)
Sirve para saber si un cambio en la conformidad es **variación normal** o una **causa especial** que hay que investigar. Según el manual de estadística de ingeniería del NIST:
- Línea central: p̄ = total de no conformes ÷ total revisado.
- Límite superior: LCS = p̄ + 3 × √(p̄ × (1 − p̄) ÷ n).
- Límite inferior: LCI = p̄ − 3 × √(p̄ × (1 − p̄) ÷ n); si sale negativo, se usa 0.
- n = tamaño de cada muestra. Si cada semana se revisa un número distinto de pallets, se calculan los límites con el n de cada semana.

**Ejemplo**: 8 semanas, 100 pallets revisados por semana en F2, pallets no conformes: 4, 6, 3, 5, 7, 2, 5, 4 (total 36).
- p̄ = 36 ÷ 800 = 0,045 (4,5 %).
- √(0,045 × 0,955 ÷ 100) = 0,0207 → 3 × 0,0207 = 0,062.
- LCS = 0,045 + 0,062 = **0,107 (10,7 %)**; LCI = 0,045 − 0,062 < 0 → **0**.
- Si la semana 9 da 12 no conformes en 100 (12 %), queda **por encima del LCS**: algo cambió (personal nuevo, temporada, una referencia problema). Se investiga esa semana.
- Si una semana se revisan solo 60 pallets: LCS = 0,045 + 3 × √(0,045 × 0,955 ÷ 60) ≈ 0,125 (12,5 %).

**Señales de causa especial** más usadas (reglas de Western Electric, según el NIST): un punto fuera de los límites de 3 sigmas; 2 de los últimos 3 puntos más allá de 2 sigmas del mismo lado; 8 puntos seguidos del mismo lado de la línea central; 6 puntos seguidos subiendo o bajando. Si no hay señales, el proceso es estable: para mejorarlo hay que cambiar el método, no regañar a la persona de la semana más alta.

## Cómo presentar los indicadores
1. Valor actual, meta y semáforo.
2. Diferencia contra el periodo anterior (en puntos porcentuales).
3. Gráfico de tendencia o de control con la meta dibujada.
4. Una frase de lectura: «La conformidad bajó a 91 % por trocados en secos; está dentro de los límites de control, es variación normal, pero sigue bajo la meta».

## Errores comunes con los indicadores
- Promediar porcentajes de auditores con volúmenes distintos (usar el total: Σ conformes ÷ Σ revisados).
- Cambiar la fórmula a mitad de año sin dejarlo escrito.
- Medir solo lo que el auditor controla y no lo que recibe la tienda.
- Metas de «100 %» sin plan para lograrlas: generan registros maquillados.

Fuentes:
- NIST/SEMATECH e-Handbook of Statistical Methods, gráficos p: https://itl.nist.gov/div898/handbook/pmc/section3/pmc332.htm
- NIST/SEMATECH e-Handbook, reglas de Western Electric: https://itl.nist.gov/div898/handbook/pmc/section3/pmc32.htm
- APQC, Perfect order performance: https://www.apqc.org/resources/benchmarking/open-standards-benchmarking/measures/perfect-order-performance
- McKinsey, Defining «on-time, in-full» in the consumer sector: https://www.mckinsey.com/capabilities/operations/our-insights/defining-on-time-in-full-in-the-consumer-sector
