# Catálogo de plantillas de auditoría (CEDI)

`plantillas.json` trae **17 plantillas listas** para cargar en la app como formatos personalizados. Se redactaron con nuestras palabras a partir de normas, guías oficiales y documentos universitarios (ver «Fuentes»), adaptadas a la operación de despacho de un CEDI. No reemplazan los 5 formatos fijos: los complementan.

## Plantillas

| Código | Título | Categoría |
|---|---|---|
| CAT-01 | Auditoría de zona de precargue y liberación de pallets | Despacho |
| CAT-02 | Auditoría de picking y empaque por muestra | Despacho |
| CAT-03 | Inspección sanitaria y física del vehículo antes del cargue | Cargue y transporte |
| CAT-04 | Control de cargue, precinto y salida por garita | Seguridad |
| CAT-05 | Control de cadena de frío en despacho | Cadena de frío |
| CAT-06 | Verificación de termómetros y registradores de temperatura | Cadena de frío |
| CAT-07 | Conteo cíclico de ubicaciones | Inventario |
| CAT-08 | Auditoría 5S en despacho y muelles (puntaje 1 a 5) | Calidad |
| CAT-09 | Inspección de seguridad en muelles y operación de equipos (SST) | Seguridad |
| CAT-10 | Evaluación mensual de proveedor de transporte (puntaje 1 a 5) | Cargue y transporte |
| CAT-11 | Auditoría de devoluciones de tienda en muelle | Calidad |
| CAT-12 | Plan de seguimiento semanal de auditorías | Gestión de auditoría |
| CAT-13 | Acta de reunión de seguimiento (objetivos, metas, mejoras, compromisos) | Gestión de auditoría |
| CAT-14 | Registro de calibración entre evaluadores | Gestión de auditoría |
| CAT-15 | Seguimiento de acciones correctivas | Gestión de auditoría |
| CAT-16 | Inspección de evidencias fotográficas y de video | Gestión de auditoría |
| CAT-17 | Cruce de reclamo de tienda vs. auditoría de despacho | Calidad |

## Esquema de cada plantilla

Usa **las mismas estructuras** de `movil/js/formatos.js` (las que acepta `limpiarPlantilla`), más tres datos de catálogo:

```
{
  id: 'c-<nombre-corto>',          // id de catálogo (ver «Cómo cargarla»)
  codigo: 'CAT-01',
  titulo, corto, descripcion, instrucciones?,
  categoria: 'Despacho' | 'Cargue y transporte' | 'Cadena de frío' | 'Inventario' | 'Seguridad' | 'Calidad' | 'Gestión de auditoría',
  fuente: [{ titulo, url }],       // de dónde salen los criterios
  version: 1,
  encabezado: [campo],             // siempre fecha + auditor (auto, de: 'nombre') + sap (auto, de: 'sap')
  secciones: [checklist | campos | lineas | area],
  firmas: [{ id: 'firma_…', etiqueta, pie }]   // máximo 4
}
```

- **campo**: `{ id, etiqueta, tipo, requerido?, … }` con `tipo` en `texto, numero (min, max, decimales?), fecha, hora, mes, opciones (opciones: [...]), area, foto` (foto no va en el encabezado). Los automáticos usan `tipo: 'auto'` con `de: 'nombre' | 'sap'`, o `tipo: 'opciones'` con `de: 'nave' | 'turno'`.
- **checklist**: `{ tipo: 'checklist', id, titulo, escala?: 'sino' | 'puntaje', items: [{ n, titulo, detalle, critico }] }`. Los ítems van numerados 1..n. Un «No» (o un puntaje de 1 o 2) en un ítem **crítico** cuenta como hallazgo crítico y deja el resultado «no apto».
- **campos**: `{ tipo: 'campos', titulo, campos: [campo] }`.
- **lineas** (tabla): `{ tipo: 'lineas', id, titulo, columnas: [{ id, etiqueta, tipo, opciones?, critico? }], min, max, filas }`. Columnas `texto, numero, fecha, hora, opciones, sino`; una columna `sino` crítica vuelve crítico cada «No».
- **area**: `{ tipo: 'area', id, etiqueta }`.

Las secciones `kpis`, `pallets`, `reproceso` y `liberacion` son exclusivas de los formatos fijos 1 a 5, por eso el catálogo no las usa.

## Cómo cargarla en la app

La app guarda los personalizados con id `p-xxxx` (`esPersonalizado`). Al importar una plantilla del catálogo, se le asigna un id nuevo `p-…`, se conserva `codigo`, `titulo` y `version`, y se pasa por `limpiarPlantilla` (que ignora `categoria` y `fuente`). Así el administrador la revisa, la ajusta (por ejemplo, metas, tolerancias o rangos de temperatura del CEDI) y la activa. Para cambiar una plantilla ya en uso, se sube `version`.

## Validación

