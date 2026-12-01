import bcrypt from "bcryptjs";
import db from "./db";
import { toISODate } from "../utils/time";

// Este script popula o banco com dados iniciais para facilitar os testes
// da equipe. Ele só insere um usuário/recurso se ainda não existir,
// então pode ser rodado mais de uma vez sem duplicar dados.
// Rodar com: npm run seed (dentro da pasta backend)

// Data de hoje deslocada em "days" dias (negativo = passado), em YYYY-MM-DD.
// As reservas de exemplo são relativas a hoje para o calendário sempre
// ter algo para mostrar na semana atual, não importa quando o seed rode.
function dateFromToday(days: number): string {
  const date = new Date();
  date.setHours(12, 0, 0, 0); // meio-dia evita problema com horário de verão
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

function seedCalendarSamples(adminEmail: string, userEmail: string) {
  const reservationCount = (db.prepare("SELECT COUNT(*) as count FROM reservations").get() as { count: number }).count;
  const blockCount = (db.prepare("SELECT COUNT(*) as count FROM maintenance_blocks").get() as { count: number }).count;
  if (reservationCount > 0 || blockCount > 0) {
    console.log("Já existem reservas ou bloqueios, nenhum exemplo de calendário foi criado.");
    return;
  }

  const idOf = (table: "users" | "resources", column: "email" | "name", value: string) =>
    (db.prepare(`SELECT id FROM ${table} WHERE ${column} = ?`).get(value) as { id: number } | undefined)?.id;

  const adminId = idOf("users", "email", adminEmail);
  const userId = idOf("users", "email", userEmail);
  const sala = idOf("resources", "name", "Sala 101");
  const lab = idOf("resources", "name", "Laboratório 01");
  const projetor = idOf("resources", "name", "Projetor 01");
  const notebook = idOf("resources", "name", "Notebook Dell 01");

  if (!adminId || !userId || !sala || !lab || !projetor || !notebook) {
    console.log("Usuários ou recursos de exemplo não encontrados, exemplos de calendário ignorados.");
    return;
  }

  const insertReservation = db.prepare(
    "INSERT INTO reservations (user_id, resource_id, date, start_time, end_time, status) VALUES (?, ?, ?, ?, ?, ?)"
  );
  const insertBlock = db.prepare(
    "INSERT INTO maintenance_blocks (resource_id, date, start_time, end_time, reason) VALUES (?, ?, ?, ?, ?)"
  );

  // Reservas do usuário comum (aparecem com "Minha reserva" para ele)
  insertReservation.run(userId, sala, dateFromToday(-2), "08:00", "10:00", "aprovada"); // passado
  insertReservation.run(userId, sala, dateFromToday(1), "08:00", "10:00", "aprovada");
  insertReservation.run(userId, sala, dateFromToday(2), "14:00", "16:00", "pendente");
  insertReservation.run(userId, lab, dateFromToday(1), "11:00", "13:00", "pendente"); // sobrepõe a do admin abaixo
  insertReservation.run(userId, projetor, dateFromToday(3), "13:00", "15:00", "aprovada");
  insertReservation.run(userId, notebook, dateFromToday(5), "09:00", "11:00", "aprovada");
  insertReservation.run(userId, sala, dateFromToday(8), "19:00", "21:00", "aprovada");

  // Reservas de OUTRA pessoa (a conta admin), para testar a visão do usuário
  // comum: ele deve ver o horário ocupado, mas sem o nome de quem reservou.
  insertReservation.run(adminId, projetor, dateFromToday(0), "10:00", "12:00", "aprovada");
  insertReservation.run(adminId, lab, dateFromToday(1), "10:00", "12:00", "aprovada");
  insertReservation.run(adminId, sala, dateFromToday(2), "09:00", "11:00", "aprovada");

  // Bloqueios de manutenção (em dias futuros, para não mudar o status do recurso)
  insertBlock.run(lab, dateFromToday(4), "08:00", "12:00", "Manutenção dos computadores");
  insertBlock.run(sala, dateFromToday(9), "14:00", "18:00", "Pintura da sala");

  console.log("Reservas e bloqueios de exemplo criados para o calendário.");
}

function seed() {
  const adminEmail = "admin@reservatech.local";
  const userEmail = "usuario@reservatech.local";

  const existingAdmin = db.prepare("SELECT id FROM users WHERE email = ?").get(adminEmail);
  if (!existingAdmin) {
    const passwordHash = bcrypt.hashSync("123456", 10);
    db.prepare(
      "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)"
    ).run("Administrador", adminEmail, passwordHash, "admin");
    console.log("Usuário admin criado: admin@reservatech.local / 123456");
  } else {
    console.log("Usuário admin já existia, nada foi alterado.");
  }

  const existingUser = db.prepare("SELECT id FROM users WHERE email = ?").get(userEmail);
  if (!existingUser) {
    const passwordHash = bcrypt.hashSync("123456", 10);
    db.prepare(
      "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)"
    ).run("Usuário Teste", userEmail, passwordHash, "user");
    console.log("Usuário comum criado: usuario@reservatech.local / 123456");
  } else {
    console.log("Usuário comum já existia, nada foi alterado.");
  }

  const resourceCount = (db.prepare("SELECT COUNT(*) as count FROM resources").get() as { count: number }).count;
  if (resourceCount === 0) {
    const insertResource = db.prepare(
      "INSERT INTO resources (name, type, location, description, status) VALUES (?, ?, ?, ?, ?)"
    );
    insertResource.run("Sala 101", "sala", "Bloco A - 1º andar", "Sala de aula com capacidade para 40 alunos", "ativo");
    insertResource.run("Laboratório 01", "laboratorio", "Bloco B - Térreo", "Laboratório de informática com 20 computadores", "ativo");
    insertResource.run("Projetor 01", "projetor", "Almoxarifado", "Projetor portátil Epson", "ativo");
    insertResource.run("Notebook Dell 01", "notebook", "Almoxarifado", "Notebook para empréstimo em sala", "ativo");
    console.log("Recursos de exemplo criados.");
  } else {
    console.log("Já existem recursos cadastrados, nada foi alterado.");
  }

  seedCalendarSamples(adminEmail, userEmail);

  console.log("\nSeed concluído.");
  console.log("ATENÇÃO: essas credenciais são apenas para ambiente local acadêmico.");
}

seed();
