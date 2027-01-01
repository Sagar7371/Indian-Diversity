import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shouldRedirectHomeOnReload } from '../src/utils/refreshNavigation.js';

test('refreshing a state detail link keeps the profile open', () => {
  for (const pathname of ['/state/Uttar%20Pradesh', '/state/Uttar%20Pradesh/', '/state/Bihar', '/state/Tamil%20Nadu', '/STATE/Uttar%20Pradesh']) {
    assert.equal(shouldRedirectHomeOnReload('reload', pathname), false, pathname);
  }
});

test('ordinary navigation and the existing home-on-refresh behavior are preserved', () => {
  assert.equal(shouldRedirectHomeOnReload('reload', '/'), false);
  assert.equal(shouldRedirectHomeOnReload('reload', '/travel-guide'), true);
  assert.equal(shouldRedirectHomeOnReload('reload', '/state/'), true);
  assert.equal(shouldRedirectHomeOnReload('navigate', '/museum'), false);
  assert.equal(shouldRedirectHomeOnReload('back_forward', '/museum'), false);
  assert.equal(shouldRedirectHomeOnReload(undefined, '/state/Uttar%20Pradesh'), false);
});
