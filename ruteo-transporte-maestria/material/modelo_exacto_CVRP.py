import openpyxl, numpy as np, math, sys
from scipy.optimize import milp, LinearConstraint, Bounds
import networkx as nx
Q=int(sys.argv[1])
wb=openpyxl.load_workbook('Matriz_Distancias_Ruta.xlsx',data_only=True); ws=wb['Datos Distancias']
rows=[r for r in ws.iter_rows(min_row=5,values_only=True) if r[0] is not None]
D=np.array([list(r[3:27]) for r in rows],float); n=len(D)
dem={0:0}
for r in wb[[s for s in wb.sheetnames if 'Demanda' in s][0]].iter_rows(min_row=4,values_only=True):
    if r[1] is not None and r[1]!=0: dem[r[1]]=r[4]
print('total demand',sum(dem.values()), 'n dem',len(dem))
E=[(i,j) for i in range(n) for j in range(i+1,n)]; m=len(E)
c=np.array([D[i,j] for i,j in E]); ub=np.array([2 if i==0 else 1 for i,j in E])
cons=[]
for v in range(1,n):
    row=np.zeros(m)
    for k,(i,j) in enumerate(E):
        if v in (i,j): row[k]=1
    cons.append(LinearConstraint(row,2,2))
K=math.ceil(sum(dem.values())/Q)
row=np.array([1.0 if i==0 else 0 for i,j in E]); cons.append(LinearConstraint(row,2*K,np.inf))
def cut(S):
    row=np.zeros(m)
    for k,(i,j) in enumerate(E):
        if (i in S)!=(j in S): row[k]=1
    return LinearConstraint(row,2*math.ceil(sum(dem[v] for v in S)/Q),np.inf)
it=0
while True:
    it+=1
    res=milp(c,constraints=cons,integrality=np.ones(m),bounds=Bounds(0,ub),options={'time_limit':300})
    x=res.x; G=nx.MultiGraph()
    G.add_nodes_from(range(n))
    for k,(i,j) in enumerate(E):
        for _ in range(int(round(x[k]))): G.add_edge(i,j)
    H=G.copy(); H.remove_node(0)
    viol=False
    for comp in nx.connected_components(H):
        S=set(comp)
        need=2*math.ceil(sum(dem[v] for v in S)/Q)
        cutval=sum(1 for u,v in G.edges() if (u in S)!=(v in S))
        if cutval<need: cons.append(cut(S)); viol=True
    if not viol: break
print('iters',it,'cost',res.fun, res.message)
H=G.copy(); H.remove_node(0)
for comp in nx.connected_components(H):
    S=set(comp); order=[0]
    sub=G.subgraph(S|{0}).copy()
    # walk
    cur=0; prev=None; route=[0]; used=set()
    edges=list(sub.edges(keys=True))
    while True:
        nxt=None
        for u,v,k in sub.edges(cur,keys=True):
            e=tuple(sorted((u,v)))+(k,)
            if e not in used: used.add(e); nxt=v if u==cur else u; break
        route.append(nxt); cur=nxt
        if cur==0: break
    L=sum(D[a,b] for a,b in zip(route,route[1:]))
    print(route, 'carga',sum(dem[v] for v in S),'costo',L)
