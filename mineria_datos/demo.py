"""Datos sintéticos reproducibles. Nunca se escriben en MySQL."""
import numpy as np
import pandas as pd


def crear_demo():
    rng=np.random.default_rng(42)
    inicio=pd.Timestamp('2026-01-01')
    fecha=lambda dia: inicio+pd.Timedelta(days=int(dia))
    usuarios=pd.DataFrame({'usuario':range(1,61)})
    libros=pd.DataFrame([{'libro':i,'titulo':f'Libro ficticio {i:02d}','anio':1990+i,'precio':10+i/2,'stock':0 if i==30 else 15,'activo':0 if i==29 else 1} for i in range(1,31)])
    generos=pd.DataFrame([(i,'Genero '+str((i-1)//10+1)) for i in range(1,31)],columns=['libro','genero'])
    autores=pd.DataFrame([(i,(i-1)//5+1) for i in range(1,31)],columns=['libro','autor'])
    p=[]; dp=[]; inter=[]; bus=[]; des=[]; cal=[]
    def pedido(u,ls,dia,estado='Pagado'):
        pid=len(p)+1; p.append([pid,u,fecha(dia),estado]); dp.extend([pid,int(l),1] for l in ls)
    for u in usuarios.usuario:
        g=(u-1)%3; grupo=np.arange(g*10+1,g*10+11)
        previos=rng.choice(grupo[:4],2,replace=False)
        pedido(u,previos,rng.integers(1,8)); pedido(u,previos,rng.integers(8,15))
        otros=rng.choice([i for i in range(1,31) if i not in grupo],3,replace=False)
        candidatos=list(grupo[4:])+list(otros)
        for j,l in enumerate(candidatos):
            afin=j<6; intensidad=int(rng.integers(2,8) if afin else rng.integers(1,4))
            for _ in range(intensidad):
                inter.append([u,int(l),str(rng.choice(['vista_detalle','vista_previa','agregar_carrito','clic_recomendacion'],p=[.45,.25,.20,.10] if afin else [.65,.25,.05,.05])),int(rng.integers(5,110) if afin else rng.integers(1,55)),fecha(rng.integers(10,25))])
            if rng.random() < (.5 if afin else .12): des.append([u,int(l),fecha(24)])
            if rng.random() < (.48 if afin else .12):
                if rng.random()<.8: pedido(u,[l],rng.integers(32,59))
                else: cal.append([u,int(l),int(rng.integers(4,6)),fecha(rng.integers(32,59))])
        for _ in range(5): bus.append([u,'Genero '+str(g+1),int(rng.integers(0,15)),fecha(rng.integers(5,23))])
        pedido(u,[grupo[0],otros[0]],20,'Cancelado')
    bus.append([1,'Genero 1',3,fecha(60)])
    return {'usuarios':usuarios,'libros':libros,'generos':generos,'autores':autores,'pedidos':pd.DataFrame(p,columns=['pedido','usuario','fecha','estado']),'detalles':pd.DataFrame(dp,columns=['pedido','libro','cantidad']),'interacciones':pd.DataFrame(inter,columns=['usuario','libro','tipo','duracion','fecha']),'busquedas':pd.DataFrame(bus,columns=['usuario','genero','resultados','fecha']),'deseados':pd.DataFrame(des,columns=['usuario','libro','fecha']),'calificaciones':pd.DataFrame(cal,columns=['usuario','libro','puntuacion','fecha'])}
