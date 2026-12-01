claves: calibracion, calibración, calibrar auditores, auditoria espejo, auditoría espejo, doble auditoria, pallet patron, pallet patrón, errores sembrados, kappa, kappa de cohen, concordancia, acuerdo entre auditores, sesgo, sesgos, rotacion, rotación, coaching, acompañamiento, retroalimentacion, retroalimentación, competencia del auditor, evaluador indulgente, evaluador severo
# Biblioteca: Calibración de auditores y supervisores evaluadores

## Por qué calibrar
Si dos auditores revisan el mismo pallet y uno lo libera y el otro lo devuelve, el problema no es el pallet: es el **criterio**. Lo mismo pasa con los supervisores que llenan el F1 y el F2: uno califica «4» lo que otro califica «3». Sin calibración, el tablero compara personas con reglas distintas.
La ISO 19011:2018 dedica su cláusula 7 a la **competencia y evaluación de los auditores** y pide mantener y mejorar esa competencia (7.6). Calibrar es la forma práctica de hacerlo en el muelle.

## Tres formas de calibrar
| Método | Cómo se hace | Qué mide | Frecuencia sugerida |
|---|---|---|---|
| **Pallet patrón (errores sembrados)** | El supervisor arma o elige un pallet y le pone errores conocidos (1 trocado, 1 faltante en el centro, 1 caja aplastada, etiqueta sin usuario). Cada auditor lo revisa solo, sin hablar con los demás | Tasa de detección contra un patrón conocido | Mensual y con cada auditor nuevo |
| **Auditoría espejo (doble ciego)** | Dos personas auditan el mismo pallet o vehículo por separado, sin ver el resultado del otro | Concordancia entre personas (kappa) | Semanal, 5 a 10 casos |
| **Reauditoría** | El supervisor vuelve a revisar pallets ya liberados (es el F2) | Errores que se escaparon | Según el plan de seguimiento |

## Sesión de calibración con pallet patrón (45 minutos)
1. Preparar 1 o 2 pallets con errores sembrados y la **hoja de respuestas** (qué errores hay y dónde). Usar productos que no salgan ese día.
2. Cada auditor revisa con el formato normal (F2 o F4), solo y con tiempo límite parecido al real.
3. Recoger formatos y comparar con la hoja de respuestas.
4. Reunión de 15 minutos: mostrar cuántos detectó cada uno (sin nombres en público si los resultados son bajos), revisar juntos cada error y **acordar el criterio** («¿esta caja con la esquina hundida es avería o no?»).
5. Si aparece un criterio nuevo, escribirlo en el formato o en el procedimiento (ver «Diseño de plantillas y formatos»).
6. Registrar el resultado en la tabla de calibración.

**Tasa de detección** = errores sembrados detectados ÷ errores sembrados × 100.
**Falsos positivos** = cosas marcadas como error que no lo eran. Un auditor que marca todo también está mal calibrado: genera reprocesos innecesarios y frena la salida de rutas.

## Concordancia: porcentaje de acuerdo y kappa de Cohen
El porcentaje de acuerdo simple engaña: si casi todos los pallets son conformes, dos auditores «coinciden» mucho aunque uno no mire nada. El **kappa de Cohen** descuenta el acuerdo que se daría por azar:

κ = (p₀ − pₑ) ÷ (1 − pₑ)
- p₀ = proporción de casos en que los dos coinciden.
- pₑ = acuerdo esperado por azar = Σ (total de la fila × total de la columna) ÷ N², sumado sobre las categorías.

**Ejemplo (50 pallets en auditoría espejo, «Conforme» / «No conforme»):**

| | Auditor B: Conforme | Auditor B: No conforme | Total A |
|---|---|---|---|
| **Auditor A: Conforme** | 38 | 3 | 41 |
| **Auditor A: No conforme** | 2 | 7 | 9 |
| **Total B** | 40 | 10 | 50 |

- p₀ = (38 + 7) ÷ 50 = 0,90 (90 % de acuerdo simple).
- pₑ = (41 × 40 + 9 × 10) ÷ 50² = (1.640 + 90) ÷ 2.500 = 0,692.
- κ = (0,90 − 0,692) ÷ (1 − 0,692) = 0,208 ÷ 0,308 ≈ **0,68**.

Con 90 % de acuerdo «parece» bueno, pero el kappa de 0,68 muestra que hay que ajustar criterio.

