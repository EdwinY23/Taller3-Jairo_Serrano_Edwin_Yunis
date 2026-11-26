# Contexto de trabajo – Maestría en Ingeniería Industrial (Uninorte)

Este documento resume dos trabajos ya desarrollados, con sus datos, decisiones, resultados verificados y errores que ya se corrigieron. Úsalo como punto de partida: no hay que rehacer los cálculos, todos fueron comprobados con solver.

---

## TEMA 1. Ruteo de vehículos: GRASP + 2-OPT y Colonia de Hormigas (ACO)

### Datos (archivo `Matriz_Distancias_Ruta.xlsx`)
- **Hoja "Datos Distancias":** 24 nodos (0 = depósito, 1 a 23 = clientes), coordenadas X, Y y matriz de distancias 24 × 24. La matriz es **simétrica** y corresponde a distancia **Manhattan** (|Δx| + |Δy|), no euclidiana.
- **Hoja "Demandas ":** (ojo, el nombre tiene un espacio al final) demanda de cada cliente y agrupación en 4 clusters por **barrido angular**. Demanda total = 835.
- **Hoja "Cluster 1":** submatriz 8 × 8 del cluster 1 y el inicio de una tabla de LRC con columnas Mínimo valor, Límite superior, LI, LS (criterio de LRC por valor: costo ≤ mín + α·(máx − mín)).

Clusters del barrido (capacidad del vehículo asumida = 250, porque así quedan los grupos):

| Cluster | Clientes | Demanda | Costo óptimo de su ruta |
|---|---|---|---|
| 1 | 20, 8, 17, 1, 18, 9, 2 | 247 | 160 |
| 2 | 16, 19, 13, 22, 7, 11 | 225 | 258 |
| 3 | 15, 14, 21, 4, 23, 6, 12 | 244 | 194 |
| 4 | 10, 5, 3 | 119 | 94 |
| Total | | 835 | 706 |

### Cluster 1 (notebook original del grupo)
- El notebook original de GRASP usaba índices 0–7 en vez de los códigos reales. Equivalencia: 0→0, 1→1, 2→2, 3→8, 4→9, 5→17, 6→18, 7→20.
- GRASP (α = 0,5, 200 iteraciones) dio **160**: 0 → 17 → 2 → 18 → 8 → 1 → 9 → 20 → 0.
- **160 es el óptimo exacto** del cluster 1 (verificado evaluando las 7! = 5.040 rutas). Hay 8 recorridos con costo 160 (4 rutas × 2 sentidos). **No existe una ruta menor a 160 para ese cluster.**
- Diferencia de método: el notebook arma la LRC por cardinalidad (los ⌈α·n⌉ más baratos); la hoja de Excel por valor (LI/LS). Con el mismo α pueden dar listas distintas.

### Los 24 nodos (archivo `GRASP_ACO_24_nodos.ipynb`, ya ejecutado)
**Ruta única (TSP, sin capacidad) – óptimo exacto = 500**, verificado con programación entera (`modelo_exacto_TSP.py`):
0 → 17 → 20 → 9 → 1 → 8 → 18 → 2 → 16 → 19 → 13 → 22 → 7 → 11 → 15 → 14 → 4 → 6 → 21 → 23 → 12 → 10 → 5 → 3 → 0
(otra forma óptima: 0 → 3 → 5 → 10 → 12 → 23 → 21 → 6 → 4 → 14 → 15 → 11 → 7 → 22 → 13 → 19 → 16 → 2 → 8 → 18 → 1 → 9 → 20 → 17 → 0, es la misma ruta en sentido contrario con un cambio menor; ambas cuestan 500)

| Método | Costo | Brecha vs óptimo | Iteración del mejor |
|---|---|---|---|
| Vecino más cercano | 646 | 29,2 % | – |
| GRASP + 2-OPT (α = 0,3) | 500 | 0 % | 5 |
| ACO (m = 24, a = 1, b = 2, ρ = 0,1, Q = 1) | 500 | 0 % | 94 |

Sensibilidad (5 semillas): GRASP da 500 siempre con α = 0,1 / 0,3 / 0,5. ACO con b = 2 promedia 501,2 (0,24 %); con b = 5 se queda en 504–506 (se comporta como vecino más cercano); subir ρ a 0,3 no cambia el promedio.

**Varios vehículos con capacidad 250 (CVRP) – óptimo exacto = 682** (`modelo_exacto_CVRP.py`, HiGHS), contra 706 del barrido (−3,4 %):

| Vehículo | Ruta | Carga | Costo |
|---|---|---|---|
| 1 | 0 → 2 → 1 → 8 → 18 → 19 → 13 → 16 → 0 | 240 | 236 |
| 2 | 0 → 3 → 5 → 10 → 6 → 4 → 12 → 0 | 229 | 158 |
| 3 | 0 → 22 → 7 → 11 → 15 → 14 → 21 → 23 → 0 | 250 | 214 |
| 4 | 0 → 17 → 9 → 20 → 0 | 116 | 74 |

