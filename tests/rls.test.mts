// Pruebas de seguridad contra el proyecto de Supabase real.
// Cada prueba inicia sesión como un usuario del seed (clave pública, igual que
// la app) y comprueba qué puede ver y hacer. La clave secreta se usa solo para
// preparar referencias y limpiar lo que las pruebas crean.
//
// Requiere haber corrido `npm run seed`. Uso: npm test

import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
// Las reservas de prueba van en 2030, lejos de las del seed. El día se sortea
// para que una corrida interrumpida no choque con la siguiente.
const TEST_YEAR_START = '2030-01-01';
const BASE_MS = Date.UTC(2030, 0, 7, 13) + Math.floor(Math.random() * 300) * DAY_MS;
const TEST_ROOM_PREFIX = 'Sala Prueba RLS';
const EXCLUSION_VIOLATION = '23P01';

const url = requireEnv('NEXT_PUBLIC_SUPABASE_URL');
const publishableKey = requireEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY');
const password = requireEnv('SEED_USER_PASSWORD');
const noSession = { auth: { persistSession: false, autoRefreshToken: false } };
const service = createClient(url, requireEnv('SUPABASE_SECRET_KEY'), noSession);

type Company = { id: string; roomId: string; admin: SupabaseClient; collaborator: SupabaseClient };
let A: Company;
let B: Company;
let collaboratorAMemberId: string;

before(async () => {
  await cleanUp();
  A = await loadCompany('Empresa A', 'empresa-a.test');
  B = await loadCompany('Empresa B', 'empresa-b.test');
  const { data } = await service.from('members').select('id').eq('email', 'colaborador@empresa-a.test').single();
  collaboratorAMemberId = data!.id;
});

after(cleanUp);

describe('Aislamiento entre empresas', () => {
  for (const table of ['members', 'rooms', 'bookings'] as const) {
    test(`cada admin ve solo filas de su empresa en ${table}`, async () => {
      for (const company of [A, B]) {
        const { data, error } = await company.admin.from(table).select('company_id');
        assert.equal(error, null);
        assert.ok(data!.length > 0, 'el seed debería haber cargado filas');
        assert.ok(data!.every((row) => row.company_id === company.id));
      }
    });
  }

  test('cada admin ve solo su empresa en companies', async () => {
    const { data } = await A.admin.from('companies').select('id');
    assert.deepEqual(
      data!.map((c) => c.id),
      [A.id],
    );
  });

  test('sin sesión no se puede leer nada', async () => {
    const anonymous = createClient(url, publishableKey, noSession);
    for (const table of ['companies', 'members', 'rooms', 'bookings']) {
      const { data, error } = await anonymous.from(table).select('*');
      assert.ok(error !== null || data!.length === 0, `anon leyó ${table}`);
    }
  });
});

describe('Escritura sobre otra empresa', () => {
  test('un colaborador no puede reservar una sala de otra empresa', async () => {
    const { error } = await A.collaborator.from('bookings').insert({ room_id: B.roomId, ...slot(0) });
    assert.notEqual(error, null);
  });

  test('un admin no puede modificar una sala de otra empresa', async () => {
    const { data, error } = await A.admin.from('rooms').update({ capacity: 99 }).eq('id', B.roomId).select();
    assert.equal(error, null);
    assert.equal(data!.length, 0);
    const { data: room } = await service.from('rooms').select('capacity').eq('id', B.roomId).single();
    assert.notEqual(room!.capacity, 99);
  });

  test('un admin no puede crear una sala indicando otra empresa', async () => {
    const { error } = await A.admin
      .from('rooms')
      .insert({ company_id: B.id, name: `${TEST_ROOM_PREFIX} intrusa`, capacity: 3 });
    assert.notEqual(error, null);
  });

  test('un admin no puede cancelar una reserva de otra empresa', async () => {
    const { data: target } = await service
      .from('bookings')
      .select('id')
      .eq('company_id', B.id)
      .eq('status', 'active')
      .limit(1)
      .single();
    const { data } = await A.admin.from('bookings').update({ status: 'cancelled' }).eq('id', target!.id).select();
    assert.equal(data?.length ?? 0, 0);
    const { data: unchanged } = await service.from('bookings').select('status').eq('id', target!.id).single();
    assert.equal(unchanged!.status, 'active');
  });
});

describe('Roles', () => {
  test('el colaborador solo se ve a sí mismo en members', async () => {
    const { data } = await A.collaborator.from('members').select('email');
    assert.deepEqual(
      data!.map((m) => m.email),
      ['colaborador@empresa-a.test'],
    );
  });

  test('el colaborador solo ve sus propias reservas', async () => {
    const { data } = await A.collaborator.from('bookings').select('member_id');
    assert.ok(data!.every((b) => b.member_id === collaboratorAMemberId));
  });

  test('el admin crea salas en su empresa; el colaborador no', async () => {
    const created = await A.admin
      .from('rooms')
      .insert({ name: `${TEST_ROOM_PREFIX} admin`, capacity: 4 })
      .select('company_id')
      .single();
    assert.equal(created.error, null);
    assert.equal(created.data!.company_id, A.id);

    const denied = await A.collaborator.from('rooms').insert({ name: `${TEST_ROOM_PREFIX} colab`, capacity: 4 });
    assert.notEqual(denied.error, null);
  });

  test('el colaborador no puede pedir el reporte ni cargar usuarios', async () => {
    const report = await A.collaborator.rpc('occupancy_report');
    assert.notEqual(report.error, null);
    const upload = await A.collaborator.rpc('import_members', {
      p_rows: [{ nombre: 'X', correo: 'x@empresa-a.test', area: 'Ventas' }],
    });
    assert.notEqual(upload.error, null);
  });
});

