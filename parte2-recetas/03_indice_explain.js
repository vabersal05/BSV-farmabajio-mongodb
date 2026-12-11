// Parte II.3 - Búsqueda de las recetas de un paciente ANTES y DESPUÉS del índice.
// Ejecutar (después de generar_recetas.py):
//   docker exec -it farma-mongo mongosh --quiet /scripts/03_indice_explain.js

db = db.getSiblingDB("farmabajio");

const PACIENTE = "PAC-00042";
const filtro = { "paciente.paciente_id": PACIENTE };
const orden = { fecha: -1 };          // las más recientes primero
const NOMBRE_INDICE = "idx_paciente_fecha";

// Recorre el plan ganador y junta los nombres de las etapas (COLLSCAN, IXSCAN, FETCH, SORT...)
function etapas(plan) {
  if (!plan) return [];
  if (plan.queryPlan) plan = plan.queryPlan;   // formato del motor SBE (MongoDB 7/8)
  let lista = [plan.stage];
  if (plan.inputStage) lista = lista.concat(etapas(plan.inputStage));
  if (plan.inputStages) plan.inputStages.forEach(s => { lista = lista.concat(etapas(s)); });
  return lista;
}

function medir(titulo) {
  const e = db.recetas.find(filtro).sort(orden).explain("executionStats");
  const s = e.executionStats;
  const r = {
    prueba: titulo,
    etapas_del_plan: etapas(e.queryPlanner.winningPlan).join(" <- "),
    indice_usado: JSON.stringify(e.queryPlanner.winningPlan).includes("IXSCAN") ? NOMBRE_INDICE : "ninguno",
    recetas_encontradas: s.nReturned,
    documentos_revisados: s.totalDocsExamined,
    claves_de_indice_revisadas: s.totalKeysExamined,
    tiempo_ms: s.executionTimeMillis
  };
  print("\n========== " + titulo + " ==========");
  printjson(r);
  return r;
}

// Asegura que empezamos SIN el índice (por si se corre el script dos veces)
try { db.recetas.dropIndex(NOMBRE_INDICE); } catch (e) { /* no existía */ }

print("Total de recetas en la colección: " + db.recetas.countDocuments());
print("Consulta: db.recetas.find(" + JSON.stringify(filtro) + ").sort(" + JSON.stringify(orden) + ")");

const antes = medir("ANTES del índice");

db.recetas.createIndex({ "paciente.paciente_id": 1, fecha: -1 }, { name: NOMBRE_INDICE });
print("\nÍndice creado. Índices de la colección:");
printjson(db.recetas.getIndexes().map(i => ({ nombre: i.name, campos: i.key })));

const despues = medir("DESPUÉS del índice");

print("\n========== RESUMEN ==========");
print("Documentos revisados: " + antes.documentos_revisados + "  ->  " + despues.documentos_revisados);
print("Etapas: " + antes.etapas_del_plan + "  ->  " + despues.etapas_del_plan);
print("Tiempo (ms): " + antes.tiempo_ms + "  ->  " + despues.tiempo_ms);
