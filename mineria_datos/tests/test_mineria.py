import unittest
import pandas as pd
from demo import crear_demo
from datos import limpiar, compras
import asociacion
import clasificacion


class MineriaTest(unittest.TestCase):
    def setUp(self):
        self.d,_=limpiar(crear_demo())

    def test_reglas_conocidas(self):
        d={k:v.copy() for k,v in self.d.items()}
        fecha=pd.Timestamp('2026-01-01')
        d['pedidos']=pd.DataFrame([(1,1,fecha,'Pagado'),(2,2,fecha,'Pagado'),(3,3,fecha,'Pagado'),(4,4,fecha,'Pagado'),(5,5,fecha,'Cancelado')],columns=['pedido','usuario','fecha','estado'])
        d['detalles']=pd.DataFrame([(p,l,1) for p,ls in [(1,[1,2]),(2,[1,2]),(3,[3,4]),(4,[3,4]),(5,[1,3])] for l in ls],columns=['pedido','libro','cantidad'])
        reglas,_,m=asociacion.entrenar(d)
        r=reglas.query('antecedente_id == 1 and consecuente_id == 2').iloc[0]
        self.assertEqual(m['cestas_multilibro'],4)
        self.assertAlmostEqual(r.soporte,.5); self.assertAlmostEqual(r.confianza,1); self.assertAlmostEqual(r.lift,2)

    def test_sin_datos(self):
        for k in ['pedidos','detalles','calificaciones','interacciones','busquedas','deseados']:
            self.d[k]=self.d[k].iloc[:0].copy()
        self.assertTrue(asociacion.entrenar(self.d)[0].empty)
        self.assertEqual(clasificacion.entrenar(self.d)[1]['estado'],'datos_insuficientes')

    def test_pocos_datos(self):
        for k in ['pedidos','detalles','calificaciones']:
            self.d[k]=self.d[k].iloc[:0].copy()
        for k,n in [('interacciones',2),('busquedas',7),('deseados',2)]:
            self.d[k]=self.d[k].head(n)
        self.assertEqual(clasificacion.entrenar(self.d)[1]['estado'],'datos_insuficientes')
        self.assertTrue(asociacion.entrenar(self.d)[0].empty)

    def test_sin_fuga_por_eventos_futuros(self):
        corte=pd.Timestamp('2026-01-31')
        fin=corte+pd.Timedelta(days=30)
        antes=clasificacion.construir_dataset(self.d,corte,fin)
        par=antes.loc[antes.objetivo.eq(0),['usuario','libro']].iloc[0]
        nuevo={'usuario':int(par.usuario),'libro':int(par.libro),'tipo':'vista_detalle','duracion':10000,'fecha':corte+pd.Timedelta(days=1)}
        self.d['interacciones']=pd.concat([self.d['interacciones'],pd.DataFrame([nuevo])],ignore_index=True)
        despues=clasificacion.construir_dataset(self.d,corte,fin)
        pd.testing.assert_frame_equal(antes,despues)

    def test_recomendaciones(self):
        _,a,_=asociacion.entrenar(self.d)
        r,m,_,_,_=clasificacion.entrenar(self.d)
        self.assertEqual(m['estado'],'ok')
        comprados=set(map(tuple,compras(self.d,clasificacion.ESTADOS)[['usuario','libro']].to_numpy()))
        validos=set(self.d['libros'].query('activo == 1 and stock > 0').libro)
        for rec in [a,r]:
            self.assertFalse(rec.empty)
            self.assertTrue(set(rec.FK_CODIGO_LIB)<=validos)
            self.assertTrue(rec.PUNTAJE_PREDICCION.between(0,1).all())
            self.assertFalse(set(map(tuple,rec[['FK_CODIGO_USU','FK_CODIGO_LIB']].to_numpy())) & comprados)
            self.assertLessEqual(rec.groupby('FK_CODIGO_USU').size().max(),5)
            self.assertFalse(rec.duplicated(['FK_CODIGO_USU','FK_CODIGO_LIB','ALGORITMO_USADO']).any())

if __name__=='__main__': unittest.main()
