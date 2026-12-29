'use strict';
/* what to do about the usual connection problems, without printing the address or password */
function why(e) {
  const m = [e.message, e.code, ...(e.errors || []).map(x => x.message)].filter(Boolean).join(' ') || String(e);
  if (/28P01|28000|password authentication|SASL/i.test(m)) return 'The database password is not accepted. Check it (or set a new one) in Supabase > Database Settings, then run  npm run connect:supabase';
  if (/tenant|user not found/i.test(m)) return 'Supabase does not know this project. Copy the address again from Connect > Transaction pooler, and check that the project is not paused.';
  if (/ENOTFOUND|EAI_AGAIN|ENETUNREACH|EHOSTUNREACH/i.test(m)) return 'The database address was not found. Use the Transaction pooler address from Supabase > Connect (the direct address does not work on many networks), and check the internet connection.';
  if (/timeout|timed out|ETIMEDOUT|ECONN|terminated|SSL|TLS/i.test(m)) return 'The database did not answer. Check the internet connection, and in Supabase that the project is not paused.';
  return String(e.message || e).replace(/postgres(ql)?:\/\/\S*/g, 'postgres://…');
}

module.exports = { why };
