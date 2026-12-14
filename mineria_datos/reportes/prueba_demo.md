# Evidencia de ejecución del módulo de minería de datos

## Auditoría de la base de datos Aiven

La conexión MySQL mediante TLS se realizó correctamente en modo de solo lectura.

| Datos | Registros limpios |
|---|---:|
| Lectores activos | 2 |
| Libros | 751 |
| Relaciones libro-género | 1511 |
| Relaciones libro-autor | 801 |
| Pedidos | 0 |
| Detalles de pedidos | 0 |
| Interacciones | 2 |
| Búsquedas | 6 |
| Lista de deseados | 2 |
| Calificaciones | 0 |

Se obtuvieron 10 registros analíticos limpios.
No se alcanzó el umbral de 1000 registros.
Apriori y Random Forest detectaron datos insuficientes.

## Demostración con datos sintéticos

Se utilizaron datos ficticios reproducibles con semilla 42,
exclusivamente para comprobar el funcionamiento del módulo.

| Indicador | Resultado |
|---|---:|
| Lectores ficticios | 60 |
| Registros analíticos limpios | 3363 |
| Pedidos no cancelados | 287 |
| Cestas multilibro | 120 |
| Reglas Apriori | 23 |
| Lift máximo | 3.3333 |
| Pares de entrenamiento y prueba | 540 |
| Clase 0 / clase 1 | 316 / 224 |
| Entrenamiento / prueba | 405 / 135 |
| Precisión clase 1 | 0.5333 |
| Recall clase 1 | 0.7143 |
| F1 clase 1 | 0.6107 |
| Exactitud | 0.6222 |
| ROC-AUC | 0.6473 |
| F1 medio, validación cruzada | 0.5598 |
| ROC-AUC medio, validación cruzada | 0.6576 |
| Recomendaciones Apriori | 116 |
| Recomendaciones Random Forest | 300 |

Matriz de confusión: [[44,35],[16,40]].

La validación cruzada utilizó cinco pliegues.
El rendimiento obtenido es moderado y corresponde
exclusivamente a datos sintéticos.

## Pruebas automatizadas

Se ejecutaron cinco pruebas automatizadas.
Resultado: cinco pruebas superadas y cero fallidas.
Se detectaron advertencias de compatibilidad futura
relacionadas con NumPy.

## Limitaciones

La base de datos real no dispone de suficiente historial
transaccional para validar los modelos.
La partición estratificada no demuestra generalización
temporal ni hacia usuarios nuevos.
El notebook no se ha verificado en Google Colab.
No se insertaron ni modificaron registros en MySQL.