### Modelo de feromonas usado en ACO
- Visibilidad: η_ij = 1/d_ij (fija).
- Feromona inicial: τ0 = 1/(n · L_vecino más cercano). Cluster 1: 1/(8·172) = 0,000727. 24 nodos: 1/(24·646) = 0,0000645.
- Regla de transición: p_ij = τ_ij^a · η_ij^b / Σ_k (τ_ik^a · η_ik^b), sobre nodos no visitados.
- Actualización: evaporación τ ← (1 − ρ)τ en todos los arcos; luego cada hormiga deposita Q/L_k en los arcos de su ruta, en ambos sentidos.
- Probabilidades de salida desde el depósito en el cluster 1 (a = 1, b = 2, iteración 1): 17 → 43,2 %, 20 → 21,4 %, 9 → 13,5 %, 2 → 9,3 %, 1 → 6,8 %, 8 → 3,1 %, 18 → 2,8 %.

### Conclusiones del análisis
- GRASP + 2-OPT es más rápido y estable porque el 2-OPT corrige cada ruta construida.
- ACO llega al óptimo pero tarda más (no tiene búsqueda local) y varía con la semilla. Su aporte es la matriz de feromonas: los arcos con más feromona (13-19, 8-18, 7-11, 5-10, 21-23, 14-15) son arcos de la ruta óptima.
- El costo promedio de las hormigas baja de ~890 a ~580: la feromona sí guía a la colonia.
- Mejora sugerida: aplicar 2-OPT a la mejor hormiga de cada iteración (ACO híbrido).
- En los mapas del notebook las rutas se dibujan con líneas rectas solo para visualizar; el costo sale de la matriz.

---

## TEMA 2. Programación lineal: modelos de transporte (curso de la prof. Luceny Guzmán Acuña)

Entregable final: `Transporte_entregable.pdf` (y su fuente LaTeX `Transporte_entregable.tex`), a dos columnas, 3 páginas.

### Ejercicio 1 (modelo desbalanceado, gravilla)
- Plantas X, Y, Z con oferta 76, 82, 77 (= 235); proyectos A, B, C con demanda 72, 102, 41 (= 215). Costos X: 4, 8, 8; Y: 16, 24, 16; Z: 8, 16, 24.
- Se balancea con destino ficticio D (demanda 20, costo 0). Todas las restricciones del primal balanceado son **=**.
- **Solución del Excel del grupo:** X→B 76, Y→A 21, Y→C 41, Y→D 20, Z→A 51, Z→B 26. **Z = 2.424.** Hay óptimo alternativo (Y→B tiene holgura 0 y no se usa).
- **Dual:** Max W = 76w1 + 82w2 + 77w3 + 72w4 + 102w5 + 41w6 + 20w7, 12 restricciones **≤** (una por ruta: w_planta + w_destino ≤ costo), todas las w **libres** (porque el primal es todo =).
- **Valores duales usados (versión del grupo):** w1 = −16, w2 = 0, w3 = −8, w4 = 16, w5 = 24, w6 = 16, w7 = 0. W = 2.424 = Z.
- Interpretación: con w7 = 0 como referencia, cada w es el cambio en Z por un camión más de oferta o demanda. Ampliar X ahorra 16, Z ahorra 8, Y no ahorra (le sobran 20). Un camión más en A o C cuesta 16, en B 24.
- Sensibilidad verificada: ahorros de X y Z válidos hasta +21 camiones (luego X ahorra 8 y Z 0); Y puede bajar hasta 20 sin costo; aumentos de demanda válidos hasta +20. Con X = 77, Solver da 2.408.

### Ejercicio 3 (rutas prohibidas, producción de 4 semanas)
- Demandas 300, 700, 900, 800; capacidad regular 700/semana; extras +200 en semanas 2 y 3 (+$500); costo $1.000 (sem. 1–2) y $1.500 (sem. 3–4); inventario $300/semana; rutas prohibidas con M = 30.000.000; ficticio 500.
- Solución: semana 1 produce 600 (300 para S1, 200 para S3, 100 para S4); semanas 2, 3, 4 producen 700; no se usan horas extras. **Costo = $3.610.000** (producción 3.400.000 + inventario 210.000). Hay óptimo alternativo con el mismo costo.

### Dudas que ya se aclararon (para no repetirlas)
- El dual lleva ≤ aunque el primal esté balanceado: las restricciones duales vienen de x_ij ≥ 0; el balanceo (=) solo hace que las w sean libres.
- El modelo original sin ficticio no puede llevar = en la oferta (sería infactible: 235 ≠ 215); por eso en el entregable solo aparece el modelo balanceado.
- Se maximiza W porque cada solución dual es una cota inferior del costo; la mayor cota coincide con el costo mínimo (dualidad fuerte). Económicamente: lo máximo que cobraría un operador logístico sin superar el costo propio de la empresa.

---

## Preferencias de trabajo del grupo
- Escribir en español, con tono de estudiante (primera persona del plural: "revisamos", "comprobamos en Solver"), sin frases que suenen a IA.
- En los entregables de PL: definir cada variable, escribir FO y restricciones con todos los coeficientes, sin notación de sumatoria.
- Verificar cualquier número con solver antes de afirmarlo.