Se revisó con un script de Node fuera del repositorio: JSON válido; ids y códigos únicos; ítems numerados 1..n con título, detalle y `critico`; campos con id, etiqueta y tipo válidos (según los tipos que hay en `formatos.js`); sin nombres de empresas ni cadenas. Además, cada plantilla pasó por `limpiarPlantilla` sin avisos ni cambios de ids, y por el ciclo de la app: `registrarFormatos → datosIniciales → validar → calcular → htmlImpresion → esquemaEscaneo`.

Ojo: `limpiarPlantilla` reserva ids (`auditor`, `sap`, `nave`, `turno`, `fecha`, `kpis`, `pallets`, `lineas`, `reproceso`, `liberado`, `foto_escaneo`, `evidencias`); si se usa uno de ellos en una sección o campo, la app lo renombra (por ejemplo `evidencias_2`).

## Fuentes

Oficiales y normas:
- OMS, TRS 1025, Anexo 7, Buenas prácticas de almacenamiento y distribución: https://www.who.int/publications/m/item/trs-1025-annex-7
- OMS, TRS 961, Anexo 9 (almacenamiento y transporte sensibles a temperatura): https://www.who.int/publications/m/item/trs961-annex9 y Suplemento 12 (transporte con temperatura controlada): https://www.who.int/publications/m/item/Annex-9-k-trs-961
- Resolución 2674 de 2013, art. 29 (transporte de alimentos): https://www.ins.gov.co/Normatividad/Resoluciones/RESOLUCION%202674%20DE%202013.pdf
- Resolución 2505 de 2004 (vehículos para alimentos refrigerados y congelados), INVIMA: https://www.invima.gov.co/biblioteca/resolucion-002505-2004-condiciones-transporte-alimentos
- Secretaría Distrital de Salud de Bogotá, autoevaluación de vehículos transportadores de alimentos: https://autorregulacion.saludcapital.gov.co/storage/24.Autoevaluaci%C3%B3n%20veh%C3%ADculos%20transportadores%20de%20alimentos.pdf
- Ministerio de Salud, guía de inocuidad de alimentos en el transporte: https://www.minsalud.gov.co/sites/rid/Lists/BibliotecaDigital/RIDE/VS/PP/SNA/Guia-inocuidad-alimentos-transporte.pdf
- FDA, regla de transporte sanitario de alimentos (FSMA): https://www.fda.gov/food/food-safety-modernization-act-fsma/fsma-final-rule-sanitary-transportation-human-and-animal-food
- Resolución 0312 de 2019 (estándares mínimos del SG-SST): https://normograma.mintic.gov.co/mintic/compilacion/docs/resolucion_mtra_0312_2019.htm
- Decreto 1072 de 2015: https://bogota.gov.co/sites/default/files/inline-files/decreto_1072_de_2015_sector_trabajo.pdf
- GTC 45 de 2012 (copia en repositorio universitario): https://repository.uniminuto.edu/jspui/bitstream/10656/8306/3/Anexo1_Gu%c3%adaT%c3%a9cnicaColombianaGTC452012.pdf
- OSHA, muelles de carga: https://www.osha.gov/etools/powered-industrial-trucks/workplace/loading-docks y 29 CFR 1910.178: https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.178
- ISO 28000:2022: https://www.iso.org/standard/79612.html
- WBO BASC, norma y estándares v6-2022: https://www.wbasco.org/system/files/documentos/BASC%20INTERNATIONAL%20NORM%20AND%20STANDARDS%20IMPLEMENTATION%20GUIDE%20V.6-2022.pdf
- CBP, CTPAT, inspección de 17 puntos: https://www.cbp.gov/sites/default/files/assets/documents/2022-Apr/CTPAT%20Job%20Aid%20-%2017-Point%20Inspection%20Checklist%20Sample%20-%20October%202021%20%28508%29%20%28002%29.pdf
- ISO 19011:2018: https://www.iso.org/standard/70017.html (texto en español publicado por una entidad pública: https://www.unidadvictimas.gov.co/wp-content/uploads/2020/07/norma-iso-19011-2018.pdf)
- ISO 9001:2015: https://www.iso.org/standard/62085.html
- Ley 1581 de 2012 (datos personales): https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=49981

Universitarias:
- Rossetti, Collins y Kurgund, *Inventory Cycle Counting – A Review*, Universidad de Arkansas: https://bpb-us-e1.wpmucdn.com/wordpressua.uark.edu/dist/7/795/files/2016/08/ierc_2001_a_kurgand.pdf
- Santoyo y otros, *Implementación del sistema de gestión de la calidad 5S*, Universidad de Guadalajara (Diversitas, 2013): https://dialnet.unirioja.es/descarga/articulo/5883678.pdf

Los rangos de temperatura, tolerancias de conteo, tiempos máximos en muelle y metas se dejan como **campos para que el CEDI los defina**: dependen de la ficha técnica del producto y de los acuerdos internos.
