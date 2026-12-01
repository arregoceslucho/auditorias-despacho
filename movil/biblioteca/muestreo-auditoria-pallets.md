claves: muestreo, muestra, cuantos pallets, aql, nca, iso 2859, 2859-1, mil std 105, nivel de inspeccion, inspeccion por atributos, aleatorio, tamano de muestra, aceptacion, rechazo, lote
# Biblioteca: Muestreo para auditar pallets y despachos

## Por qué muestrear
No siempre se puede revisar el 100 %. Un muestreo **aleatorio** y bien dimensionado permite decidir con datos si el trabajo de un auditor o de una ruta es confiable.

## Regla del CEDI (Formato 2)
El supervisor inspecciona **al azar de 3 a 5 pallets ya liberados** por el auditor, antes del cargue. Es un control de comportamiento (auditoría al auditor), no un muestreo estadístico de aceptación: sirve para retroalimentar en piso y para el Formato 1.

## Muestreo de aceptación por atributos (ISO 2859-1)
- La norma ISO 2859 (antes MIL-STD-105) da **planes de muestreo por atributos** (cumple / no cumple) indexados por el **AQL o NCA** (nivel de calidad aceptable).
- Con el tamaño del lote se busca una **letra código**; con la letra y el AQL, el tamaño de muestra (n) y los números de aceptación y rechazo.
- Niveles generales de inspección **I, II y III**: el **nivel II** es el normal y el que se usa si no se dice otro. Hay niveles especiales S-1 a S-4 para muestras pequeñas.
- Regla de decisión: se inspeccionan n unidades al azar; si los defectuosos ≤ número de aceptación (c), se acepta el lote; si no, se rechaza (reproceso al 100 %).
- Para usarlo en el CEDI: el «lote» puede ser una ruta o un turno de un auditor; la «unidad», un pallet o una línea de picking. Las tablas exactas están en la norma: no inventarlas; si se necesitan, pedirlas al área de calidad.

## Tamaño de muestra para estimar un porcentaje
n = z² × p × (1 − p) ÷ e² (con 95 % de confianza, z = 1,96).
- Para ±5 % y p desconocido (0,5): n ≈ 385. Con población pequeña N: n ÷ (1 + (n − 1) ÷ N).
- Ejemplo: un auditor libera 120 pallets al mes; para estimar su conformidad con ±10 %: n ≈ 97 → ajustado a 120 → ≈ 54 pallets al mes (unos 3 por día hábil).

## Cómo sacar la muestra al azar
- En la app o en Excel: columna `=ALEATORIO()` junto a la lista de pallets liberados, ordenar y tomar los primeros.
- En piso: elegir por número aleatorio de etiqueta o de posición en el precargue; nunca «los que se ven mejor» ni siempre los del frente.
- Estratificar: si hay naves (Secos, Fríos, Fruver), muestrear en cada una.

## Cuándo apretar o aflojar el control
- **Apretar** (más pallets por auditor, revisión al 100 % de la ruta): conformidad < 95 %, un reclamo crítico, auditor nuevo o temporada pico.
- **Aflojar** (3 pallets): 3 meses seguidos sobre la meta sin reclamos.
- Siempre registrar la decisión y la fecha en que se vuelve a evaluar.

## Errores comunes
- Muestras de conveniencia (no aleatorias): esconden los problemas.
- Concluir con muy pocos datos: un mes con 3 pallets no dice mucho; mirar la tendencia.
- No registrar los pallets revisados sin hallazgos: el porcentaje sale inflado.
