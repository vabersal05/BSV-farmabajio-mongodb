// Parte III.2 - Lee las recetas directamente en un SECUNDARIO.
// Ejecutar en un contenedor que sea secundario (revisa estado.js), por ejemplo:
//   docker exec -it mongo2 mongosh --quiet /scripts/leer_secundario.js

const yo = db.hello();
print("Conectado a: " + yo.me + "   ¿Es primario?: " + yo.isWritablePrimary + "   ¿Es secundario?: " + yo.secondary);

// Por defecto MongoDB solo lee del primario; aquí se permite leer del secundario.
db.getMongo().setReadPref("secondary");

const recetas = db.getSiblingDB("farmabajio").recetas;
print("Recetas que tiene este secundario: " + recetas.countDocuments());
recetas.find({}, { _id: 0, folio: 1, "paciente.nombre": 1, "sucursal.clave": 1 })
  .sort({ fecha: -1 }).limit(5).forEach(d => printjson(d));

// Bonus: intentar escribir en el secundario (debe fallar: solo el primario acepta escrituras)
try {
  db.getSiblingDB("farmabajio").recetas.insertOne({ folio: "PRUEBA-EN-SECUNDARIO" });
  print("Escritura aceptada (no debería pasar en un secundario)");
} catch (e) {
  print("\nIntento de escribir en el secundario -> RECHAZADO: " + e.codeName);
}
