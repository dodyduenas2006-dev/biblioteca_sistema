from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler


def _construir_matriz_lectores(d: dict[str, pd.DataFrame]) -> pd.DataFrame:
    """Construye métricas agregadas por lector a partir de los DataFrames ya limpiados."""
    usuarios = d.get("usuarios", pd.DataFrame()).copy()
    if usuarios.empty or "usuario" not in usuarios.columns:
        return pd.DataFrame()

    base = usuarios[["usuario"]].drop_duplicates().copy()

    # 1. Compras no canceladas
    pedidos = d.get("pedidos", pd.DataFrame())
    detalles = d.get("detalles", pd.DataFrame())
    libros = d.get("libros", pd.DataFrame())

    if not pedidos.empty and "estado" in pedidos.columns:
        pedidos_validos = pedidos[pedidos["estado"] != "Cancelado"].copy()
        compras_usu = (
            pedidos_validos.groupby("usuario")
            .agg(total_pedidos=("pedido", "nunique"))
            .reset_index()
        )
        base = base.merge(compras_usu, on="usuario", how="left")

        if not detalles.empty and not libros.empty:
            det_precio = detalles.merge(
                libros[["libro", "precio"]], on="libro", how="left"
            )
            det_precio["subtotal"] = (
                pd.to_numeric(det_precio["cantidad"], errors="coerce").fillna(0)
                * pd.to_numeric(det_precio["precio"], errors="coerce").fillna(0)
            )
            gasto_usu = (
                det_precio.merge(
                    pedidos_validos[["pedido", "usuario"]], on="pedido", how="inner"
                )
                .groupby("usuario")
                .agg(gasto_total=("subtotal", "sum"))
                .reset_index()
            )
            base = base.merge(gasto_usu, on="usuario", how="left")
        else:
            base["gasto_total"] = 0.0
    else:
        base["total_pedidos"] = 0
        base["gasto_total"] = 0.0

    # 2. Interacciones
    inter = d.get("interacciones", pd.DataFrame())
    if not inter.empty:
        inter_usu = (
            inter.groupby("usuario")
            .agg(
                total_interacciones=("libro", "count"),
                duracion_media=("duracion", "mean"),
                libros_vistos=("libro", "nunique"),
            )
            .reset_index()
        )
        base = base.merge(inter_usu, on="usuario", how="left")
    else:
        base["total_interacciones"] = 0
        base["duracion_media"] = 0.0
        base["libros_vistos"] = 0

    # 3. Búsquedas
    busq = d.get("busquedas", pd.DataFrame())
    if not busq.empty:
        busq_usu = (
            busq.groupby("usuario")
            .agg(total_busquedas=("genero", "size"))
            .reset_index()
        )
        base = base.merge(busq_usu, on="usuario", how="left")
    else:
        base["total_busquedas"] = 0

    # 4. Calificaciones
    calif = d.get("calificaciones", pd.DataFrame())
    if not calif.empty:
        calif_usu = (
            calif.groupby("usuario")
            .agg(
                total_calificaciones=("puntuacion", "count"),
                puntuacion_media=("puntuacion", "mean"),
            )
            .reset_index()
        )
        base = base.merge(calif_usu, on="usuario", how="left")
    else:
        base["total_calificaciones"] = 0
        base["puntuacion_media"] = 0.0

    columnas_num = [
        "total_pedidos",
        "gasto_total",
        "total_interacciones",
        "duracion_media",
        "libros_vistos",
        "total_busquedas",
        "total_calificaciones",
        "puntuacion_media",
    ]
    for col in columnas_num:
        if col not in base.columns:
            base[col] = 0.0
        base[col] = pd.to_numeric(base[col], errors="coerce").fillna(0.0)

    return base


def _etiquetar_clusters(df: pd.DataFrame) -> dict[int, str]:
    resumen = df.groupby("cluster")[
        ["total_pedidos", "total_interacciones", "total_busquedas"]
    ].mean()
    resumen["score_actividad"] = (
        resumen["total_pedidos"] * 3.0
        + resumen["total_interacciones"] * 1.0
        + resumen["total_busquedas"] * 0.8
    )
    ordenados = resumen["score_actividad"].sort_values(ascending=False).index.tolist()
    nombres = [
        "Lectores Frecuentes / Alto Valor",
        "Exploradores Activos de Catálogo",
        "Lectores Ocasionales / Baja Actividad",
    ]
    etiquetas: dict[int, str] = {}
    for idx, cid in enumerate(ordenados):
        etiquetas[int(cid)] = (
            nombres[idx] if idx < len(nombres) else f"Segmento {idx + 1}"
        )
    return etiquetas


def ejecutar_clustering_lectores(
    d: dict[str, pd.DataFrame],
    n_clusters: int = 3,
    random_state: int = 42,
) -> dict[str, Any]:
    """Ejecuta K-Means sobre perfiles de lectores."""
    df_lectores = _construir_matriz_lectores(d)
    total = len(df_lectores)

    if total < 3:
        return {
            "entrenado": False,
            "motivo": f"Se requieren al menos 3 lectores para segmentar (encontrados: {total}).",
            "total_lectores": total,
            "segmentos": [],
            "asignaciones": pd.DataFrame(),
        }

    k_efectivo = min(n_clusters, total)
    features = [
        "total_pedidos",
        "gasto_total",
        "total_interacciones",
        "duracion_media",
        "libros_vistos",
        "total_busquedas",
        "total_calificaciones",
    ]

    X = df_lectores[features].values
    if np.all(np.std(X, axis=0) == 0):
        df_lectores["cluster"] = 0
        df_lectores["segmento"] = "Perfil Sin Actividad Registrada"
    else:
        scaler = StandardScaler()
        X_scaled = scaler.fit_transform(X)
        modelo = KMeans(
            n_clusters=k_efectivo, random_state=random_state, n_init=10
        )
        df_lectores["cluster"] = modelo.fit_predict(X_scaled)
        etiquetas = _etiquetar_clusters(df_lectores)
        df_lectores["segmento"] = df_lectores["cluster"].map(etiquetas)

    resumen_segmentos = []
    for seg, grupo in df_lectores.groupby("segmento"):
        resumen_segmentos.append(
            {
                "segmento": seg,
                "cantidad_lectores": int(len(grupo)),
                "porcentaje": round(float(len(grupo) / total * 100), 1),
                "pedidos_promedio": round(float(grupo["total_pedidos"].mean()), 2),
                "gasto_promedio": round(float(grupo["gasto_total"].mean()), 2),
                "interacciones_promedio": round(
                    float(grupo["total_interacciones"].mean()), 2
                ),
                "busquedas_promedio": round(float(grupo["total_busquedas"].mean()), 2),
            }
        )

    resumen_segmentos.sort(key=lambda x: x["cantidad_lectores"], reverse=True)

    return {
        "entrenado": True,
        "total_lectores": total,
        "n_clusters": int(df_lectores["cluster"].nunique()),
        "segmentos": resumen_segmentos,
        "asignaciones": df_lectores,
    }