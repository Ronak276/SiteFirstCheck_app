const oldUrl = 'https://jnjswgavjahizagdtbii.supabase.co';
const oldKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpuanN3Z2F2amFoaXphZ2R0YmlpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5MTUyNDc3OSwiZXhwIjoyMTA3MTAwNzc5fQ.kpgc-spJMgkVStQnGPusabqLbWhETOORdIJ_jMgjtVA';

const newUrl = 'https://ohjwchfcphvazyicnpbo.supabase.co';
const newKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9oandjaGZjcGh2YXp5aWNucGJvIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5NDgyOTgzNywiZXhwIjoyMTEwNDA1ODM3fQ.KzUciF5T_7TXV42H_CQopaJ0u5YwzcnNWAUJNLgJveU';

async function migrateEverything() {
  console.log('=== 1. FETCHING PROFILES FROM OLD DB ===');
  const profRes = await fetch(`${oldUrl}/rest/v1/profiles?select=*`, {
    headers: { apikey: oldKey, Authorization: `Bearer ${oldKey}` }
  });
  const oldProfiles = await profRes.json();
  console.log(`Found ${oldProfiles.length} profiles:`);
  oldProfiles.forEach(p => console.log(` - ${p.email} (${p.full_name}, role: ${p.role})`));

  console.log('\n=== 2. CREATING ALL AUTH USERS IN NEW DB ===');
  for (const p of oldProfiles) {
    const userPayload = {
      id: p.id,
      email: p.email,
      email_confirm: true,
      user_metadata: {
        full_name: p.full_name,
        company_name: p.company_name,
        role: p.role,
        phone: p.phone
      },
      password: 'ChangeMe123!' // user can login with ChangeMe123! or reset password
    };

    const res = await fetch(`${newUrl}/auth/v1/admin/users`, {
      method: 'POST',
      headers: {
        apikey: newKey,
        Authorization: `Bearer ${newKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(userPayload)
    });
    const resData = await res.json();
    if (res.ok) {
      console.log(`[USER CREATED] ${p.email}`);
    } else {
      console.log(`[USER INFO] ${p.email}: ${resData.msg || resData.message || 'Already exists'}`);
    }
  }

  console.log('\n=== 3. SYNCING ALL 5 PROFILES DATA ===');
  const profInsert = await fetch(`${newUrl}/rest/v1/profiles`, {
    method: 'POST',
    headers: {
      apikey: newKey,
      Authorization: `Bearer ${newKey}`,
      'Content-Type': 'application/json',
      'Prefer': 'resolution=merge-duplicates'
    },
    body: JSON.stringify(oldProfiles)
  });
  console.log('Profiles sync status:', profInsert.status, await profInsert.text());

  console.log('\n=== 4. SYNCING ALL JOBSITES ===');
  const jobRes = await fetch(`${oldUrl}/rest/v1/jobsites?select=*`, {
    headers: { apikey: oldKey, Authorization: `Bearer ${oldKey}` }
  });
  const oldJobsites = await jobRes.json();
  const jobInsert = await fetch(`${newUrl}/rest/v1/jobsites`, {
    method: 'POST',
    headers: {
      apikey: newKey,
      Authorization: `Bearer ${newKey}`,
      'Content-Type': 'application/json',
      'Prefer': 'resolution=merge-duplicates'
    },
    body: JSON.stringify(oldJobsites)
  });
  console.log('Jobsites sync status:', jobInsert.status, await jobInsert.text());

  console.log('\n=== 5. SYNCING SUPPORT TICKETS ===');
  const ticketRes = await fetch(`${oldUrl}/rest/v1/support_tickets?select=*`, {
    headers: { apikey: oldKey, Authorization: `Bearer ${oldKey}` }
  });
  const oldTickets = await ticketRes.json();
  const ticketInsert = await fetch(`${newUrl}/rest/v1/support_tickets`, {
    method: 'POST',
    headers: {
      apikey: newKey,
      Authorization: `Bearer ${newKey}`,
      'Content-Type': 'application/json',
      'Prefer': 'resolution=merge-duplicates'
    },
    body: JSON.stringify(oldTickets)
  });
  console.log('Support tickets sync status:', ticketInsert.status, await ticketInsert.text());

  console.log('\n=== 6. SYNCING SUPPORT TICKET MESSAGES ===');
  const msgRes = await fetch(`${oldUrl}/rest/v1/support_ticket_messages?select=*`, {
    headers: { apikey: oldKey, Authorization: `Bearer ${oldKey}` }
  });
  const oldMsgs = await msgRes.json();
  const msgInsert = await fetch(`${newUrl}/rest/v1/support_ticket_messages`, {
    method: 'POST',
    headers: {
      apikey: newKey,
      Authorization: `Bearer ${newKey}`,
      'Content-Type': 'application/json',
      'Prefer': 'resolution=merge-duplicates'
    },
    body: JSON.stringify(oldMsgs)
  });
  console.log('Support ticket messages sync status:', msgInsert.status, await msgInsert.text());
}

migrateEverything();

