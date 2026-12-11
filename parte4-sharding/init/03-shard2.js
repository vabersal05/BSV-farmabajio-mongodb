// Inicia el replica set del shard 2.
// docker exec -it shard2 mongosh --port 27018 --quiet /scripts/init/03-shard2.js
try {
  printjson(rs.initiate({ _id: "rsShard2", members: [{ _id: 0, host: "shard2:27018" }] }));
} catch (e) { print("Aviso: " + e.message); }
while (!db.hello().isWritablePrimary) { sleep(1000); }
print("Shard 2 listo: " + db.hello().me + " (" + db.hello().setName + ")");
