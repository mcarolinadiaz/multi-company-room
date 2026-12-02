// Carga los datos de prueba: 2 empresas, personas, salas, reservas y
// los 4 usuarios de prueba. Usa la clave secreta (ignora RLS): solo se
// ejecuta en la máquina de quien desarrolla, nunca en el navegador.
//
// Uso: npm run seed   (lee .env.local)

import { createClient } from '@supabase/supabase-js';

type Role = 'admin' | 'collaborator';
type Person = { name: string; area: string };
type CompanySeed = {
  name: string;
  domain: string;
  utcOffset: string; // sin horario de verano: -05:00 todo el año
  admin: Person;
  collaborator: Person;
  others: Person[];
  rooms: { name: string; capacity: number }[];
};

const COMPANIES: CompanySeed[] = [
  {
    name: 'Empresa A',
    domain: 'empresa-a.test',
    utcOffset: '-05:00',
    admin: { name: 'Ana Andrade', area: 'Dirección' },
    collaborator: { name: 'Carlos Cevallos', area: 'Tecnología' },
    others: [
      ...people('Tecnología', ['Lucía Paredes', 'Martín Salazar', 'Sofía Vega', 'Andrés Mora', 'Valeria Ríos']),
      ...people('Ventas', ['Jorge Castillo', 'Paula Ortiz', 'Diego Herrera', 'Camila Núñez', 'Tomás Aguirre']),
      ...people('Finanzas', ['Gabriela León', 'Ricardo Pinto']),
      ...people('Legal', ['Elena Cordero', 'Hugo Benítez']),
    ],
    rooms: [
      { name: 'Sala Andes', capacity: 8 },
      { name: 'Sala Pacífico', capacity: 4 },
      { name: 'Sala Amazonas', capacity: 12 },
    ],
  },
  {
    name: 'Empresa B',
    domain: 'empresa-b.test',
    utcOffset: '-05:00',
    admin: { name: 'Beatriz Bravo', area: 'Dirección' },
    collaborator: { name: 'Daniel Duarte', area: 'Operaciones' },
    others: [
      ...people('Operaciones', [
        'Mónica Torres',
        'Felipe Guzmán',
        'Natalia Rojas',
        'Sebastián Cruz',
        'Isabel Molina',
        'Pablo Andrade',
      ]),
      ...people('Comercial', ['Renata Vargas', 'Esteban Flores', 'Lorena Mejía', 'Iván Carrasco', 'Daniela Suárez']),
      ...people('RRHH', ['Patricia Lara', 'Mauricio Ponce']),
    ],
    rooms: [
      { name: 'Sala Norte', capacity: 10 },
      { name: 'Sala Sur', capacity: 6 },
    ],
  },
];

const DAY_START_HOUR = 8;
const DAY_END_HOUR = 18;
const BOOKING_PROBABILITY = 0.3;
const CANCEL_PROBABILITY = 0.1;
const MONTHS_BACK = 2;
const DAYS_AHEAD = 14;
const RANDOM_SEED = 42;
const INSERT_CHUNK = 500;
const DAY_MS = 86_400_000;

const supabase = createClient(requireEnv('NEXT_PUBLIC_SUPABASE_URL'), requireEnv('SUPABASE_SECRET_KEY'), {
  auth: { persistSession: false, autoRefreshToken: false },
});
const password = requireEnv('SEED_USER_PASSWORD');
if (password.length < 8) throw new Error('SEED_USER_PASSWORD debe tener al menos 8 caracteres');

await reset();
const random = mulberry32(RANDOM_SEED);
for (const company of COMPANIES) await seedCompany(company, random);
console.log('\nListo. Usuarios de prueba (contraseña: la de SEED_USER_PASSWORD):');
for (const { domain } of COMPANIES) console.log(`  admin@${domain}  ·  colaborador@${domain}`);

// ---------------------------------------------------------------------

async function reset(): Promise<void> {
  const companies = ok(
    await supabase
      .from('companies')
      .select('id')
      .in(
        'name',
        COMPANIES.map((c) => c.name),
      ),
    'Buscar empresas anteriores',
  );
  const ids = companies.map((c) => c.id as string);
  if (ids.length > 0) {
    // Orden inverso a las FK: reservas -> salas y personas -> empresas.
    ok(await supabase.from('bookings').delete().in('company_id', ids), 'Borrar reservas');
    ok(await supabase.from('rooms').delete().in('company_id', ids), 'Borrar salas');
    ok(await supabase.from('members').delete().in('company_id', ids), 'Borrar personas');
    ok(await supabase.from('companies').delete().in('id', ids), 'Borrar empresas');
  }

  const { data, error } = await supabase.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw new Error(`Listar cuentas: ${error.message}`);
  const domains = COMPANIES.map((c) => `@${c.domain}`);
  for (const user of data.users) {
    const email = user.email ?? '';
    if (domains.some((d) => email.endsWith(d))) {
      const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id);
      if (deleteError) throw new Error(`Borrar cuenta ${email}: ${deleteError.message}`);
    }
  }
}

