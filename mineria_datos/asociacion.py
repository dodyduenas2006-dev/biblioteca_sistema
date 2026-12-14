"""Apriori limitado a pares de libros (A → B), sin enumerar conjuntos mayores."""
from collections import Counter
from itertools import combinations
import math
import pandas as pd
from datos import compras

COLUMNAS = ['antecedente_id','consecuente_id','antecedente','consecuente','soporte','confianza','lift','pedidos_juntos']
REC = ['FK_CODIGO_USU','FK_CODIGO_LIB','PUNTAJE_PREDICCION','ALGORITMO_USADO']


def entrenar(d, soporte=.01, confianza=.30, minimo_pedidos=2, top=5):
    if not 0 < soporte <= 1 or not 0 < confianza <= 1 or minimo_pedidos < 1:
        raise ValueError('Umbrales de asociación inválidos.')
    c = compras(d)
    cestas = [set(map(int, x)) for _, x in c.groupby('pedido').libro]
    cestas = [x for x in cestas if len(x) >= 2]
    n = len(cestas)
    resumen = {'pedidos_no_cancelados': int(d['pedidos'].estado.ne('Cancelado').sum()), 'cestas_validas_con_detalle': int(c.pedido.nunique()), 'cestas_multilibro': n, 'soporte_minimo': soporte, 'confianza_minima': confianza, 'minimo_pedidos_juntos': minimo_pedidos, 'lift_minimo_exclusivo': 1.0, 'alcance': 'Pares; soporte respecto a pedidos con al menos dos libros distintos. Incluye pedidos pendientes no cancelados, según la guía.'}
    filas = []
    titulos = d['libros'].set_index('libro').titulo.to_dict()
    if n:
        umbral = max(minimo_pedidos, math.ceil(soporte*n))
        individuales = Counter(i for cesta in cestas for i in cesta)
        frecuentes = {i for i,k in individuales.items() if k >= umbral}
        pares = Counter(p for cesta in cestas for p in combinations(sorted(cesta & frecuentes),2))
        for (a,b), k in pares.items():
            if k < umbral:
                continue
            for x,y in [(a,b),(b,a)]:
                conf = k/individuales[x]
                lift = conf/(individuales[y]/n)
                if conf >= confianza and lift > 1:
                    filas.append([x,y,titulos[x],titulos[y],k/n,conf,lift,k])
    reglas = pd.DataFrame(filas, columns=COLUMNAS).sort_values(['confianza','lift','soporte','antecedente_id','consecuente_id'], ascending=[False,False,False,True,True])
    historial = c.groupby('usuario').libro.agg(set).to_dict()
    adquiridos = compras(d, ['Pagado','Enviado','Entregado']).groupby('usuario').libro.agg(set).to_dict()
    disponibles = set(d['libros'].loc[(d['libros'].activo==1)&(d['libros'].stock>0),'libro'])
    rec = []
    for u, vistos in historial.items():
        ya_compro = adquiridos.get(u,set())
        candidatos = reglas[reglas.antecedente_id.isin(vistos) & reglas.consecuente_id.isin(disponibles-ya_compro-vistos)]
        candidatos = candidatos.drop_duplicates('consecuente_id').head(top)
        rec.extend([int(u),int(r.consecuente_id),round(r.confianza,4),'Apriori'] for r in candidatos.itertuples())
    resumen.update({'reglas_utiles':len(reglas),'lift_maximo':float(reglas.lift.max()) if len(reglas) else None,'estado':'ok' if len(reglas) else 'sin_reglas_suficientes'})
    return reglas, pd.DataFrame(rec,columns=REC), resumen
