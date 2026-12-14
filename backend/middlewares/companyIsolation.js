/**
 * companyIsolation.js
 * 
 * Middleware that injects a `companyFilter` object into every request.
 * Controllers use `req.companyFilter` in their MongoDB queries to automatically
 * scope results to the logged-in user's company (branchId from HCM).
 *
 * - super_admin: sees ALL companies — companyFilter is empty {}
 * - admin / instructor / employee: sees ONLY their own company
 */
const companyIsolation = (req, res, next) => {
  if (!req.user) {
    // For routes using softAuth, unauthenticated users are allowed.
    // We set a guest companyFilter so controllers know they don't have a company.
    req.companyFilter = { isGlobal: true };
    req.isSuperAdmin = false;
    return next();
  }

  const { role, companyId } = req.user;

  // SuperAdmins have a global view — no company filter applied
  if (role === 'super_admin') {
    req.companyFilter = {};
    req.isSuperAdmin = true;
  } else {
    // All other roles are scoped to their own company
    if (!companyId) {
      req.companyFilter = { $or: [{ isGlobal: true }, { companyId: null }, { companyId: { $exists: false } }] };
      req.isSuperAdmin = false;
    } else {
      req.companyFilter = { companyId };
      req.isSuperAdmin = false;
    }
  }

  next();
};

module.exports = companyIsolation;
