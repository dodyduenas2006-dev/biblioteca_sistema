"""Random Forest con ventanas temporales y características previas al objetivo."""
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_validate
from sklearn.metrics import classification_report, confusion_matrix, roc_auc_score, roc_curve
from datos import compras
from asociacion import REC

PAR = ['usuario','libro']
ESTADOS = ['Pagado','Enviado','Entregado']
TIPOS = ['vista_detalle','vista_previa','clic_recomendacion','agregar_carrito']
VARIABLES = TIPOS + ['duracion_total','en_deseados','compras_usuario','interacciones_usuario','duracion_media_usuario','busquedas_usuario','compras_mismo_genero','compras_mismo_autor','busquedas_mismo_genero','ventas_previas_libro','rating_previo_libro','total_calificaciones','anio_publicacion']


def antes(df, corte):
    return df[df.fecha < corte]


def claves(df):
    return df[PAR].drop_duplicates()


def agregar(base, serie, nombre):
    return base.merge(serie.rename(nombre).reset_index(), on=list(serie.index.names), how='left', validate='many_to_one')


def afinidad(base, historial, mapa, atributo, nombre):
    # Una compra que coincide en varios géneros/autores cuenta solo una vez.
    columnas = ['usuario','libro','compra_id']
    h = historial[['usuario','libro']].copy().reset_index(drop=True)
    h['compra_id'] = h.index
    h = h.merge(mapa,on='libro')[['usuario',atributo,'compra_id']]
    m = base[PAR].merge(mapa,on='libro').merge(h,on=['usuario',atributo])
    serie = m.drop_duplicates(columnas).groupby(PAR).size()
    return agregar(base,serie,nombre)


def caracteristicas(d, pares, corte):
    x = claves(pares).copy()
    i = antes(d['interacciones'],corte)
    w = antes(d['deseados'],corte)
    b = antes(d['busquedas'],corte)
    r = antes(d['calificaciones'],corte)
    c = antes(compras(d,ESTADOS),corte)
    for tipo in TIPOS:
        x = agregar(x,i[i.tipo==tipo].groupby(PAR).size(),tipo)
    x = agregar(x,i.groupby(PAR).duracion.sum(),'duracion_total')
    x = agregar(x,w.groupby(PAR).size().clip(upper=1),'en_deseados')
    x = agregar(x,c.groupby('usuario').pedido.nunique(),'compras_usuario')
    x = agregar(x,i.groupby('usuario').size(),'interacciones_usuario')
    x = agregar(x,i.groupby('usuario').duracion.mean(),'duracion_media_usuario')
    x = agregar(x,b.groupby('usuario').size(),'busquedas_usuario')
    x = afinidad(x,c,d['generos'],'genero','compras_mismo_genero')
    x = afinidad(x,c,d['autores'],'autor','compras_mismo_autor')
    # Coincidencia exacta normalizada del nombre de género, sin texto libre.
    gm = d['generos'].copy(); gm['genero'] = gm.genero.astype('string').str.strip().str.casefold()
    bb = b.dropna(subset=['genero']).copy(); bb['genero'] = bb.genero.astype('string').str.strip().str.casefold()
    bb = bb.reset_index(drop=True); bb['busqueda_id'] = bb.index
    matches = x[PAR].merge(gm,on='libro').merge(bb[['usuario','genero','busqueda_id']],on=['usuario','genero'])
    x = agregar(x,matches.drop_duplicates(PAR+['busqueda_id']).groupby(PAR).size(),'busquedas_mismo_genero')
    x = agregar(x,c.groupby('libro').cantidad.sum(),'ventas_previas_libro')
    x = agregar(x,r.groupby('libro').puntuacion.mean(),'rating_previo_libro')
    x = agregar(x,r.groupby('libro').size(),'total_calificaciones')
    x = x.merge(d['libros'][['libro','anio']].rename(columns={'anio':'anio_publicacion'}),on='libro',how='left',validate='many_to_one')
    for v in VARIABLES:
        x[v] = pd.to_numeric(x[v],errors='coerce')
        if v not in ['anio_publicacion','rating_previo_libro']:
            x[v] = x[v].fillna(0)
    return x


def quitar_pares(pares, excluir):
    return pares.merge(claves(excluir).assign(_excluir=1),on=PAR,how='left').query('_excluir != 1').drop(columns='_excluir')


def construir_dataset(d,corte,fin):
    c = compras(d,ESTADOS)
    r = d['calificaciones']
    # Población definida antes del corte; evita seleccionar candidatos con datos futuros.
    expuestos = claves(pd.concat([antes(d['interacciones'],corte)[PAR],antes(d['deseados'],corte)[PAR]],ignore_index=True))
    anteriores = pd.concat([antes(c,corte)[PAR],antes(r[r.puntuacion>=4],corte)[PAR]],ignore_index=True)
    candidatos = quitar_pares(expuestos,anteriores)
    futuros = pd.concat([c[(c.fecha>=corte)&(c.fecha<fin)][PAR],r[(r.fecha>=corte)&(r.fecha<fin)&(r.puntuacion>=4)][PAR]],ignore_index=True)
    x = caracteristicas(d,candidatos,corte)
    x = x.merge(claves(futuros).assign(objetivo=1),on=PAR,how='left')
    x['objetivo'] = x.objetivo.fillna(0).astype(int)
    return x


