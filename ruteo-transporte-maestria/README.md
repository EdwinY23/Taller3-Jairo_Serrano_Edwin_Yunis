# Optimización de rutas y modelos de transporte

**Maestría en Ingeniería Industrial · Universidad del Norte · 2026**

Presentación académica de **dos trabajos ya desarrollados y verificados** en el grupo. El dashboard conecta el procedimiento, la formulación y los resultados usando exclusivamente los archivos originales incluidos en `material/`.

## Abrir el dashboard

**GitHub Pages:** https://edwiny23.github.io/Taller3-Jairo_Serrano_Edwin_Yunis/ruteo-transporte-maestria/

**Repositorio:** https://github.com/EdwinY23/Taller3-Jairo_Serrano_Edwin_Yunis/tree/main/ruteo-transporte-maestria

## Contenido

### 1. Ruteo de vehículos · ACO como heurística principal

- Datos: **24 nodos**, depósito 0, demanda total **835**, matriz Manhattan, cuatro clusters de barrido angular.
- Cluster 1: solución de costo **160**, comprobada sobre 5.040 permutaciones.
- **ACO, heurística principal (TSP sin capacidad):** óptimo exacto **500**, alcanzado por la colonia de hormigas (24 hormigas, a = 1, b = 2, ρ = 0,1) en la iteración 94. GRASP + 2-OPT (α = 0,3) sirve como referencia de comparación: 500 en la iteración 5.
- **CVRP con capacidad 250:** costo óptimo **682** en cuatro vehículos, frente a **706** del barrido. Cargas óptimas de distancia: 240, 229, 250 y 116, con una diferencia máxima-mínima de 134.
- **Nueva propuesta de equilibrio de cargas:** cuatro rutas verificadas de cargas 210, 212, 192 y 221 (diferencia de 29), con distancia total **702**, un incremento del **2,93 %** frente a 682. Es una alternativa factible verificada, **no se presenta como un óptimo global de balance**. Para cada grupo fijo de clientes se verificó por enumeración exacta el mínimo del orden de visita.
- Visualizaciones: matriz 24 × 24, consulta de distancias, rutas, cargas y análisis de convergencia, feromonas y sensibilidad del notebook original.

### 2. Modelos de transporte

- Ejercicio de gravilla: oferta 235, demanda 215 y destino ficticio D = 20.
- **Primal y dual:** Z = W = **2.424**; formulación desarrollada y valores de las siete variables duales.
- Holgura complementaria, óptimos alternativos y sensibilidad de oferta y demanda.
- Ejercicio de producción de cuatro semanas: solución **$3.610.000**, de los que $3.400.000 corresponden a producción y $210.000 a inventario. Sin uso de horas extras.

## Fuentes y trazabilidad

| Archivo | Contenido |
|---|---|
| [`material/CONTEXTO.md`](material/CONTEXTO.md) | Definiciones, decisiones del grupo, resultados originales y aclaraciones |
| [`material/Matriz_Distancias_Ruta.xlsx`](material/Matriz_Distancias_Ruta.xlsx) | Coordenadas, distancias, demandas y clusters. La hoja `Demandas ` termina en un espacio. |
| [`material/GRASP_ACO_24_nodos.ipynb`](material/GRASP_ACO_24_nodos.ipynb) | GRASP, 2-OPT, ACO y gráficos ya ejecutados |
| [`material/modelo_exacto_TSP.py`](material/modelo_exacto_TSP.py) | Modelo entero exacto de TSP |
| [`material/modelo_exacto_CVRP.py`](material/modelo_exacto_CVRP.py) | Modelo entero exacto de CVRP; pasar capacidad como argumento |
| [`material/Transporte_entregable.tex`](material/Transporte_entregable.tex) | Fuente completa del entregable de PL, primal, dual y sensibilidad |
| [`material/Transporte_entregable.pdf`](material/Transporte_entregable.pdf) | Entregable final del grupo de programación lineal |
| [`data/resultados.json`](data/resultados.json) | Datos normalizados, óptimos originales y nueva propuesta independiente de equilibrio |
| [`material/comprobar_equilibrio_cvrp.py`](material/comprobar_equilibrio_cvrp.py) | Verificación aritmética y enumeración exacta de visitas para cada ruta de la nueva propuesta |
| [`data/comprobaciones.json`](data/comprobaciones.json) | Verificaciones aritméticas de rutas, cargas, balances y objetivos |

Las figuras de convergencia, feromonas y rutas en `assets/` se extrajeron de las salidas **ya ejecutadas** de `GRASP_ACO_24_nodos.ipynb`. No se volvieron a correr GRASP ni ACO para construir la web.

## Verificación y reproducibilidad

- Comprobamos que las 576 distancias se ajustan a la métrica **Manhattan**, y que la matriz es simétrica.
- Comprobamos la suma de los arcos del TSP (500), las cargas y costos del CVRP (682) y el costo del cluster 1 (160).
- Comprobamos los balances del plan de gravilla, que el costo primal y el valor dual son 2.424 y que las holguras duales cumplen la no negatividad y complementariedad.
- Comprobamos los balances de fuentes y destinos del ejercicio semanal y el desglose de costos $3.610.000.
- **No modificamos los resultados óptimos originales.** El 682 sigue siendo el mínimo certificado de distancia. El escenario 702 es una redistribución nueva de compromiso entre distancia y equilibrio, comprobada sobre los datos Manhattan y por enumeración exacta de cada subconjunto de clientes; no hay certificado de optimalidad global multiobjetivo.

### Ejecutar los modelos exactos originales

Los scripts trabajan sobre el Excel situado en su misma carpeta. Desde `material/`, una vez instaladas las dependencias originales:

```bash
python modelo_exacto_TSP.py
python modelo_exacto_CVRP.py 250
```

La representación gráfica de las rutas une coordenadas para indicar el **orden de visita**. Es un esquema de visualización, no una distancia euclidiana. El costo procede siempre de la matriz Manhattan.

## Acerca de la presentación

El sitio es HTML, CSS y JavaScript estático, sin servidor ni bibliotecas de gráficos externas. KaTeX se emplea para escribir correctamente las fórmulas y requiere acceso a su CDN. En caso de no tener acceso, las ecuaciones permanecen visibles en notación LaTeX. GitHub Pages sirve los archivos de forma estática.

**Nota de autoría:** la web presenta los trabajos grupales y conserva los créditos tal como figuran en sus archivos originales; no asigna a participantes individuales los resultados de cada algoritmo.

## Propuesta: balance de carga y recursos

Queremos que los cuatro vehículos trabajen con cargas próximas al promedio (835/4 = 208,75), en lugar de que el cuarto salga con 116. La medida simple es el rango carga máxima menos carga mínima, que disminuye de **134 a 29** en la alternativa factible. El nuevo escenario satisface las 23 visitas, cuatro rutas, capacidad de 250 y costo Manhattan de **702**.

Para una optimización futura proponemos minimizar la distancia más una penalización por desviación absoluta de carga (peso λ); la extensión a ACO capacitada con balance queda planteada, **no se afirma ejecutada**. El menor desequilibrio de carga podría repartir mejor esfuerzos, pero el desgaste del vehículo exige analizar además kilómetros, duración y condiciones operativas.
