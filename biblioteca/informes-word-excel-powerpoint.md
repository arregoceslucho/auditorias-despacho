claves: word, excel, powerpoint, informe profesional, estilos, titulo 1, título 1, tabla de contenido, encabezado, pie de pagina, pie de página, numeracion, numeración, exportar pdf, tabla de excel, tabla dinamica, tabla dinámica, grafico dinamico, gráfico dinámico, segmentacion, segmentación, formato condicional, semaforo, semáforo, contar.si.conjunto, promedio.si.conjunto, patron de diapositivas, patrón de diapositivas, diapositiva, presentacion semanal, presentación semanal, informe por auditor, informe anual, pegar vinculo, pegar vínculo
# Biblioteca: Informes de auditoría en Word, Excel y PowerPoint (semanal, por auditor y anual)

Este documento explica **cómo construir** los informes en cada programa. Qué decir en cada informe (estructura, redacción objetiva, acta) está en «Informes, actas y presentaciones de resultados de auditoría».

## Flujo recomendado
1. **Excel** = los datos y los cálculos (exportación del tablero de la app).
2. **Word** = el informe escrito (semanal, por auditor, anual) con cifras y gráficos traídos de Excel.
3. **PowerPoint** = la reunión: pocas diapositivas, una idea por diapositiva.
4. Todo se entrega en **PDF** y el original queda en OneDrive o SharePoint con nombre ordenado: «AAAA-MM-DD_Informe_auditoria_S48_Frios».

## Word: un informe que se vea profesional
**Estilos, no formato a mano.** Use *Título 1* para capítulos (Resumen, Resultados, Hallazgos, Plan de acción), *Título 2* para subtemas y *Normal* para el texto. Si quiere otra letra o color, modifique el estilo (clic derecho > Modificar) y cambia en todo el documento a la vez.

**Tabla de contenido automática.** Con los títulos en estilo: **Referencias > Tabla de contenido**. Cuando cambie el texto: clic en la tabla > *Actualizar tabla*. En el informe semanal (1 a 3 páginas) no hace falta; en el anual sí.

**Encabezado y pie de página.** Doble clic arriba o abajo de la página:
- Encabezado: nombre del informe, periodo y nave.
- Pie: «Página X de Y» (Insertar > Número de página), clasificación («Uso interno») y versión.
- Portada sin encabezado: active *Primera página diferente*.

**Tablas y figuras.**
- Tablas con encabezado repetido si pasan de página (Propiedades de tabla > Fila > *Repetir como fila de encabezado*).
- **Títulos numerados** (Referencias > Insertar título): «Tabla 1. Conformidad por nave», «Figura 2. Pareto de hallazgos». Debajo, una frase que diga qué muestra.
- Cifras alineadas a la derecha y con la misma cantidad de decimales.

**Plantilla propia.** Guarde un informe bien armado como plantilla (*Archivo > Guardar como > Plantilla de Word .dotx*). Cada semana empiece desde ella.

**Revisión.** *Revisar > Ortografía y gramática* con idioma Español (Colombia). Para que otro revise: *Control de cambios* y comentarios.

**Entrega.** *Archivo > Guardar como > PDF*. Si el informe tiene vínculos a Excel, actualícelos antes de exportar.

## Excel: datos limpios, tablas dinámicas y semáforos
**1. Convertir los datos en tabla.** Clic en los datos > **Insertar > Tabla** (Ctrl+T). Ventajas: los filtros aparecen solos, las fórmulas se copian solas y las tablas dinámicas crecen cuando se agregan filas. Póngale nombre (ej. *Registros*).

**2. Columnas mínimas para auditoría.** Fecha, semana, mes, nave, turno, formato, auditor, SAP, evaluador, resultado (%), nota, hallazgos, críticos, reclamo (sí/no). Una fila por registro; nada de celdas combinadas ni totales dentro de los datos.

**3. Tabla dinámica (Insertar > Tabla dinámica).**
- *Informe semanal*: Filas = Formato; Valores = Recuento de registros y Promedio de resultado; Filtro = Semana.
- *Por auditor*: Filas = Auditor; Columnas = Mes; Valores = Promedio de nota. Agregue Suma de críticos.
- *Anual*: Filas = Mes; Columnas = Nave; Valores = Promedio de conformidad.
- **Segmentación de datos** (Analizar tabla dinámica > Insertar segmentación) para filtrar por nave o turno con un clic.
- **Gráfico dinámico** desde la misma tabla: se actualiza cuando la tabla se actualiza (*Datos > Actualizar todo*).

