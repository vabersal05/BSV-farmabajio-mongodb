// Parte IV.2 - Cuántas ventas quedaron en cada shard.
// docker exec -it mongos mongosh --quiet /scripts/distribucion.js

db = db.getSiblingDB("farmabajio");
print("Total de ventas (vía mongos): " + db.ventas.countDocuments());
print("\n=== getShardDistribution() ===");
db.ventas.getShardDistribution();

// Conteo por shard usando $collStats (lo reporta cada shard por separado)
print("\n=== Documentos por shard ($collStats) ===");
db.ventas.aggregate([{ $collStats: { count: {} } }]).forEach(s =>
  print("  " + s.shard.padEnd(10) + s.count + " ventas")
);
