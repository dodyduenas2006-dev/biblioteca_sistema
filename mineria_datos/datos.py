"""Extracción de columnas analíticas; no lee contraseñas ni datos de contacto."""
from pathlib import Path
import os
import re
import pandas as pd

CONSULTAS = {
    'usuarios': "SELECT CODIGO_USU AS usuario FROM usuarios WHERE ROL_USU='Lector' AND ESTADO_USU=1",
    'libros': 'SELECT CODIGO_LIB AS libro, TITULO_LIB AS titulo, ANIO_PUBLICACION AS anio, PRECIO_LIB AS precio, STOCK_LIB AS stock, ESTADO_LIB AS activo FROM libros',
    'generos': 'SELECT lg.FK_CODIGO_LIB AS libro, g.NOMBRE_GEN AS genero FROM libro_generos lg JOIN generos g ON g.CODIGO_GEN=lg.FK_CODIGO_GEN',
    'autores': 'SELECT FK_CODIGO_LIB AS libro, FK_CODIGO_AUT AS autor FROM libro_autores',
    'pedidos': 'SELECT CODIGO_PED AS pedido, FK_CODIGO_USU AS usuario, FECHA_PED AS fecha, ESTADO_PED AS estado FROM pedidos',
    'detalles': 'SELECT FK_CODIGO_PED AS pedido, FK_CODIGO_LIB AS libro, CANTIDAD_DP AS cantidad FROM detalle_pedido',
    'interacciones': 'SELECT FK_CODIGO_USU AS usuario, FK_CODIGO_LIB AS libro, TIPO_INTERACCION AS tipo, DURACION_SEGUNDOS AS duracion, FECHA_INTERACCION AS fecha FROM interacciones_usuario',
    'busquedas': 'SELECT FK_CODIGO_USU AS usuario, FILTRO_GENERO AS genero, RESULTADOS_ENCONTRADOS AS resultados, FECHA_BUSQUEDA AS fecha FROM historial_busqueda WHERE FK_CODIGO_USU IS NOT NULL',
    'deseados': 'SELECT FK_CODIGO_USU AS usuario, FK_CODIGO_LIB AS libro, FECHA_AGREGADO AS fecha FROM lista_deseados',
    'calificaciones': 'SELECT FK_CODIGO_USU AS usuario, FK_CODIGO_LIB AS libro, PUNTUACION_CAL AS puntuacion, FECHA_CALIFICACION AS fecha FROM calificaciones',
}


def extraer_mysql():
    from dotenv import load_dotenv
    from sqlalchemy import create_engine, URL, text
    base_dir = Path(__file__).resolve().parent
    load_dotenv(base_dir / '.env', override=True)
    claves = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME', 'DB_PORT', 'DB_SSL_CA']
    faltantes = [c for c in claves if not os.getenv(c)]
    if faltantes:
        raise ValueError('Completa .env: ' + ', '.join(faltantes))

    ca_raw = os.environ['DB_SSL_CA'].strip().strip('"').strip("'")
    ca = Path(ca_raw).expanduser()
    if not ca.is_absolute():
        ca = (base_dir / ca).resolve()
    if not ca.is_file():
        # Respaldo automático si existe ca.pem en la raíz del proyecto
        ca_raiz = (base_dir.parent / 'ca.pem').resolve()
        if ca_raiz.is_file():
            ca = ca_raiz
        else:
            raise ValueError('No se encontró el certificado CA de Aiven indicado en DB_SSL_CA.')

    url = URL.create(
        'mysql+pymysql',
        username=os.environ['DB_USER'].strip(),
        password=os.environ['DB_PASSWORD'].strip(),
        host=os.environ['DB_HOST'].strip(),
        port=int(os.environ['DB_PORT'].strip()),
        database=os.environ['DB_NAME'].strip(),
    )
    engine = create_engine(
        url,
        pool_pre_ping=True,
        connect_args={
            'ssl_ca': str(ca),
            'ssl_verify_cert': True,
            'ssl_verify_identity': True,
            'connect_timeout': 10,
            'read_timeout': 60,
        },
    )
    try:
        with engine.connect() as con:
            con.exec_driver_sql('START TRANSACTION READ ONLY')
            try:
                return {k: pd.read_sql_query(text(q), con) for k, q in CONSULTAS.items()}
            finally:
                con.rollback()
    finally:
        engine.dispose()


def limpiar(datos):
    """Copia local, fechas y referencias válidas. No modifica la fuente."""
    d = {k: v.copy() for k, v in datos.items()}
    originales = {k: len(v) for k, v in d.items()}
    for k, df in d.items():
        if 'fecha' in df:
            df['fecha'] = pd.to_datetime(df['fecha'], errors='coerce')
            d[k] = df.dropna(subset=['fecha']).copy()
    usuarios, libros = set(d['usuarios'].usuario), set(d['libros'].libro)
    for k in ['pedidos', 'interacciones', 'busquedas', 'deseados', 'calificaciones']:
        d[k] = d[k][d[k].usuario.isin(usuarios)].copy()
    for k in ['detalles', 'interacciones', 'deseados', 'calificaciones', 'generos', 'autores']:
        d[k] = d[k][d[k].libro.isin(libros)].copy()
    d['detalles'] = d['detalles'][
        d['detalles'].pedido.isin(d['pedidos'].pedido)
        & (pd.to_numeric(d['detalles'].cantidad, errors='coerce') > 0)
    ].copy()
    d['calificaciones'] = d['calificaciones'][
        pd.to_numeric(d['calificaciones'].puntuacion, errors='coerce').between(1, 5)
    ].copy()
    d['interacciones']['duracion'] = (
        pd.to_numeric(d['interacciones'].duracion, errors='coerce').fillna(0).clip(lower=0)
    )
    for k in ['generos', 'autores']:
        d[k] = d[k].drop_duplicates()
    analiticas = ['pedidos', 'detalles', 'interacciones', 'busquedas', 'deseados', 'calificaciones']
    volumen = sum(len(d[k]) for k in analiticas)
    auditoria = {
        'filas_extraidas': originales,
        'filas_limpias': {k: len(v) for k, v in d.items()},
        'filas_excluidas': {k: originales[k] - len(v) for k, v in d.items()},
        'volumen_analitico': volumen,
        'umbral_1000_alcanzado': volumen >= 1000,
        'nota': 'Las exclusiones pueden incluir otros roles, fechas inválidas o referencias fuera de la población; el volumen no garantiza diversidad ni calidad.',
    }
    return d, auditoria


def compras(d, estados=None):
    p = d['pedidos']
    p = p[p.estado.ne('Cancelado') if estados is None else p.estado.isin(estados)]
    return d['detalles'].merge(p, on='pedido', how='inner', validate='many_to_one')


def auditar_sql(ruta):
    """Cuenta tuplas del formato phpMyAdmin (una fila por línea); nunca ejecuta SQL."""
    s = Path(ruta).read_text(encoding='utf-8-sig')
    tablas = re.findall(r'^CREATE TABLE(?: IF NOT EXISTS)? `([^`]+)`', s, re.M | re.I)
    cuentas = dict.fromkeys(tablas, 0)
    for m in re.finditer(r'^INSERT INTO `([^`]+)`[^\n]*\bVALUES\s*\n(.*?);\s*$', s, re.M | re.S | re.I):
        cuentas[m[1]] = cuentas.get(m[1], 0) + len(re.findall(r'^\s*\(', m[2], re.M))
    if not tablas:
        raise ValueError('No se reconoce el formato del respaldo phpMyAdmin.')
    return cuentas