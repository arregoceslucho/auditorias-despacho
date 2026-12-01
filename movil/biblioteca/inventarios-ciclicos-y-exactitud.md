claves: inventario, inventarios, conteo ciclico, conteo cíclico, conteos ciclicos, abc, clasificacion abc, exactitud de inventario, ira, exactitud de registros, ajuste, ajustes, conciliacion, conciliación, wpms, wms, diferencias de inventario, ubicacion, ubicación, reconteo, tolerancia, short pick, picking corto, peps, fefo, stock fantasma
# Biblioteca: Inventarios cíclicos, exactitud de inventario y su relación con el despacho

## Por qué le importa al auditor de despacho
Muchos errores que aparecen en el muelle nacen en el inventario:
- El WPMS (el sistema de gestión de bodega del CEDI) dice que hay 20 cajas en la ubicación y hay 14 → **picking corto** y **faltante** en tienda.
- La ubicación tiene una referencia distinta a la registrada → **trocado** aunque el picker «haya hecho todo bien».
- Lotes mezclados en la misma ubicación → se despacha el más nuevo y queda el viejo → **vencidos** más adelante.
Por eso los reclamos de faltantes y trocados se deben cruzar con las diferencias de inventario de la misma referencia y ubicación.

## Conteo cíclico frente a inventario general
| | Inventario general (físico total) | Conteo cíclico |
|---|---|---|
| Qué cuenta | Todo, una o dos veces al año | Una parte cada día o semana |
| Operación | Normalmente se detiene | Sigue funcionando |
| Qué busca | Cifra contable | Encontrar y corregir **causas** de diferencias |
| Riesgo | Muchas diferencias juntas, difíciles de explicar | Pocas diferencias, recientes, fáciles de investigar |

## Clasificación ABC para decidir la frecuencia
La mayoría de los programas de conteo cíclico usan la clasificación ABC: las referencias que más se mueven o más valen se cuentan más seguido.
- **A**: el grupo pequeño de referencias que concentra la mayor parte de los movimientos o del valor.
- **B**: intermedias.
- **C**: muchas referencias con poco movimiento.
En un CEDI de despacho a tiendas conviene clasificar por **líneas de picking** (movimientos) además de por valor: lo que más se toca es lo que más se descuadra.

**Ejemplo de frecuencias** (cada CEDI fija las suyas; algunas guías proponen contar las A cada semana y el resto por trimestre):
| Clase | Referencias | Conteos al año | Conteos al año (total) |
|---|---|---|---|
| A | 800 | 12 (mensual) | 9.600 |
| B | 1.200 | 4 (trimestral) | 4.800 |
| C | 2.000 | 2 (semestral) | 4.000 |
| **Total** | 4.000 | | **18.400** |
Conteos por día hábil = 18.400 ÷ 300 días ≈ **61 conteos diarios**. Si el equipo no da abasto, se baja la frecuencia de C antes que la de A.

## Otros métodos de selección
| Método | Cómo funciona | Cuándo sirve |
|---|---|---|
| **Aleatorio** | Se eligen referencias o ubicaciones al azar cada día | Para estimar la exactitud general sin sesgo |
| **Grupo de control** | Un grupo pequeño se cuenta muchas veces en poco tiempo | Para encontrar fallas del método de conteo |
| **Por oportunidad** | Se cuenta cuando pasa algo: ubicación en cero, picking corto, reabastecimiento, ingreso | Bajo costo: la ubicación está casi vacía |
| **Por zona** | Cada contador tiene su zona | Responsabilidad clara |
| **Por reclamo** | Cada faltante o trocado de tienda dispara un conteo de esa referencia y ubicación | Une auditoría de despacho e inventario |

## Exactitud de inventario (IRA)
- **Por registros**: IRA = registros que coinciden (dentro de tolerancia) ÷ registros contados × 100.
- **Por unidades**: IRA = [1 − (Σ |diferencias| ÷ Σ cantidad del sistema)] × 100.
Ejemplo: sistema 375 unidades, físico 354 → diferencia 21 → 1 − 21 ÷ 375 = **94,4 %**.

Importante: sumar las diferencias en **valor absoluto**. Si una ubicación tiene +10 y otra −10, el neto es cero pero hay 20 unidades mal registradas.

**Tolerancias**: la empresa define cuánta diferencia se acepta como «exacta» por clase. Ejemplo de política (ilustrativo): A 0 %, B ± 1 %, C ± 2 %. Lo que se pasa de la tolerancia se investiga antes de ajustar.
Una exactitud de 90 % puede sonar bien, pero la meta de un buen programa es acercarse al 100 %.

