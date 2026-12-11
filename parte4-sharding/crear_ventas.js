// Parte IV.2 - Crea la colección ventas fragmentada por folio con hash.
// docker exec -it mongos mongosh --quiet /scripts/crear_ventas.js

db = db.getSiblingDB("farmabajio");
db.ventas.drop();

sh.enableSharding("farmabajio");     // en MongoDB 8 ya no es obligatorio, pero deja explícita la intención
const r = sh.shardCollection("farmabajio.ventas", { folio: "hashed" });
printjson(r);

print("\nÍndices creados automáticamente (el de la shard key es hashed):");
printjson(db.ventas.getIndexes().map(i => ({ nombre: i.name, campos: i.key })));

// Chunks iniciales: con una shard key hashed sobre una colección vacía,
// MongoDB reparte desde el inicio los rangos de hash entre los shards.
const coll = db.getSiblingDB("config").collections.findOne({ _id: "farmabajio.ventas" });
print("\nChunks iniciales por shard:");
db.getSiblingDB("config").chunks.aggregate([
  { $match: { uuid: coll.uuid } },
  { $group: { _id: "$shard", chunks: { $sum: 1 } } },
  { $sort: { _id: 1 } }
]).forEach(c => print("  " + c._id + ": " + c.chunks + " chunk(s)"));
