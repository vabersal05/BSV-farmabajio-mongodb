// Muestra qué servidor es PRIMARY y cuáles SECONDARY.
// Ejecutar:  docker exec -it mongo2 mongosh --quiet /scripts/estado.js
// (puedes correrlo desde cualquier contenedor que esté encendido)

const st = rs.status();
print("\nReplica set: " + st.set + "    consultado desde: " + db.hello().me);
print("Hora del servidor: " + st.date.toISOString());
print("-------------------------------------------------------------------------------");
print("SERVIDOR        ESTADO        SALUD   PRIORIDAD   ELEGIDO PRIMARIO EN");
print("-------------------------------------------------------------------------------");
const conf = {};
rs.conf().members.forEach(m => { conf[m.host] = m.priority; });
st.members.forEach(m => {
  const salud = m.health === 1 ? "OK" : "CAÍDO";
  const eleccion = m.electionDate ? m.electionDate.toISOString() : "";
  print(
    m.name.padEnd(16) + m.stateStr.padEnd(14) + salud.padEnd(8) +
    String(conf[m.name]).padEnd(12) + eleccion
  );
});
print("-------------------------------------------------------------------------------\n");
