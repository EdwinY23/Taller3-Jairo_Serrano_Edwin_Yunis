# Optimización de rutas de vehículos · GRASP, 2-OPT y colonia de hormigas (ACO)

**Maestría en Ingeniería Industrial · Universidad del Norte · 2026**

Dashboard académico dedicado exclusivamente al **problema de ruteo**. Presentamos la matriz de distancias Manhattan, el algoritmo de colonia de hormigas (ACO) como heurística principal, GRASP + 2-OPT como contraste y el estudio de distribución de cargas en cuatro vehículos.

## Accesos

- **Dashboard:** https://edwiny23.github.io/Taller3-Jairo_Serrano_Edwin_Yunis/ruteo-transporte-maestria/
- **Código y materiales:** https://github.com/EdwinY23/Taller3-Jairo_Serrano_Edwin_Yunis/tree/main/ruteo-transporte-maestria

## Alcance y resultados principales

| Tema | Resultado | Interpretación |
|---|---:|---|
| Nodos del problema | 24 | Depósito 0 y 23 clientes |
| Demanda total | 835 | Unidades distribuidas entre clientes |
| Cluster 1 | 160 | Mínimo comprobado del primer cluster |
| **ACO · TSP** | **500** | Mejor ruta encontrada en la iteración 94, equivalente al óptimo exacto |
| GRASP + 2-OPT · TSP | 500 | Heurística alternativa de comparación |
| CVRP · capacidad 250 | **682** | Mínimo exacto de distancia con cuatro vehículos |
| Barrido angular CVRP | 706 | Agrupamiento de referencia |
| CVRP con cargas más equilibradas | **702** | Alternativa factible, no óptimo global certificado de balance |

La propuesta de equilibrio utiliza cargas **210, 212, 192 y 221** frente a las cargas **240, 229, 250 y 116** del mínimo de distancia. La diferencia máxima–mínima pasa de **134 a 29** unidades, con **20 unidades adicionales de distancia**, equivalentes al **2,93 %**.

### Cómo funciona ACO

Nuestra colonia artificial utiliza **24 hormigas**, **200 iteraciones**, **α = 1**, **β = 2** y **evaporación ρ = 0,1**. Las hormigas construyen rutas completas y escogen sucesivamente nodos aún no visitados mediante una probabilidad proporcional a la feromona acumulada y a la visibilidad inversa de las distancias.

Cada iteración evapora el 10 % de la feromona; después, cada hormiga deposita una cantidad **Q/L** en los arcos de su recorrido. El mapa de calor muestra el aprendizaje acumulado. La colonia llega a **500** en la iteración 94, igual al óptimo confirmado por el modelo exacto de TSP.

Este ACO original trabaja con **una sola ruta, sin restricciones de capacidad**. El análisis de los cuatro camiones corresponde a un problema CVRP separado. La adaptación de ACO para equilibrar capacidades está planteada como trabajo futuro y **no se afirma ejecutada**.

## Archivos utilizados para el ejercicio de ruteo

| Archivo | Contenido |
|---|---|
| [Matriz_Distancias_Ruta.xlsx](material/Matriz_Distancias_Ruta.xlsx) | Coordenadas, distancias Manhattan, demandas y clusters; la hoja `Demandas ` incluye un espacio final |
| [GRASP_ACO_24_nodos.ipynb](material/GRASP_ACO_24_nodos.ipynb) | Notebook original ejecutado, ruta, feromonas, convergencia y sensibilidad |
| [modelo_exacto_TSP.py](material/modelo_exacto_TSP.py) | Modelo entero que confirma el óptimo TSP de 500 |
| [modelo_exacto_CVRP.py](material/modelo_exacto_CVRP.py) | Modelo entero que confirma el óptimo CVRP de 682 con capacidad 250 |
| [comprobar_equilibrio_cvrp.py](material/comprobar_equilibrio_cvrp.py) | Comprobación de visitas, cargas, distancias y recorridos de la alternativa equilibrada |
| [resultados.json](data/resultados.json) | Datos estructurados utilizados por el dashboard |

Los modelos enteros de TSP y CVRP son **modelos exactos de referencia para el propio problema de ruteo**. No corresponden a los ejercicios independientes de programación lineal de transporte.

## Verificación y reproducibilidad

- La matriz de 24 × 24 corresponde a distancias Manhattan y es simétrica.
- Los 23 clientes se visitan una sola vez en cada programación CVRP.
- Se comprobaron las distancias de la ruta TSP (500), la solución CVRP de mínima distancia (682) y la alternativa de balance (702).
- Las cuatro cargas de la alternativa equilibrada respetan el máximo de 250 unidades por vehículo.
- Los modelos exactos y las gráficas de ACO se conservan de los trabajos originales. No se recalcularon las metaheurísticas para elaborar el dashboard.
- La solución de 702 no se presenta como óptimo multiobjetivo certificado.

Para reproducir los modelos exactos, ubicarse en la carpeta `material/` con sus dependencias instaladas y el archivo Excel en esa misma carpeta:

```bash
python modelo_exacto_TSP.py
python modelo_exacto_CVRP.py 250
```

La visualización de rutas es un esquema geométrico del orden de visita; los costos se obtienen exclusivamente de la matriz Manhattan.
