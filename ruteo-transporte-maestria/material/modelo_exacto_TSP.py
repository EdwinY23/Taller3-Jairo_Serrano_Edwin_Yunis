import openpyxl, numpy as np, itertools, time
from scipy.optimize import milp, LinearConstraint, Bounds
from scipy.sparse import lil_matrix
import networkx as nx
wb=openpyxl.load_workbook('Matriz_Distancias_Ruta.xlsx',data_only=True); ws=wb['Datos Distancias']
rows=[r for r in ws.iter_rows(min_row=5,values_only=True) if r[0] is not None]
D=np.array([list(r[3:27]) for r in rows],float); n=len(D)
print('symmetric',np.allclose(D,D.T))
# symmetric TSP edges
E=[(i,j) for i in range(n) for j in range(i+1,n)]; idx={e:k for k,e in enumerate(E)}
c=np.array([D[i,j] for i,j in E])
A=[];lb=[];ub=[]
deg=lil_matrix((n,len(E)))
for (i,j),k in idx.items(): deg[i,k]=1; deg[j,k]=1
cons=[LinearConstraint(deg.tocsr(),2,2)]
cuts=[]
while True:
    res=milp(c,constraints=cons+cuts,integrality=np.ones(len(E)),bounds=Bounds(0,1))
    x=res.x; G=nx.Graph([E[k] for k in range(len(E)) if x[k]>0.5])
    comps=list(nx.connected_components(G))
    if len(comps)==1: break
    for S in comps:
        row=np.zeros(len(E))
        for (i,j),k in idx.items():
            if i in S and j in S: row[k]=1
        cuts.append(LinearConstraint(row,-np.inf,len(S)-1))
tour=[0];prev=None
while len(tour)<n:
    nb=[v for v in G.neighbors(tour[-1]) if v!=prev and v not in tour][0]; prev=tour[-1]; tour.append(nb)
tour.append(0)
print('TSP opt',res.fun,tour, 'cuts',len(cuts))