**Cómo leer el kappa**
| Kappa | Lectura (escala de Landis y Koch, 1977, como guía) |
|---|---|
| < 0,20 | Pobre |
| 0,21 – 0,40 | Regular |
| 0,41 – 0,60 | Moderada |
| 0,61 – 0,80 | Buena |
| 0,81 – 1,00 | Muy buena |
En análisis de concordancia por atributos, la guía de la AIAG que cita Minitab sugiere **κ ≥ 0,75** como buen acuerdo y prefiere valores de 0,90 o más. Para el CEDI: meta κ ≥ 0,75 entre auditores y contra el patrón; por debajo, sesión de calibración.
Con menos de 20 a 30 casos el kappa es inestable: acumular casos de varias semanas antes de concluir.

## Calibrar a los supervisores (F1 y F2)
- **Dos supervisores califican el mismo caso**: el mismo auditor, con los mismos datos del mes, cada uno por separado. Diferencia de más de 1 punto en un KPI = conversar el criterio.
- **Comparar distribuciones**: si el supervisor A pone 4 o 5 al 90 % de sus auditores y el B al 40 %, alguno es indulgente o severo. Arrego puede calcular el promedio y la dispersión de notas por evaluador.
- **Usar el puntaje sugerido de la app** como ancla: cambiarlo está permitido, pero con una observación que explique por qué.

## Sesgos más comunes y cómo cortarlos
| Sesgo | Cómo se ve en el muelle | Contramedida |
|---|---|---|
| **Confirmación / anclaje** | Mira primero la cantidad del sistema y «cuenta» lo que espera | Conteo ciego (F4): contar antes de ver el sistema |
| **Halo** | «Juan siempre lo hace bien», y no revisa su pallet a fondo | Muestreo aleatorio y rotación de evaluadores |
| **Indulgencia / severidad** | Un evaluador siempre alto o siempre bajo | Comparar distribuciones y doble calificación |
| **Tendencia central** | Todo es «3» para no complicarse | Escala con descriptores claros; exigir evidencia del puntaje |
| **Recencia** | Califica el mes por el error de ayer | Usar datos de todo el periodo (tablero) |
| **Fatiga** | Al final del turno detecta menos | Rotar tareas; calibración en distintos momentos del turno |
| **Familiaridad** | No reporta a un compañero cercano | Independencia: no evaluar al propio equipo siempre |

## Rotación
- Rotar al auditor entre naves y tipos de ruta cada cierto tiempo para que conozca todas las referencias parecidas.
- Rotar a los supervisores evaluadores (ver «Planes de seguimiento»).
- Evitar que el mismo par auditor–supervisor se repita en todos los chequeos del mes.

## Coaching y retroalimentación
1. **Inmediata en piso** (2 minutos): mostrar el error en el pallet, preguntar cómo lo revisó, mostrar la forma correcta.
2. **Acompañamiento** (30 a 60 minutos): el supervisor audita al lado del auditor; luego el auditor audita y el supervisor observa.
3. **Retroalimentación mensual** con el F1 (ver «Evaluación de desempeño de auditores»).
Siempre: el hecho, el criterio, el efecto y el compromiso. Reconocer en público, corregir en privado.

## Registro de calibración
| Fecha | Método | Participantes | Casos | Detección (%) | Falsos positivos | Kappa | Criterios acordados | Próxima sesión |
|---|---|---|---|---|---|---|---|---|
| 12/11 | Pallet patrón | 8 auditores | 2 pallets, 8 errores | 81 % (rango 63–100 %) | 3 | — | «Esquina hundida sin daño al producto = conforme con observación» | 10/12 |
| 19/11 | Espejo | A y B | 50 pallets | — | — | 0,68 | Revisar huecos en el centro del pallet | 26/11 |

## Señales de que hay que calibrar ya
- Kappa < 0,75 o detección < 80 % en el pallet patrón.
- Un auditor con alta conformidad en F2 pero muchos reclamos en F5 (lo que el supervisor ve no coincide con lo que llega a tienda).
- Cambio de formato, de procedimiento o ingreso de personal nuevo.

Fuentes:
- ISO 19011:2018, cláusula 7 (competencia y evaluación de los auditores): https://www.unidadvictimas.gov.co/wp-content/uploads/2020/07/norma-iso-19011-2018.pdf
- Kappa de Cohen, fórmula, ejemplo y escala de Landis y Koch (Universidad de York): https://www-users.york.ac.uk/~mb55/msc/clinimet/week4/kappa.htm
- Análisis de concordancia por atributos y guía AIAG de kappa (Minitab): https://support.minitab.com/en-us/minitab/help-and-how-to/quality-and-process-improvement/measurement-system-analysis/how-to/attribute-agreement-analysis/attribute-agreement-analysis/interpret-the-results/key-results/
