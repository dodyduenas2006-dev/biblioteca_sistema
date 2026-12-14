"""Punto de entrada del módulo. Solo lectura; exporta resultados locales."""
import argparse
import json
from pathlib import Path
import sys
import pandas as pd
from datos import extraer_mysql, limpiar, auditar_sql
from demo import crear_demo
import asociacion
import clasificacion
from clustering import ejecutar_clustering_lectores


RAIZ = Path(__file__).resolve().parent


def guardar_json(ruta, obj):
    ruta.write_text(
        json.dumps(obj, ensure_ascii=False, indent=2, allow_nan=False),
        encoding="utf-8",
    )


def ejecutar(modo, soporte=.01, confianza=.30, dias=30, top=5, corte=None):
    if dias < 1 or top < 1:
        raise ValueError("dias y top deben ser positivos.")
    d, auditoria = limpiar(crear_demo() if modo == "demo" else extraer_mysql())
    salida = RAIZ / "resultados" / modo
    salida.mkdir(parents=True, exist_ok=True)
    # Evita conservar resultados obsoletos de una ejecución anterior fallida.
    nombres = [
        "auditoria.json",
        "metricas.json",
        "reglas_asociacion.csv",
        "recomendaciones.csv",
        "segmentos_lectores.csv",
        "importancia_variables.csv",
        "curva_roc.csv",
        "matriz_confusion.png",
        "curva_roc.png",
        "importancia_variables.png",
    ]
    for nombre in nombres:
        (salida / nombre).unlink(missing_ok=True)
    auditoria["origen"] = (
        "SINTETICO - NO SON DATOS REALES" if modo == "demo" else "Aiven - lectura"
    )
    guardar_json(salida / "auditoria.json", auditoria)
    print("Origen:", auditoria["origen"])
    print("Volumen analítico limpio:", auditoria["volumen_analitico"])
    if not auditoria["umbral_1000_alcanzado"]:
        print(
            "ADVERTENCIA: menos de 1000 filas analíticas; no apto para validar la fase de forma concluyente."
        )
    reglas, ra, ma = asociacion.entrenar(d, soporte, confianza, top=top)
    rr, mr, importancia, roc, _ = clasificacion.entrenar(d, dias, top, corte)
    res_clustering = ejecutar_clustering_lectores(d)

    reglas.to_csv(salida / "reglas_asociacion.csv", index=False, encoding="utf-8-sig")
    pd.concat([ra, rr], ignore_index=True).to_csv(
        salida / "recomendaciones.csv", index=False, encoding="utf-8-sig"
    )
    if res_clustering["entrenado"] and not res_clustering["asignaciones"].empty:
        res_clustering["asignaciones"].to_csv(
            salida / "segmentos_lectores.csv", index=False, encoding="utf-8-sig"
        )

    metricas = {
        "origen": auditoria["origen"],
        "asociacion": ma,
        "random_forest": mr,
        "clustering": {
            "entrenado": res_clustering["entrenado"],
            "motivo": res_clustering.get("motivo"),
            "total_lectores": res_clustering["total_lectores"],
            "segmentos": res_clustering["segmentos"],
        },
        "recomendaciones": {"Apriori": len(ra), "RandomForest": len(rr)},
    }
    guardar_json(salida / "metricas.json", metricas)

    if importancia is not None:
        importancia.to_csv(salida / "importancia_variables.csv", index=False)
        roc.to_csv(salida / "curva_roc.csv", index=False)
        import matplotlib

        matplotlib.use("Agg")
        import matplotlib.pyplot as plt
        from sklearn.metrics import ConfusionMatrixDisplay

        fig, ax = plt.subplots(figsize=(5, 4))
        ConfusionMatrixDisplay(
            pd.DataFrame(mr["matriz_confusion"]).to_numpy(), display_labels=[0, 1]
        ).plot(ax=ax, colorbar=False)
        ax.set_title("Random Forest — " + modo)
        fig.tight_layout()
        fig.savefig(salida / "matriz_confusion.png", dpi=150)
        plt.close(fig)

        fig, ax = plt.subplots(figsize=(6, 4))
        ax.plot(roc.fpr, roc.tpr, label=f"AUC = {mr['roc_auc']:.3f}")
        ax.plot([0, 1], [0, 1], "--")
        ax.set(
            xlabel="Tasa de falsos positivos",
            ylabel="Tasa de verdaderos positivos",
            title="Curva ROC — " + modo,
        )
        ax.legend()
        fig.tight_layout()
        fig.savefig(salida / "curva_roc.png", dpi=150)
        plt.close(fig)

        fig, ax = plt.subplots(figsize=(8, 6))
        imp = importancia.sort_values("importancia")
        ax.barh(imp.variable, imp.importancia)
        ax.set_title("Importancia de variables — " + modo)
        fig.tight_layout()
        fig.savefig(salida / "importancia_variables.png", dpi=150)
        plt.close(fig)

    print("Apriori:", ma["estado"], "| reglas:", ma["reglas_utiles"])
    print("Random Forest:", mr["estado"])
    if mr["estado"] == "ok":
        print(
            "F1 clase 1:",
            round(mr["reporte_clasificacion"]["1"]["f1-score"], 4),
            "| ROC-AUC:",
            round(mr["roc_auc"], 4),
        )
    print("Resultados:", salida)
    print("No se ha escrito en MySQL.")
    return metricas


def main():
    p = argparse.ArgumentParser(description=__doc__)
    g = p.add_mutually_exclusive_group(required=True)
    g.add_argument("--demo", action="store_true", help="Datos ficticios locales")
    g.add_argument("--mysql", action="store_true", help="Aiven, solo lectura")
    g.add_argument(
        "--auditar-sql",
        type=Path,
        help="Contar registros del respaldo phpMyAdmin sin importarlo",
    )
    p.add_argument("--soporte", type=float, default=.01)
    p.add_argument("--confianza", type=float, default=.30)
    p.add_argument("--dias", type=int, default=30)
    p.add_argument("--top", type=int, default=5)
    p.add_argument(
        "--corte", help="Fecha ISO opcional de inicio del horizonte objetivo"
    )
    a = p.parse_args()
    try:
        if a.auditar_sql:
            print(
                json.dumps(
                    auditar_sql(a.auditar_sql), ensure_ascii=False, indent=2
                )
            )
            print("No se ha ejecutado ni importado el SQL.")
        else:
            ejecutar(
                "demo" if a.demo else "mysql",
                a.soporte,
                a.confianza,
                a.dias,
                a.top,
                a.corte,
            )
    except Exception as e:
        if a.mysql:
            print(
                "Error en modo MySQL:",
                type(e).__name__,
                "| Revisa .env, CA, acceso a Aiven, esquema y parámetros. No se escribió en la BD.",
                file=sys.stderr,
            )
        else:
            print("Error:", str(e), file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
