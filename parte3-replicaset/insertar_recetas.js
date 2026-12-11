// Parte III.2 - Guarda recetas en el PRIMARIO.
// Se conecta con la cadena del replica set, así el shell siempre escribe en el primario
// (aunque cambie después de una falla).
// Ejecutar:
//   docker exec -it mongo1 mongosh "mongodb://mongo1:27017,mongo2:27017,mongo3:27017/farmabajio?replicaSet=rsFarma" --quiet /scripts/insertar_recetas.js

db = db.getSiblingDB("farmabajio");
print("Escribiendo en el primario: " + db.hello().primary);

const etiqueta = new Date().toISOString().substring(11, 19).replace(/:/g, "");
const recetas = [1, 2, 3, 4, 5].map(i => ({
  folio: "REC-RS-" + etiqueta + "-" + i,
  paciente: { paciente_id: "PAC-0000" + i, nombre: ["Ana López", "Luis Pérez", "María Torres", "José Ruiz", "Sofía Díaz"][i - 1] },
  medico: { medico_id: "MED-001", nombre: "Dr. Jorge Medina", cedula: "12345678" },
  fecha: new Date(),
  sucursal: { clave: ["AGS", "ZAC", "JAL", "AGS", "ZAC"][i - 1], nombre: "FarmaBajío" },
  medicamentos: [{ medicamento_id: "MDT-001", nombre: "Paracetamol", dosis: "1 tableta cada 8 h", cantidad: 1 }]
}));

// writeConcern "majority": el primario responde OK solo cuando la mayoría (2 de 3) ya tiene los datos
const r = db.recetas.insertMany(recetas, { writeConcern: { w: "majority", wtimeout: 5000 } });
print("Recetas insertadas: " + Object.keys(r.insertedIds).length + "  (lote " + etiqueta + ")");
print("Total en el primario: " + db.recetas.countDocuments());
db.recetas.find({}, { _id: 0, folio: 1, "paciente.nombre": 1, "sucursal.clave": 1 })
  .sort({ fecha: -1 }).limit(5).forEach(d => printjson(d));
