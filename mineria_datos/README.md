# Minería de datos — sistema de recomendación de libros

Módulo independiente para la primera prueba de la fase 4. No altera el frontend, backend, esquema ni datos de MySQL. Apriori (reglas de pares) y Random Forest (clasificación supervisada). Python 3.10 o posterior; recomendado 3.11/3.12.

## Ejecutar en Windows (PowerShell)

Desde la carpeta `mineria_datos`:

```powershell
py --version
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe ejecutar.py --demo
```

Cada comando se ejecuta por separado. No es necesario activar el entorno ni iniciar React/Express/DBeaver. Si `py` no existe, instalar Python o usar `python` en los dos primeros comandos. Resultados en `resultados/demo/`. Son datos sintéticos reproducibles y no se conectan a Aiven.

Para verificar el código:

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

Para contar filas de un respaldo phpMyAdmin con una tupla por línea, sin importarlo ni ejecutar sus instrucciones:

```powershell
.\.venv\Scripts\python.exe ejecutar.py --auditar-sql "C:\ruta\libreria.sql"
```

## Probar con Aiven (solo lectura)

1. Copiar `.env.example` a `.env` con `Copy-Item .env.example .env`. Completar host, usuario y contraseña del servicio Aiven, base `libreria`, puerto real (20264 en la guía). No usar localhost:3308 salvo que se configure una instancia local aparte. Preferir un usuario MySQL con permisos SELECT sobre las tablas requeridas.
2. Obtener el certificado CA desde el panel de conexión de Aiven; guardarlo como `ca.pem` junto a `ejecutar.py` o indicar su ruta en `DB_SSL_CA`. La conexión verifica certificado y hostname. No deshabilitar TLS.
3. Ejecutar `.\.venv\Scripts\python.exe ejecutar.py --mysql`. La extracción solo selecciona columnas analíticas y usa una transacción de solo lectura. Los resultados quedan en `resultados/mysql/`, separados del demo. No se exportan contraseñas, nombres, correos, direcciones ni textos libres de búsquedas.
4. Revisar `auditoria.json` antes de interpretar métricas. Si faltan datos, se registra el estado insuficiente sin fabricar recomendaciones. Se advierte si no se alcanzan 1000 filas analíticas; no se considera un umbral universal ni garantía de calidad.

El entorno de generación no dispone de PyMySQL ni acceso comprobado al servicio Aiven. La conexión real queda pendiente de prueba local. No se guardaron credenciales en el paquete. Dado que el material de origen incluye credenciales, conviene que el administrador las rote coordinadamente.

## Algoritmos y decisiones

- **Apriori:** implementación exacta del procedimiento Apriori para conjuntos de hasta dos libros, sin dependencia de mlxtend. Cuenta libros frecuentes, genera pares candidatos y aplica soporte mínimo 0.01, confianza >=0.30, lift >1 y al menos 2 pedidos juntos. Excluye pedidos cancelados y cestas con un solo libro distinto según la guía. Los denominadores se refieren a las cestas multilibro analizadas; incluye pendientes no cancelados, por lo que no equivale necesariamente a ventas confirmadas. Las métricas de reglas son descriptivas dentro de esa muestra, no una validación predictiva fuera de muestra. Recomienda libros no adquiridos, activos y con stock; confianza como puntaje. Se consideran los pedidos no cancelados como antecedentes, incluidos pendientes.
- **Random Forest:** 200 árboles, pesos balanceados, semilla 42. Construye pares usuario-libro expuestos antes de una fecha de corte (interacción o deseo), descartando conversiones anteriores; etiqueta positiva si se compra en un pedido pagado/enviado/entregado o se califica con >=4 en los 30 días posteriores. Cero significa ausencia de conversión observada, no desinterés demostrado. Las características se construyen solo con registros anteriores al corte. Usa frecuencia de interacción, duración, compras, deseos, búsquedas, afinidad por género y autor, ventas previas, calificaciones previas y año de publicación. Se omiten precio y stock del entrenamiento porque no existe historial de cambios de estos campos. Stock y estado actuales se usan para filtrar resultados. No hay necesidad de escalado ni One-Hot para las variables numéricas construidas. Imputación dentro del pipeline; prueba estratificada 25% y validación cruzada estratificada de hasta 5 pliegues en entrenamiento. No entrena si hay menos de 10 ejemplos de alguna clase o menos de tres lectores. El conjunto de prueba separa pares pero no usuarios ni periodos, por lo que no demuestra rendimiento sobre lectores nuevos o en otro periodo. Para la inferencia se usa la historia disponible y se ordenan candidatos por puntaje del modelo, hasta cinco por lector; los puntajes no están calibrados como probabilidades reales. El entrenamiento en pares expuestos puede no generalizar a libros nunca visitados. Las fechas de estados y cambios de calificaciones no están versionadas, lo que limita la reconstrucción histórica.

El corte predeterminado es 30 días antes del último evento observado; puede fijarse con `--corte AAAA-MM-DD`. El resultado depende del historial disponible. Las opciones `--soporte`, `--confianza`, `--dias` y `--top` permiten ajustar los parámetros. No incluye K-means, puesto que es no supervisado y aquí se eligió una clasificación supervisada.

## Resultados

- `auditoria.json`: recuentos originales y limpios, umbral de volumen.
- `metricas.json`: reglas, soporte/confianza/lift, reporte de clasificación, matriz de confusión, precisión, recall, F1, ROC-AUC y validación cruzada.
- `reglas_asociacion.csv`: títulos/IDs de pares y métricas.
- `recomendaciones.csv`: `FK_CODIGO_USU`, `FK_CODIGO_LIB`, `PUNTAJE_PREDICCION`, `ALGORITMO_USADO`. Compatible en columnas con `recomendaciones_generadas`; solo archivo local, no publicación en MySQL.
- Si se logra entrenar: importancia de variables, curva ROC, matriz de confusión y gráficos PNG.

Los resultados se regeneran en cada ejecución y se excluyen de Git. El informe `reportes/prueba_demo.md` documenta la prueba sintética. No se debe presentar como evaluación de la tienda real.

## Notebook (opcional)

Abrir `notebooks/prueba_mineria.ipynb` en Google Colab, ejecutar la primera celda y seleccionar `mineria_datos.zip`. Ejecutar las celdas siguientes. Es una alternativa a VS Code para la demostración. No requiere ni solicita las credenciales de la base de datos.

## Integración posterior

Copiar únicamente la carpeta `mineria_datos` a la raíz del repositorio y crear una rama nueva cuando se apruebe la prueba. Mantener privados `.env`, certificados, respaldo SQL y resultados con IDs de usuarios. La publicación de recomendaciones en `recomendaciones_generadas`, el dashboard y los cambios de autenticación/diseño quedan fuera de esta entrega por indicación del grupo. No ejecutar scripts SQL de inserción o eliminación sobre la base compartida sin autorización.
