const test = require('node:test');
const assert = require('node:assert');
const { isAllowed } = require('./only-retroducer');

test('the web app can use the API from every address it has', () => {
  for (const address of [
    'http://127.0.0.1:3000',
    'http://localhost:3000',
    'http://retroducer',
    'https://retroducer.tail1234.ts.net',
  ]) {
    assert.ok(isAllowed({ host: new URL(address).host, origin: address }), address);
  }
  assert.ok(isAllowed({ host: '127.0.0.1:3000', origin: 'http://127.0.0.1:4200' }), 'ng serve');
});

test('programs without a page, like the mouse buttons, can too', () => {
  assert.ok(isAllowed({ host: '127.0.0.1:3000' }));
});

test('other web pages cannot', () => {
  const host = '127.0.0.1:3000';
  assert.ok(!isAllowed({ host, origin: 'https://example.com' }));
  assert.ok(!isAllowed({ host, origin: 'http://127.0.0.1:8080' }));
  assert.ok(!isAllowed({ host, origin: 'null' }));
  assert.ok(!isAllowed({ host: 'example.com:3000', origin: 'http://example.com:3000' }));
  assert.ok(!isAllowed({}));
});