## Procedimiento de un conteo cíclico bien hecho
1. **Generar la lista** del día (ABC + oportunidad + reclamos).
2. **Contar sin movimiento**: que no haya picking ni reabastecimiento en esa ubicación mientras se cuenta, o registrar la hora exacta.
3. **Conteo ciego**: el contador no ve la cantidad del sistema (igual que en el F4).
4. **Comparar**: si está dentro de tolerancia, se confirma.
5. **Reconteo** por otra persona si hay diferencia.
6. **Investigar antes de ajustar**: transacciones pendientes, ubicaciones vecinas, recibos sin ubicar, devoluciones, averías sin registrar.
7. **Ajustar** con aprobación según el valor (supervisor, jefe) y con la **causa** registrada.
8. **Corregir la causa** (ver abajo) y, si aplica, abrir un hallazgo.

## Conciliación con el WPMS: qué revisar antes de ajustar
| Revisión | Pregunta |
|---|---|
| Picking no confirmado | ¿Hay tareas tomadas físicamente que aún no se confirmaron en la terminal? |
| Recibos en tránsito | ¿Llegó mercancía que está en el muelle de recibo pero no ubicada? |
| Reabastecimientos | ¿Se movió producto de reserva a picking sin registrar? |
| Ubicaciones vecinas | ¿El producto faltante está en la ubicación de al lado? |
| Averías y devoluciones | ¿Hay producto en zona de averías o devoluciones sin descargar? |
| Despachos | ¿Hay reclamos de sobrante de la misma referencia en tiendas (salió de más)? |
Un faltante en el CEDI y un sobrante en tienda de la misma referencia el mismo día suelen ser **el mismo error**.

## Causas típicas de diferencias
- Picking sin escanear o confirmando cantidades sin contar.
- Producto ubicado en un lugar distinto al registrado.
- Unidades de medida confundidas (caja frente a unidad, display frente a caja).
- Cambios en el maestro de artículos sin actualizar etiquetas.
- Averías retiradas sin registro.
- Hurto (se escala con cuidado; ver «Matriz de riesgos del despacho»).

## Requisitos sanitarios del almacenamiento que el conteo también revisa
La Resolución 2674 de 2013 (art. 28) pide, entre otros: control de primeras entradas y primeras salidas para garantizar la rotación; estibas o plataformas limpias, separadas al menos 15 cm del piso y con separación mínima de 60 cm de las paredes perimetrales; y almacenamiento de plaguicidas, detergentes y desinfectantes en áreas independientes. El contador que ve producto vencido, lotes mezclados o estibas pegadas a la pared lo reporta como novedad.

## Indicadores del programa
| Indicador | Fórmula |
|---|---|
| Exactitud por registros (IRA) | Ubicaciones exactas ÷ ubicaciones contadas × 100 |
| Exactitud por unidades | 1 − Σ \|diferencias\| ÷ Σ sistema |
| Cumplimiento del programa | Conteos hechos ÷ conteos programados × 100 |
| Ajustes con causa | Ajustes con causa registrada ÷ ajustes × 100 (meta 100 %) |
| Valor ajustado neto y absoluto | Σ diferencias × costo; Σ \|diferencias\| × costo |
| Referencias reincidentes | Referencias con diferencia en 2 o más conteos del trimestre |

## Cómo lo usa Arrego
- Cruza el Pareto de reclamos de faltantes y trocados (F5) y las diferencias del conteo ciego (F4) por referencia: si coinciden, propone un conteo cíclico de esas ubicaciones y revisar el slotting.
- En el plan de seguimiento puede incluir «conteo por reclamo» como tarea.
- Recuerda que el ajuste de inventario no es la solución: la solución es eliminar la causa.

Fuentes:
- Cycle count (definición, ABC y métodos): https://en.wikipedia.org/wiki/Cycle_count
- NetSuite, conteo cíclico, fórmulas de exactitud y métodos: https://www.netsuite.com/portal/resource/articles/inventory-management/using-inventory-control-software-for-cycle-counting.shtml
- Scandit, guía de conteo cíclico (grupo de control y aleatorio): https://www.scandit.com/resources/guides/what-is-cycle-counting/
- Resolución 2674 de 2013, artículo 28: https://normas.cra.gov.co/Gestor/Docs/resolucion_minsaludps_2674_2013.htm
