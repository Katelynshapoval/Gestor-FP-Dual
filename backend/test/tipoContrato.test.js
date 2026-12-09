const test = require('node:test');
const assert = require('node:assert/strict');
const { tipoMostrado, validarOtro, MAX_OTRO } = require('../src/helpers/tipoContrato');

test('«Otro» needs the text of which contract it is; other types drop it', () => {
  assert.match(validarOtro('OTRO', '  ').error, /Indica qué tipo de contrato/);
  assert.match(validarOtro('OTRO', 'x'.repeat(MAX_OTRO + 1)).error, /como máximo/);
  assert.match(validarOtro('OTRO', 'Contrato <b>').error, /no permitidos/);
  assert.deepEqual(validarOtro('OTRO', '  Contrato   en prácticas '), { otro: 'Contrato en prácticas' });
  assert.deepEqual(validarOtro('BECA', 'lo que sea'), { otro: null });
});

test('what the screens show', () => {
  assert.equal(tipoMostrado('OTRO', 'Otro', 'Contrato en prácticas'), 'Otro: Contrato en prácticas');
  assert.equal(tipoMostrado('OTRO', 'Otro', null), 'Otro');
  assert.equal(tipoMostrado('BECA', 'Beca', 'ignorado'), 'Beca');
});
