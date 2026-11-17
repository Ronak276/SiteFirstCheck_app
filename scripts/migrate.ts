// Native fetch based migration script (Zero external dependencies, safe read-only from old DB)

const oldUrl = 'https://jnjswgavjahizagdtbii.supabase.co'
const oldServiceRoleKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpuanN3Z2F2amFoaXphZ2R0YmlpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5MTUyNDc3OSwiZXhwIjoyMTA3MTAwNzc5fQ.kpgc-spJMgkVStQnGPusabqLbWhETOORdIJ_jMgjtVA'

const newUrl = 'https://ohjwchfcphvazyicnpbo.supabase.co'
const newServiceRoleKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9oandjaGZjcGh2YXp5aWNucGJvIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5NDgyOTgzNywiZXhwIjoyMTEwNDA1ODM3fQ.KzUciF5T_7TXV42H_CQopaJ0u5YwzcnNWAUJNLgJveU'

const tables = [
  'company_trades',
  'jobsites',
  'workers',
  'worker_attendance',
  'equipment_fleet',
  'coi_requests',
  'support_tickets',
  'support_ticket_messages',
  'submissions',
  'subcontractors'
]

async function queryOld(table: string) {
  const res = await fetch(`${oldUrl}/rest/v1/${table}?select=*`, {
    headers: {
      apikey: oldServiceRoleKey,
      Authorization: `Bearer ${oldServiceRoleKey}`
    }
  })
  if (!res.ok) {
    const text = await res.text()
    return { error: `${res.status} ${text}`, data: null }
  }
  const data = await res.json()
  return { error: null, data }
}

async function getOldUsers() {
  const res = await fetch(`${oldUrl}/auth/v1/admin/users`, {
    headers: {
      apikey: oldServiceRoleKey,
      Authorization: `Bearer ${oldServiceRoleKey}`
    }
  })
  if (!res.ok) {
    const text = await res.text()
    return { error: `${res.status} ${text}`, users: [] }
  }
  const data = await res.json()
  return { error: null, users: data.users || [] }
}

async function insertNew(table: string, rows: any[]) {
  if (!rows || rows.length === 0) return { ok: true, count: 0 }
  const res = await fetch(`${newUrl}/rest/v1/${table}`, {
    method: 'POST',
    headers: {
      apikey: newServiceRoleKey,
      Authorization: `Bearer ${newServiceRoleKey}`,
      'Content-Type': 'application/json',
      'Prefer': 'resolution=merge-duplicates'
    },
    body: JSON.stringify(rows)
  })
  if (!res.ok) {
    const text = await res.text()
    return { ok: false, error: `${res.status} ${text}` }
  }
  return { ok: true, count: rows.length }
}

async function run() {
  console.log('=== STEP 1: READING FROM OLD DATABASE (READ-ONLY, NO DELETION) ===')
  
  // 1. Fetch Users
  const { error: userErr, users } = await getOldUsers()
  if (userErr) {
    console.error('Error fetching old users:', userErr)
  } else {
    console.log(`Found ${users.length} users in old database:`)
    users.forEach((u: any) => console.log(`  - ${u.email} (${u.id})`))
  }

  // 2. Fetch Profiles
  const { data: profiles, error: profErr } = await queryOld('profiles')
  console.log(`Profiles: ${profiles?.length || 0} rows (error: ${profErr || 'none'})`)

  // 3. Migrate Users to New DB
  if (users && users.length > 0) {
    console.log('\n=== STEP 2: COPYING USERS TO NEW DATABASE ===')
    for (const u of users) {
      try {
        const createRes = await fetch(`${newUrl}/auth/v1/admin/users`, {
          method: 'POST',
          headers: {
            apikey: newServiceRoleKey,
            Authorization: `Bearer ${newServiceRoleKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            id: u.id,
            email: u.email,
            email_confirm: true,
            user_metadata: u.user_metadata,
            password: 'ChangeMe123!'
          })
        })
        const resJson = await createRes.json()
        if (createRes.ok) {
          console.log(`  [OK] Migrated user: ${u.email}`)
        } else {
          console.log(`  [INFO] User ${u.email}: ${resJson.msg || resJson.message || JSON.stringify(resJson)}`)
        }
      } catch (e: any) {
        console.error(`  [ERR] Failed for user ${u.email}:`, e.message)
      }
    }
  }

  // 4. Migrate Profiles
  if (profiles && profiles.length > 0) {
    console.log('\n=== STEP 3: COPYING PROFILES TO NEW DATABASE ===')
    const res = await insertNew('profiles', profiles)
    console.log(`Profiles insert result:`, res)
  }

  // 5. Migrate other tables
  console.log('\n=== STEP 4: COPYING DATA TABLES TO NEW DATABASE ===')
  for (const table of tables) {
    const { data, error } = await queryOld(table)
    if (error) {
      console.log(`[SKIP] Table ${table}: ${error}`)
      continue
    }
    if (!data || data.length === 0) {
      console.log(`[EMPTY] Table ${table}: 0 rows`)
      continue
    }

    console.log(`[READ] Table ${table}: Found ${data.length} rows to copy...`)
    const insertRes = await insertNew(table, data)
    console.log(`[WRITE] Table ${table}:`, insertRes)
  }

  console.log('\n=== MIGRATION COMPLETE! OLD DATABASE IS UNTOUCHED. ===')
}

run()
