// Parte II.2 - Demuestra que la validación funciona.
// Ejecutar:  docker exec -it farma-mongo mongosh --quiet /scripts/02_prueba_validacion.js

db = db.getSiblingDB("farmabajio");

const base = {
  folio: "REC-PRUEBA",
  paciente: { paciente_id: "PAC-0001", nombre: "Ana López Ruiz" },
  medico: { medico_id: "MED-001", nombre: "Dr. Jorge Medina", cedula: "12345678" },
  fecha: new Date(),
  sucursal: { clave: "AGS", nombre: "FarmaBajío Aguascalientes" },
  medicamentos: [
    { medicamento_id: "MDT-001", nombre: "Amoxicilina", presentacion: "500 mg, 12 cápsulas",
      dosis: "1 cápsula cada 8 h por 7 días", cantidad: 2 }
  ]
};

function intentar(titulo, documento) {
  print("\n==================================================");
  print("PRUEBA: " + titulo);
  try {
    const r = db.recetas.insertOne(documento);
    print("RESULTADO: ACEPTADA  -> _id = " + r.insertedId);
  } catch (e) {
    print("RESULTADO: RECHAZADA -> DocumentValidationFailure (código " + e.code + ")");
    print("Mensaje: " + e.message);
    if (e.errInfo && e.errInfo.details) {
      print("Detalle que da MongoDB:");
      printjson(e.errInfo.details.schemaRulesNotSatisfied);
    }
  }
}

// 1) Receta sin paciente
const sinPaciente = Object.assign({}, base, { folio: "REC-SIN-PACIENTE" });
delete sinPaciente.paciente;
intentar("Receta SIN paciente", sinPaciente);

// 2) Receta sin el campo medicamentos
const sinMedicamentos = Object.assign({}, base, { folio: "REC-SIN-MEDICAMENTOS" });
delete sinMedicamentos.medicamentos;
intentar("Receta SIN el campo medicamentos", sinMedicamentos);

// 3) Receta con la lista de medicamentos vacía
intentar("Receta con medicamentos = [] (lista vacía)",
  Object.assign({}, base, { folio: "REC-LISTA-VACIA", medicamentos: [] }));

// 4) Receta completa (debe aceptarse)
intentar("Receta COMPLETA", Object.assign({}, base, { folio: "REC-COMPLETA" }));

print("\nRecetas guardadas en la colección: " + db.recetas.countDocuments());
