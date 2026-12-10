const { Router } = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const { signupRateLimit } = require('../middleware/loginRateLimit');
const asyncHandler = require('../middleware/asyncHandler');
const svc = require('../services/solicitudesEmpresaService');
const cambios = require('../services/solicitudEmpresaCambiosService');
const ofertas = require('../services/solicitudEmpresaOfertasService');
const baja = require('../services/bajaService').handlers('SOLICITUD_EMPRESA');

const router = Router();

// Public: submit new company application
router.post('/solicitudes/empresa', signupRateLimit, asyncHandler(svc.create));

// Empresa: re-apply for the active convocatoria
router.post('/solicitudes/empresa/reapply', requireAuth, requireRole('EMPRESA'), asyncHandler(svc.reapply));

// Empresa: view own active application
router.get('/solicitudes/empresa/mia', requireAuth, requireRole('EMPRESA'), asyncHandler(svc.getMia));

// Admin / Coordinador: full normalised list
router.get('/solicitudes/empresa/todas', requireAuth, requireRole('ADMINISTRADOR', 'COORDINADOR'), asyncHandler(svc.getTodas));

// Admin / Coordinador: standard list with filters
router.get('/solicitudes/empresa', requireAuth, requireRole('ADMINISTRADOR', 'COORDINADOR'), asyncHandler(svc.getAll));

// Detail (admin, coordinador, and the owning empresa)
router.get('/solicitudes/empresa/:id', requireAuth, requireRole('ADMINISTRADOR', 'COORDINADOR', 'EMPRESA'), asyncHandler(svc.getById));
router.get('/solicitudes/empresa/:id/especialidades', requireAuth, requireRole('ADMINISTRADOR', 'COORDINADOR', 'EMPRESA'), asyncHandler(svc.getEspecialidades));
router.post('/solicitudes/empresa/:id/convenio/sustituir', requireAuth, requireRole('ADMINISTRADOR', 'COORDINADOR'), asyncHandler(svc.sustituirConvenio));
router.post('/solicitudes/empresa/:id/especialidades', requireAuth, requireRole('ADMINISTRADOR', 'COORDINADOR', 'EMPRESA'), asyncHandler(ofertas.addEspecialidad));
router.put('/solicitudes/empresa/:id/especialidades/:idOferta/cantidad', requireAuth, requireRole('ADMINISTRADOR', 'COORDINADOR', 'EMPRESA'), asyncHandler(ofertas.updateCupoEspecialidad));
router.get('/solicitudes/empresa/:id/documentos', requireAuth, requireRole('ADMINISTRADOR', 'COORDINADOR', 'EMPRESA'), asyncHandler(svc.getDocumentos));
router.get('/solicitudes/empresa/:id/datos', requireAuth, requireRole('ADMINISTRADOR', 'COORDINADOR', 'EMPRESA'), asyncHandler(cambios.getDatos));
router.put('/solicitudes/empresa/:id/datos', requireAuth, requireRole('ADMINISTRADOR', 'COORDINADOR'), asyncHandler(cambios.putDatos));
router.get('/solicitudes/empresa/:id/cambios', requireAuth, requireRole('ADMINISTRADOR', 'COORDINADOR', 'EMPRESA'), asyncHandler(cambios.getCambio));
router.post('/solicitudes/empresa/:id/cambios', requireAuth, requireRole('EMPRESA'), asyncHandler(cambios.upsertCambio));
router.post('/solicitudes/empresa/:id/ampliacion', requireAuth, requireRole('EMPRESA'), asyncHandler(cambios.pedirAmpliacion));
router.post('/solicitudes/empresa/:id/cambios/:idCambio/aprobar', requireAuth, requireRole('ADMINISTRADOR', 'COORDINADOR'), asyncHandler(cambios.aprobarCambio));
router.post('/solicitudes/empresa/:id/cambios/:idCambio/rechazar', requireAuth, requireRole('ADMINISTRADOR', 'COORDINADOR'), asyncHandler(cambios.rechazarCambio));

// Validate / reject application
router.post('/solicitudes/empresa/:id/validar', requireAuth, requireRole('ADMINISTRADOR', 'COORDINADOR'), asyncHandler(svc.validar));
router.post('/solicitudes/empresa/:id/rechazar', requireAuth, requireRole('ADMINISTRADOR', 'COORDINADOR'), asyncHandler(svc.rechazar));
router.post('/solicitudes/empresa/:id/reabrir', requireAuth, requireRole('ADMINISTRADOR', 'COORDINADOR'), asyncHandler(svc.reabrir));

// Dar de baja / reactivar (Administración only, Phase 5)
router.get('/solicitudes/empresa/:id/baja', requireAuth, requireRole('ADMINISTRADOR'), asyncHandler(baja.preview));
router.post('/solicitudes/empresa/:id/baja', requireAuth, requireRole('ADMINISTRADOR'), asyncHandler(baja.baja));
router.post('/solicitudes/empresa/:id/reactivar', requireAuth, requireRole('ADMINISTRADOR'), asyncHandler(baja.reactivar));

module.exports = router;
