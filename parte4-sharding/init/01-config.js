// Inicia el replica set del servidor de configuración.
// docker exec -it configsvr mongosh --port 27019 --quiet /scripts/init/01-config.js
try {
  printjson(rs.initiate({
    _id: "rsConfig",
    configsvr: true,                       // indica que guarda los metadatos del clúster
    members: [{ _id: 0, host: "configsvr:27019" }]
  }));
} catch (e) { print("Aviso: " + e.message); }
while (!db.hello().isWritablePrimary) { sleep(1000); }
print("Config server listo: " + db.hello().me + " (" + db.hello().setName + ")");
