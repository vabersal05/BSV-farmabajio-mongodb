// Inicia el replica set del shard 1.
// docker exec -it shard1 mongosh --port 27018 --quiet /scripts/init/02-shard1.js
try {
  printjson(rs.initiate({ _id: "rsShard1", members: [{ _id: 0, host: "shard1:27018" }] }));
} catch (e) { print("Aviso: " + e.message); }
while (!db.hello().isWritablePrimary) { sleep(1000); }
print("Shard 1 listo: " + db.hello().me + " (" + db.hello().setName + ")");