describe('Reservas con historia', () => {
  test('crear, modificar y cancelar; la cancelada queda con fecha', async () => {
    const created = await A.collaborator
      .from('bookings')
      .insert({ room_id: A.roomId, ...slot(10) })
      .select()
      .single();
    assert.equal(created.error, null);
    assert.equal(created.data!.company_id, A.id);
    assert.equal(created.data!.member_id, collaboratorAMemberId);
    const id = created.data!.id;

    const moved = await A.collaborator.from('bookings').update(slot(11)).eq('id', id).select().single();
    assert.equal(moved.error, null);

    const cancelled = await A.collaborator
      .from('bookings')
      .update({ status: 'cancelled' })
      .eq('id', id)
      .select()
      .single();
    assert.equal(cancelled.error, null);
    assert.equal(cancelled.data!.status, 'cancelled');
    assert.ok(cancelled.data!.cancelled_at, 'debe guardar la fecha de cancelación');

    const reactivated = await A.collaborator.from('bookings').update({ status: 'active' }).eq('id', id);
    assert.notEqual(reactivated.error, null);
  });

  test('nadie puede borrar reservas', async () => {
    const { data: target } = await service.from('bookings').select('id').eq('company_id', A.id).limit(1).single();
    const { error } = await A.admin.from('bookings').delete().eq('id', target!.id);
    assert.notEqual(error, null);
  });
});

describe('Sin conflictos de horario', () => {
  test('rechaza una reserva solapada y acepta una contigua', async () => {
    const first = await A.admin.from('bookings').insert({ room_id: A.roomId, ...slot(20, 2) });
    assert.equal(first.error, null);

    const overlapping = await A.admin.from('bookings').insert({ room_id: A.roomId, ...slot(21) });
    assert.equal(overlapping.error?.code, EXCLUSION_VIOLATION);

    const adjacent = await A.admin.from('bookings').insert({ room_id: A.roomId, ...slot(22) });
    assert.equal(adjacent.error, null);
  });

  test('de dos solicitudes simultáneas por el mismo horario, entra solo una', async () => {
    const results = await Promise.all([
      A.admin.from('bookings').insert({ room_id: A.roomId, ...slot(30) }),
      A.collaborator.from('bookings').insert({ room_id: A.roomId, ...slot(30) }),
    ]);
    const succeeded = results.filter((r) => r.error === null);
    const rejected = results.filter((r) => r.error?.code === EXCLUSION_VIOLATION);
    assert.equal(succeeded.length, 1);
    assert.equal(rejected.length, 1);
  });
});

describe('Carga CSV atómica', () => {
  test('si una fila tiene errores, informa la fila y no guarda ninguna', async () => {
    const before = await countMembers(A.id);
    const { data, error } = await A.admin.rpc('import_members', {
      p_rows: [
        { nombre: 'Persona Válida', correo: `valida.${Date.now()}@empresa-a.test`, area: 'Ventas' },
        { nombre: 'Persona Inválida', correo: 'no-es-un-correo', area: 'Ventas' },
      ],
    });
    assert.equal(error, null);
    assert.equal(data.ok, false);
    assert.deepEqual(
      data.errors.map((e: { row: number }) => e.row),
      [2],
    );
    assert.equal(await countMembers(A.id), before);
  });
});

describe('Reporte con umbral', () => {
  test('ningún área con menos de 5 personas aparece con su nombre', async () => {
    for (const company of [A, B]) {
      const { data, error } = await company.admin.rpc('occupancy_report');
      assert.equal(error, null);
      assert.ok(data.length > 0);
      for (const row of data) {
        if (!row.is_grouped) assert.ok(row.people >= 5, `${row.area} tiene ${row.people} personas`);
      }
    }
  });

  test('el reporte de una empresa no incluye áreas de la otra', async () => {
    const { data } = await A.admin.rpc('occupancy_report');
    const areas = new Set(data.map((row: { area: string }) => row.area));
    assert.ok(!areas.has('Operaciones') && !areas.has('Comercial'));
  });
});

// ---------------------------------------------------------------------

async function loadCompany(name: string, domain: string): Promise<Company> {
  const { data: company } = await service.from('companies').select('id').eq('name', name).single();
  assert.ok(company, `No existe "${name}": corré npm run seed`);
  const { data: room } = await service
    .from('rooms')
    .select('id')
    .eq('company_id', company.id)
    .not('name', 'like', `${TEST_ROOM_PREFIX}%`)
    .order('name')
    .limit(1)
    .single();
  return {
    id: company.id,
    roomId: room!.id,
    admin: await signIn(`admin@${domain}`),
    collaborator: await signIn(`colaborador@${domain}`),
  };
}

async function signIn(email: string): Promise<SupabaseClient> {
  const client = createClient(url, publishableKey, noSession);
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`No se pudo iniciar sesión como ${email}: ${error.message}`);
  return client;
}

async function countMembers(companyId: string): Promise<number> {
  const { count } = await service
    .from('members')
    .select('id', { count: 'exact', head: true })
    .eq('company_id', companyId);
  return count ?? 0;
}

async function cleanUp(): Promise<void> {
  await service.from('bookings').delete().gte('starts_at', TEST_YEAR_START);
  await service.from('rooms').delete().like('name', `${TEST_ROOM_PREFIX}%`);
}

function slot(hourOffset: number, hours = 1): { starts_at: string; ends_at: string } {
  const start = BASE_MS + hourOffset * HOUR_MS;
  return { starts_at: new Date(start).toISOString(), ends_at: new Date(start + hours * HOUR_MS).toISOString() };
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Falta la variable de entorno ${name} (ver .env.example)`);
  return value;
}
