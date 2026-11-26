"""Verificación reproducible de la alternativa de balance de cargas CVRP.

No reoptimiza el CVRP global. Comprueba distancias, demanda, capacidad,
visitas y, por enumeración exacta, el menor orden de visita de cada grupo fijo.
Usa únicamente las bibliotecas estándar de Python.
"""
from itertools import permutations
from json import loads
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent
DATO = loads((BASE / 'data' / 'resultados.json').read_text(encoding='utf-8'))['ruteo']
D = DATO['dist']
DEMANDA = {n['id']: n['demanda'] for n in DATO['nodes']}
Q = DATO['cvrp']['capacity']
ORIGINAL = DATO['cvrp']['routes']
ALTERNATIVA = DATO['cvrp']['alternativaEquilibrada']['routes']


def costo(ruta):
    return sum(D[a][b] for a, b in zip(ruta[:-1], ruta[1:]))


def validar(nombre, rutas):
    vistos = []
    cargas = []
    distancias = []
    for ruta in rutas:
        secuencia = ruta['route']
        assert secuencia[0] == secuencia[-1] == 0
        clientes = secuencia[1:-1]
        vistos.extend(clientes)
        carga = sum(DEMANDA[i] for i in clientes)
        distancia = costo(secuencia)
        assert carga == ruta['load'], (nombre, ruta['id'], 'carga')
        assert carga <= Q, (nombre, ruta['id'], 'capacidad')
        assert distancia == ruta['cost'], (nombre, ruta['id'], 'distancia')
        cargas.append(carga)
        distancias.append(distancia)
    assert sorted(vistos) == list(range(1, 24)), 'Cada uno de los 23 clientes debe aparecer una vez'
    assert sum(cargas) == 835
    print(f'\n{nombre}: distancia {sum(distancias)}, cargas {cargas}, diferencia {max(cargas)-min(cargas)}')
    return sum(distancias), cargas


def costo_optimo_subgrupo(clientes):
    """Solución exacta TSP solo para un grupo fijo, por enumeración finita."""
    return min(costo([0, *orden, 0]) for orden in permutations(clientes))


if __name__ == '__main__':
    costo_base, cargas_base = validar('Óptimo original de distancia', ORIGINAL)
    costo_alternativo, cargas_alt = validar('Alternativa balanceada', ALTERNATIVA)
    assert costo_base == 682 and costo_alternativo == 702
    for ruta in ALTERNATIVA:
        min_grupo = costo_optimo_subgrupo(ruta['route'][1:-1])
        assert min_grupo == ruta['cost'], (ruta['id'], min_grupo, ruta['cost'])
        print(f"Camión {ruta['id']}: {ruta['load']} unidades; "
              f"distancia mínima exacta para su grupo: {min_grupo}; "
              f"ruta {' → '.join(map(str, ruta['route']))}")
    print(f'\nCapacidad = {Q}, promedio = 835 / 4 = {835/4:.2f}')
    print(f'Diferencia entre cargas: {max(cargas_base)-min(cargas_base)} → {max(cargas_alt)-min(cargas_alt)}')
    print(f'Costo adicional: {costo_alternativo-costo_base} ({100*(costo_alternativo/costo_base-1):.2f}%)')
    print('Verificación completada. No implica optimalidad global del balance.')
