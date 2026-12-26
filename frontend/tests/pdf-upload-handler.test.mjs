import test from 'node:test';
import assert from 'node:assert/strict';
import { handlePdfUpload } from '../src/lib/pdf-upload-handler.mjs';

const auth = async () => new Response(null, { status: 204 });
const url = 'https://res.cloudinary.com/demo/raw/upload/v1/arturodev/cv/test.pdf';
function request(bytes, type = 'application/pdf', locale = 'es') {
  const form = new FormData();
  form.append('locale', locale);
  form.append('file', new File([bytes], 'cv.pdf', { type }));
  return new Request('http://localhost/api/upload-cv', { method: 'POST', headers: { Authorization: 'Bearer local-test' }, body: form });
}
test('PDF upload requires authentication before provider call', async () => {
  let called = false;
  const response = await handlePdfUpload(new Request('http://localhost/api/upload-cv', { method: 'POST' }), async () => { called = true; return url; }, auth);
  assert.equal(response.status, 401); assert.equal(called, false);
});
test('PDF upload accepts valid ES and EN signatures only', async () => {
  for (const locale of ['es', 'en']) {
    const response = await handlePdfUpload(request('%PDF-1.7\n%%EOF', 'application/pdf', locale), async () => url, auth);
    assert.equal(response.status, 200); assert.equal((await response.json()).url, url);
  }
  for (const [bytes, type] of [['<script>%%EOF', 'application/pdf'], ['%PDF-1.7\n%%EOF', 'application/x-sh']]) {
    const response = await handlePdfUpload(request(bytes, type), async () => url, auth);
    assert.notEqual(response.status, 200);
  }
});
