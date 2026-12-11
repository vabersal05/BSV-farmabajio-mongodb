// Parte IV.3 - ¿A cuántos shards va MongoDB en cada búsqueda?
// docker exec -it mongos mongosh --quiet /scripts/consultas_explain.js

db = db.getSiblingDB("farmabajio");

function analizar(titulo, filtro) {
  const e = db.ventas.find(filtro).explain("executionStats");
  const plan = e.queryPlanner.winningPlan;
  const porShard = (e.executionStats.executionStages.shards || []).map(s => ({
    shard: s.shardName,
    docs_revisados: s.totalDocsExamined,
    claves_revisadas: s.totalKeysExamined,
    devueltos: s.nReturned
  }));
  print("\n==================== " + titulo + " ====================");
  print("Filtro: " + JSON.stringify(filtro));
  printjson({
    etapa_del_mongos: plan.stage,                 // SINGLE_SHARD = dirigida; SHARD_MERGE = a varios shards
    shards_consultados: plan.shards.length,
    cuales: plan.shards.map(s => s.shardName),
    resultados: e.executionStats.nReturned,
    tiempo_ms: e.executionStats.executionTimeMillis,
    detalle_por_shard: porShard
  });
}

analizar("1) Venta por folio", { folio: 12345 });
analizar("2) Ventas de una sucursal", { sucursal: "AGS" });

// Extra (sirve para la Parte V.2): rango de folios con shard key hashed
analizar("3) EXTRA: rango de folios 100-200", { folio: { $gte: 100, $lte: 200 } });