async function seedCompany(seed: CompanySeed, random: () => number): Promise<void> {
  const [company] = ok(await supabase.from('companies').insert({ name: seed.name }).select('id'), 'Crear empresa');

  const adminEmail = `admin@${seed.domain}`;
  const collaboratorEmail = `colaborador@${seed.domain}`;
  const rows: { full_name: string; email: string; area: string; role: Role }[] = [
    { full_name: seed.admin.name, email: adminEmail, area: seed.admin.area, role: 'admin' },
    { full_name: seed.collaborator.name, email: collaboratorEmail, area: seed.collaborator.area, role: 'collaborator' },
    ...seed.others.map((p) => ({
      full_name: p.name,
      email: `${slug(p.name)}@${seed.domain}`,
      area: p.area,
      role: 'collaborator' as Role,
    })),
  ];
  const members = ok(
    await supabase
      .from('members')
      .insert(rows.map((r) => ({ ...r, company_id: company.id })))
      .select('id'),
    'Crear personas',
  );

  const rooms = ok(
    await supabase
      .from('rooms')
      .insert(seed.rooms.map((r) => ({ ...r, company_id: company.id })))
      .select('id'),
    'Crear salas',
  );

  // Las cuentas se crean DESPUÉS de las personas: el trigger link_auth_user las enlaza por correo.
  for (const email of [adminEmail, collaboratorEmail]) {
    const { error } = await supabase.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) throw new Error(`Crear cuenta ${email}: ${error.message}`);
  }

  const bookings = buildBookings(
    company.id as string,
    rooms.map((r) => r.id as string),
    members.map((m) => m.id as string),
    seed.utcOffset,
    random,
  );
  for (let i = 0; i < bookings.length; i += INSERT_CHUNK) {
    ok(await supabase.from('bookings').insert(bookings.slice(i, i + INSERT_CHUNK)), 'Crear reservas');
  }

  console.log(`${seed.name}: ${rows.length} personas, ${rooms.length} salas, ${bookings.length} reservas`);
}

// Recorre cada sala hora por hora, así las reservas de una sala nunca se solapan.
function buildBookings(
  companyId: string,
  roomIds: string[],
  memberIds: string[],
  utcOffset: string,
  random: () => number,
): Record<string, string>[] {
  const bookings: Record<string, string>[] = [];
  const today = new Date();
  const from = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - MONTHS_BACK, 1));
  const to = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + DAYS_AHEAD));

  for (let day = from; day <= to; day = new Date(day.getTime() + DAY_MS)) {
    const weekday = day.getUTCDay();
    if (weekday === 0 || weekday === 6) continue;
    const date = day.toISOString().slice(0, 10);

    for (const roomId of roomIds) {
      let hour = DAY_START_HOUR;
      while (hour < DAY_END_HOUR) {
        const duration = random() < 0.6 ? 1 : 2;
        if (random() < BOOKING_PROBABILITY && hour + duration <= DAY_END_HOUR) {
          const startsAt = `${date}T${pad(hour)}:00:00${utcOffset}`;
          const cancelled = random() < CANCEL_PROBABILITY;
          bookings.push({
            company_id: companyId,
            room_id: roomId,
            member_id: memberIds[Math.floor(random() * memberIds.length)],
            starts_at: startsAt,
            ends_at: `${date}T${pad(hour + duration)}:00:00${utcOffset}`,
            status: cancelled ? 'cancelled' : 'active',
            // Se canceló el día anterior a la reserva, pero nunca después de hoy.
            ...(cancelled && {
              cancelled_at: new Date(Math.min(new Date(startsAt).getTime() - DAY_MS, Date.now())).toISOString(),
            }),
          });
          hour += duration;
        } else {
          hour += 1;
        }
      }
    }
  }
  return bookings;
}

// ---------------------------------------------------------------------

function people(area: string, names: string[]): Person[] {
  return names.map((name) => ({ name, area }));
}

// "Lucía Paredes" -> "lucia.paredes"
function slug(name: string): string {
  return name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, '.');
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

// Generador pseudoaleatorio con semilla: cada ejecución produce los mismos datos.
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Falta la variable de entorno ${name} (ver .env.example)`);
  return value;
}

function ok<T>(result: { data: T | null; error: { message: string } | null }, step: string): T {
  if (result.error) throw new Error(`${step}: ${result.error.message}`);
  return result.data as T;
}
