// Document types (migration 025): a read-only list for staff (Configuración ›
// Documentos and the Plantillas page).
const { Router } = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');
const svc = require('../services/tiposDocumento');

const router = Router();

router.get('/tipos-documento', requireAuth, requireRole('ADMINISTRADOR', 'COORDINADOR'), asyncHandler(svc.list));

module.exports = router;
