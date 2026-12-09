const test = require('node:test');
const assert = require('node:assert/strict');
const { appUrl, assertAppUrl } = require('../src/helpers/appUrl');

function con(env, fn) {
  const antes = { APP_URL: process.env.APP_URL, NODE_ENV: process.env.NODE_ENV };
  Object.assign(process.env, env);
  for (const [k, v] of Object.entries(env)) if (v === undefined) delete process.env[k];
  try {
    return fn();
  } finally {
    for (const [k, v] of Object.entries(antes)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

test('the portal address comes from APP_URL, without a trailing slash', () => {
  con({ APP_URL: 'https://dual.example.org/', NODE_ENV: 'production' }, () => assert.equal(appUrl(), 'https://dual.example.org'));
});

test('development falls back to the dev server; production has none', () => {
  con({ APP_URL: undefined, NODE_ENV: 'development' }, () => assert.equal(appUrl(), 'http://localhost:3000'));
  con({ APP_URL: undefined, NODE_ENV: 'production' }, () => assert.equal(appUrl(), null));
});

test('production refuses to start without a valid APP_URL', () => {
  con({ APP_URL: undefined, NODE_ENV: 'production' }, () => assert.throws(assertAppUrl, /APP_URL es obligatoria/));
  con({ APP_URL: 'dual.example.org', NODE_ENV: 'production' }, () => assert.throws(assertAppUrl));
  con({ APP_URL: 'https://dual.example.org', NODE_ENV: 'production' }, () => assert.doesNotThrow(assertAppUrl));
  con({ APP_URL: undefined, NODE_ENV: 'development' }, () => assert.doesNotThrow(assertAppUrl));
});
