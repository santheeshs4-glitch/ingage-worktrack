'use strict';
/* Leave policy: only Admin. */
const { eq, clone } = require('../lib/util');

module.exports = function policy(ctx) {
  const { P, isAdmin, deny, s } = ctx;
  if (P.pol) { if (!isAdmin) deny('Only an admin can change the leave policy.'); else if (P.pol && Array.isArray(P.pol.types) && !eq(s.pol, P.pol)) { s.pol = clone(P.pol); s.pol.checkoutReminder = s.pol.checkoutReminder === '19:30' ? '19:30' : '19:00'; ctx.changed = true; } }
};
