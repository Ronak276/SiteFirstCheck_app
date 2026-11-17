const oldUrl = 'https://jnjswgavjahizagdtbii.supabase.co';
const oldKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpuanN3Z2F2amFoaXphZ2R0YmlpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5MTUyNDc3OSwiZXhwIjoyMTA3MTAwNzc5fQ.kpgc-spJMgkVStQnGPusabqLbWhETOORdIJ_jMgjtVA';

const newUrl = 'https://ohjwchfcphvazyicnpbo.supabase.co';
const newKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9oandjaGZjcGh2YXp5aWNucGJvIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5NDgyOTgzNywiZXhwIjoyMTEwNDA1ODM3fQ.KzUciF5T_7TXV42H_CQopaJ0u5YwzcnNWAUJNLgJveU';

async function check() {
  const tables = [
    'profiles', 'jobsites', 'workers', 'company_trades', 'submissions', 
    'equipment_fleet', 'worker_attendance', 'coi_requests', 
    'support_tickets', 'support_ticket_messages', 'subcontractors'
  ];
  
  console.log('=== CHECKING ALL TABLES ===');
  for (const t of tables) {
    let oldCount = 'ERR';
    let newCount = 'ERR';
    try {
      const o = await (await fetch(`${oldUrl}/rest/v1/${t}?select=*`, { headers: { apikey: oldKey, Authorization: `Bearer ${oldKey}` } })).json();
      oldCount = Array.isArray(o) ? o.length : (o.message || 'error');
    } catch (e) { oldCount = e.message; }

    try {
      const n = await (await fetch(`${newUrl}/rest/v1/${t}?select=*`, { headers: { apikey: newKey, Authorization: `Bearer ${newKey}` } })).json();
      newCount = Array.isArray(n) ? n.length : (n.message || 'error');
    } catch (e) { newCount = e.message; }

    console.log(`Table: ${t} -> OLD DB: ${oldCount} | NEW DB: ${newCount}`);
  }
}
check();

