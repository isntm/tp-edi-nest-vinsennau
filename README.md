🐾 Trabajo Final – NEST (Clínica Veterinaria)

API REST hecha con NestJS para manejar dueños, mascotas, turnos y tratamientos de una clínica veterinaria.
Todo se guarda en archivos JSON, sin base de datos.

Cómo correrlo
npm install
npm run start:dev


Abre http://localhost:3000 en Postman o el navegador.

🔹 Endpoints
Dueños

GET /duenios → lista

POST /duenios → crea

{ "nombre": "Santi", "telefono": "2494000000" }

Mascotas

GET /mascotas → lista

POST /mascotas

{ "nombre": "Firulais", "especie": "perro", "duenioId": 1 }

Turnos

GET /turnos → lista

POST /turnos

{ "mascotaId": 1, "fechaISO": "2099-12-01", "motivo": "Control" }

Tratamientos

GET /tratamientos/mascota/:id → historial médico

POST /tratamientos

{ "mascotaId": 1, "descripcion": "Vacuna", "fechaISO": "2099-12-02" }

Chequeos anuales

GET /chequeos/pendientes → muestra dueños y mascotas que necesitan control o vacuna.