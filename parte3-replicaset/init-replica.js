// Parte III.1 - Inicia el replica set rsFarma con los 3 servidores.
// Ejecutar UNA sola vez:  docker exec -it mongo1 mongosh --quiet /scripts/init-replica.js

try {
  const r = rs.initiate({
    _id: "rsFarma",
    members: [
      { _id: 0, host: "mongo1:27017" },
      { _id: 1, host: "mongo2:27017" },
      { _id: 2, host: "mongo3:27017" }
    ]
  });
  printjson(r);
} catch (e) {
  print("Aviso: " + e.message + "  (si dice 'already initialized', ya estaba creado)");
}

// Espera a que haya un primario elegido
print("Esperando la elección del primario...");
for (let i = 0; i < 60; i++) {
  const st = rs.status();
  if (st.members && st.members.some(m => m.stateStr === "PRIMARY")) break;
  sleep(1000);
}
load("/scripts/estado.js");
