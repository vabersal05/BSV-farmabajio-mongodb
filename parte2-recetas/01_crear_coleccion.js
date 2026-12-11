// Parte II.2 - Crea la colección "recetas" con validación $jsonSchema.
// Ejecutar:  docker exec -it farma-mongo mongosh --quiet /scripts/01_crear_coleccion.js

db = db.getSiblingDB("farmabajio");

// Si ya existía (por ejemplo, al repetir la práctica) se borra para empezar limpio.
db.recetas.drop();

db.createCollection("recetas", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      title: "Receta médica de FarmaBajío",
      // Campos obligatorios: sin paciente o sin medicamentos la receta se rechaza.
      required: ["folio", "paciente", "medico", "fecha", "sucursal", "medicamentos"],
      properties: {
        folio: {
          bsonType: "string",
          description: "Folio de la receta (texto) - obligatorio"
        },
        paciente: {
          bsonType: "object",
          required: ["paciente_id", "nombre"],
          description: "Paciente al que se le recetó - obligatorio",
          properties: {
            paciente_id: { bsonType: "string", description: "Referencia a pacientes._id" },
            nombre: { bsonType: "string", minLength: 1 },
            fecha_nacimiento: { bsonType: "date" }
          }
        },
        medico: {
          bsonType: "object",
          required: ["medico_id", "nombre", "cedula"],
          properties: {
            medico_id: { bsonType: "string", description: "Referencia a medicos._id" },
            nombre: { bsonType: "string" },
            cedula: { bsonType: "string", description: "Cédula profesional" }
          }
        },
        fecha: { bsonType: "date", description: "Fecha en que se surtió" },
        sucursal: {
          bsonType: "object",
          required: ["clave", "nombre"],
          properties: {
            clave: { enum: ["AGS", "ZAC", "JAL"], description: "Sucursal donde se surtió" },
            nombre: { bsonType: "string" }
          }
        },
        medicamentos: {
          bsonType: "array",
          minItems: 1,                       // al menos un medicamento
          description: "Lista de medicamentos con su dosis - obligatorio, mínimo 1",
          items: {
            bsonType: "object",
            required: ["medicamento_id", "nombre", "dosis", "cantidad"],
            properties: {
              medicamento_id: { bsonType: "string" },
              nombre: { bsonType: "string" },
              presentacion: { bsonType: "string" },
              dosis: { bsonType: "string", minLength: 1, description: "Ej. 1 tableta cada 8 h por 7 días" },
              cantidad: { bsonType: "number", minimum: 1, description: "Cajas surtidas" }
            }
          }
        }
      }
    }
  },
  validationLevel: "strict",   // se valida en TODAS las inserciones y actualizaciones
  validationAction: "error"    // si no cumple, MongoDB rechaza la operación
});

print("Colección 'recetas' creada. Reglas de validación activas:");
const info = db.getCollectionInfos({ name: "recetas" })[0];
printjson({
  validationLevel: info.options.validationLevel,
  validationAction: info.options.validationAction,
  required: info.options.validator.$jsonSchema.required,
  medicamentos_minItems: info.options.validator.$jsonSchema.properties.medicamentos.minItems
});
