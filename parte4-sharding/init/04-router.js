// Registra los dos shards en el clúster a través del mongos y muestra que los reconoce.
// docker exec -it mongos mongosh --quiet /scripts/init/04-router.js
printjson(sh.addShard("rsShard1/shard1:27018"));
printjson(sh.addShard("rsShard2/shard2:27018"));

print("\n=== Shards que reconoce el clúster (listShards) ===");
db.adminCommand({ listShards: 1 }).shards.forEach(s =>
  print("  " + s._id.padEnd(10) + " host: " + s.host.padEnd(24) + " estado: " + (s.state === 1 ? "activo" : s.state))
);
print("\n=== sh.status() ===");
sh.status();