def entrenar(d, dias=30, top=5, corte=None):
    fechas = [df.fecha.max() for df in d.values() if 'fecha' in df and len(df)]
    fechas = [f for f in fechas if pd.notna(f)]
    vacio = pd.DataFrame(columns=REC)
    resumen = {'estado':'datos_insuficientes','horizonte_dias':dias,'variables':VARIABLES,'objetivo':'Compra pagada/enviada/entregada o valoración >=4 dentro de los siguientes días, entre pares expuestos previamente; 0 = sin conversión observada, no desinterés confirmado.','limitacion':'Precio y stock históricos no disponibles: se omiten del entrenamiento; el stock actual solo filtra recomendaciones. Los estados históricos de pedidos y cambios de calificación no están versionados. La partición estratificada separa pares, no usuarios ni periodos; no prueba generalización temporal futura.'}
    if not fechas:
        return vacio,resumen,None,None,None
    fin = max(fechas)+pd.Timedelta(seconds=1)
    corte = pd.Timestamp(corte) if corte else fin-pd.Timedelta(days=dias)
    fin_etiquetas = corte+pd.Timedelta(days=dias)
    if fin_etiquetas>fin:
        raise ValueError('El horizonte de etiquetas excede los datos observados.')
    dataset = construir_dataset(d,corte,fin_etiquetas)
    y = dataset.objetivo
    distrib = y.value_counts().reindex([0,1],fill_value=0)
    resumen.update({'corte_entrenamiento':str(corte),'fin_etiquetas':str(fin_etiquetas),'pares':len(dataset),'usuarios_dataset':int(dataset.usuario.nunique()),'clases':{str(k):int(v) for k,v in distrib.items()}})
    # Umbral conservador para que prueba y validación cruzada tengan las dos clases.
    if distrib.min()<10 or dataset.usuario.nunique()<3:
        resumen['motivo']='Se requieren al menos 10 pares por clase y tres lectores para esta prueba exploratoria.'
        return vacio,resumen,None,None,None
    X = dataset[VARIABLES]
    Xtr,Xte,ytr,yte=train_test_split(X,y,test_size=.25,random_state=42,stratify=y)
    modelo=Pipeline([('imputacion',SimpleImputer(strategy='median',keep_empty_features=True)),('modelo',RandomForestClassifier(n_estimators=200,random_state=42,class_weight='balanced',n_jobs=1))])
    k=min(5,int(ytr.value_counts().min()))
    cv=cross_validate(modelo,Xtr,ytr,cv=StratifiedKFold(n_splits=k,shuffle=True,random_state=42),scoring=['precision','recall','f1','roc_auc'],error_score='raise')
    modelo.fit(Xtr,ytr)
    pred=modelo.predict(Xte); prob=modelo.predict_proba(Xte)[:,1]
    reporte=classification_report(yte,pred,labels=[0,1],output_dict=True,zero_division=0)
    matriz=confusion_matrix(yte,pred,labels=[0,1])
    auc=roc_auc_score(yte,prob)
    importancia=pd.DataFrame({'variable':VARIABLES,'importancia':modelo.named_steps['modelo'].feature_importances_}).sort_values('importancia',ascending=False)
    resumen.update({'estado':'ok','train':len(ytr),'test':len(yte),'cv_folds':k,'cv_media':{v:float(np.mean(cv['test_'+v])) for v in ['precision','recall','f1','roc_auc']},'cv_desviacion':{v:float(np.std(cv['test_'+v])) for v in ['precision','recall','f1','roc_auc']},'matriz_confusion':matriz.tolist(),'reporte_clasificacion':reporte,'roc_auc':float(auc),'baseline_clase_mayoritaria':float(yte.value_counts(normalize=True).max())})
    # Inferencia con todos los datos observados, sin reentrenar en el test.
    c=compras(d,ESTADOS)
    con_historia=set(pd.concat([d['interacciones'].usuario,d['deseados'].usuario,d['calificaciones'].usuario,c.usuario]).unique())
    usuarios=d['usuarios'][d['usuarios'].usuario.isin(con_historia)]
    activos=d['libros'].loc[(d['libros'].activo==1)&(d['libros'].stock>0),['libro']]
    recs=[]
    for inicio in range(0,len(usuarios),50):
        candidatos=usuarios.iloc[inicio:inicio+50][['usuario']].merge(activos,how='cross')
        candidatos=quitar_pares(candidatos,c)
        if candidatos.empty: continue
        f=caracteristicas(d,candidatos,fin)
        f['puntaje']=modelo.predict_proba(f[VARIABLES])[:,1]
        f=f.sort_values(['usuario','puntaje','libro'],ascending=[True,False,True]).groupby('usuario').head(top)
        recs.extend([int(z.usuario),int(z.libro),round(float(z.puntaje),4),'RandomForest'] for z in f.itertuples())
    fpr,tpr,_=roc_curve(yte,prob)
    roc=pd.DataFrame({'fpr':fpr,'tpr':tpr})
    return pd.DataFrame(recs,columns=REC),resumen,importancia,roc,modelo