**4. Fórmulas útiles** (nombres en Excel en español):
- `=CONTAR.SI.CONJUNTO(Registros[Auditor];"Ana";Registros[Semana];48)` → auditorías de Ana en la semana 48.
- `=PROMEDIO.SI.CONJUNTO(Registros[Resultado];Registros[Nave];"Fríos")` → conformidad promedio de Fríos.
- `=SI.ERROR(Ejecutadas/Programadas;0)` → cumplimiento del plan sin errores de división.

**5. Formato condicional = semáforo.** *Inicio > Formato condicional*:
- **Reglas** por valor: verde ≥ meta, amarillo entre meta y alerta, rojo < alerta. Use *Administrar reglas* para que todas las celdas usen las mismas.
- **Conjuntos de iconos** (flechas o círculos) para tendencia semana a semana.
- **Barras de datos** para comparar auditores en una columna.
- **Escalas de color** para mapas de calor (auditor × mes).
- No dependa solo del color (personas daltónicas, impresión en blanco y negro): agregue el número o un ícono.

**6. Gráficos que sí comunican.**
- Tendencia semanal → línea con la meta como línea horizontal.
- Comparar auditores → barras horizontales ordenadas de mayor a menor.
- Causas de hallazgos → Pareto (barras ordenadas + % acumulado).
- Evite tortas con más de 4 partes y gráficos 3D.
- El título del gráfico dice la conclusión: «Fríos bajó a 94 % por trocados en la ruta 12», no «Conformidad».

**7. Proteger y compartir.** Proteja la hoja de cálculos (*Revisar > Proteger hoja*) y deje editable solo la de datos. Comparta por vínculo de solo lectura.

## PowerPoint: presentar resultados en la reunión
**Patrón de diapositivas.** *Vista > Patrón de diapositivas*: ponga una vez la letra, los colores, el pie («Seguimiento de auditorías – CEDI – Semana 48») y la numeración. Todas las diapositivas quedan iguales. Guárdelo como plantilla (.potx).

**Estructura semanal (5 a 7 diapositivas).**
1. Portada: semana, nave, fecha de la reunión.
2. Resumen en 3 cifras (cumplimiento del plan, conformidad, reclamos) con semáforo.
3. Tendencia de las últimas 8 semanas.
4. Pareto de hallazgos y causa principal.
5. Auditores: quién mejora y quién necesita acompañamiento (sin exponer evaluaciones individuales delante de todos; los detalles van en privado).
6. Compromisos anteriores: cumplidos / vencidos.
7. Propuestas y nuevos compromisos (quién, qué, cuándo).

**Informe por auditor (privado, 2 o 3 diapositivas o una página):** nota del mes y tendencia, fortalezas con dato, un aspecto a mejorar con ejemplo, plan acordado.

**Informe anual (10 a 12 diapositivas):** metas del año vs. resultado, tendencia mensual, mejoras implementadas y su efecto, reconocimientos, metas del año siguiente.

**Buenas prácticas.**
- **Título = conclusión** en una frase; el gráfico la demuestra.
- Máximo 6 líneas por diapositiva; el detalle va en las **notas del orador**.
- Para que el gráfico de Excel se actualice: copiar en Excel y en PowerPoint *Pegado especial > Pegar vínculo*. Si el archivo se enviará por correo, mejor pegar como imagen para que no pida actualizar vínculos.
- Exporte a PDF para enviar después de la reunión, junto con el acta.

## Lista rápida antes de entregar
- ¿Las cifras del Word, del Excel y del PowerPoint son las mismas y del mismo corte?
- ¿Cada gráfico tiene título-conclusión, unidad y fuente («Tablero de la app, corte 29/11»)?
- ¿Se entiende en 2 minutos qué pasó y qué se va a hacer?
- ¿Nombres de archivo con fecha y versión?

Fuentes:
- Word, insertar una tabla de contenido (requiere estilos de título): https://support.microsoft.com/office/insert-a-table-of-contents-882e8564-0edb-435e-84b5-1d8552ccf0c0
- Excel, crear una tabla dinámica: https://support.microsoft.com/office/18fb0032-b01a-4c99-9a5f-7ab09edde05a
- Excel, información general de tablas y gráficos dinámicos: https://support.microsoft.com/office/overview-of-pivottables-and-pivotcharts-527c8fa3-02c0-445a-a2db-7794676bce96
- Excel, usar formato condicional para resaltar información: https://support.microsoft.com/office/fed60dfa-1d3f-4e13-9ecb-f1951ff89d7f
- PowerPoint, crear un patrón de diapositivas: https://support.microsoft.com/en-us/office/create-a-slide-master-00bce504-abc6-43e4-b706-513c0188e74a
- PowerPoint, crear y guardar una plantilla: https://support.microsoft.com/en-us/PowerPoint/create-and-save-a-powerpoint-template
