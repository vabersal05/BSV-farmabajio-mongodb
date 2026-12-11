# FarmaBajío · MongoDB con Docker (Examen 3er parcial, Ingeniería de Datos I)

Archivos para montar los servidores MongoDB del examen y los scripts que se usaron en cada parte.
Todo corre en Docker Desktop (Windows) con la imagen oficial `mongo:8.0`; los scripts de carga de datos usan Python + `pymongo`.

## Requisitos
- Docker Desktop encendido.
- Python 3.10 o más reciente y `pip install -r requirements.txt`.

## Estructura
| Carpeta | Qué contiene | Puerto en Windows |
|---|---|---|
| `parte2-recetas/` | 1 servidor MongoDB, colección `recetas` con validación, carga de 10,000 recetas e índice | `localhost:27020` |
| `parte3-replicaset/` | Replica set `rsFarma` de 3 servidores (`mongo1`, `mongo2`, `mongo3`) | 27021-27023 |
| `parte4-sharding/` | Clúster con 2 shards, 1 servidor de configuración y 1 `mongos` | `localhost:27030` |

Cada carpeta se monta dentro de sus contenedores como `/scripts`, así que los `.js` se ejecutan con `docker exec ... mongosh /scripts/archivo.js`.

## Parte II · Recetas
```powershell
cd parte2-recetas
docker compose up -d
docker exec -it farma-mongo mongosh --quiet /scripts/01_crear_coleccion.js   # colección con validación
docker exec -it farma-mongo mongosh --quiet /scripts/02_prueba_validacion.js # recetas incompletas -> rechazadas
python generar_recetas.py                                                     # 10,000 recetas
docker exec -it farma-mongo mongosh --quiet /scripts/03_indice_explain.js    # búsqueda antes/después del índice
```

## Parte III · Replica set
```powershell
cd parte3-replicaset
docker compose up -d
docker exec -it mongo1 mongosh --quiet /scripts/init-replica.js     # una sola vez
docker exec -it mongo1 mongosh --quiet /scripts/estado.js           # quién es PRIMARY / SECONDARY
docker exec -it mongo1 mongosh "mongodb://mongo1:27017,mongo2:27017,mongo3:27017/farmabajio?replicaSet=rsFarma" --quiet /scripts/insertar_recetas.js
docker exec -it mongo2 mongosh --quiet /scripts/leer_secundario.js  # usar un contenedor que sea secundario
# Failover: terminal A
docker exec -it mongo2 mongosh --quiet /scripts/vigilar_primario.js
# terminal B (sustituye mongo1 por el primario actual)
(Get-Date).ToUniversalTime().ToString("HH:mm:ss.fff"); docker kill mongo1
docker start mongo1
```

## Parte IV · Sharding
```powershell
cd parte4-sharding
docker compose up -d
docker exec -it configsvr mongosh --port 27019 --quiet /scripts/init/01-config.js
docker exec -it shard1 mongosh --port 27018 --quiet /scripts/init/02-shard1.js
docker exec -it shard2 mongosh --port 27018 --quiet /scripts/init/03-shard2.js
docker exec -it mongos mongosh --quiet /scripts/init/04-router.js   # agrega y lista los 2 shards
docker exec -it mongos mongosh --quiet /scripts/crear_ventas.js     # ventas con shard key { folio: "hashed" }
python generar_ventas.py                                             # 50,000 ventas
docker exec -it mongos mongosh --quiet /scripts/distribucion.js     # ventas por shard
docker exec -it mongos mongosh --quiet /scripts/consultas_explain.js # shards consultados por búsqueda
```

## Apagar y limpiar
```powershell
docker compose down        # apaga y conserva los datos (volúmenes)
docker compose down -v     # apaga y borra los datos
```
