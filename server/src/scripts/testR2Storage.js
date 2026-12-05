import 'dotenv/config';
import {
  buildPrescriptionKey,
  putPrescriptionObject,
  prescriptionObjectExists,
  createPrescriptionViewLink,
  deletePrescriptionObject,
} from '../services/r2Storage.js';

const key = buildPrescriptionKey('stage4-test-user', '.txt');
const content = Buffer.from('Stage 4 storage test');

try {
  await putPrescriptionObject({ key, buffer: content, mimeType: 'text/plain' });
  console.log('1. Upload OK');

  console.log('2. Exists after upload:', await prescriptionObjectExists(key));

  const link = await createPrescriptionViewLink(key, 'test.txt');
  const res = await fetch(link);
  const body = await res.text();
  console.log('3. Link status:', res.status, '| body matches:', body === content.toString());
  // The link itself is not printed, because it grants access while valid.

  await deletePrescriptionObject(key);
  console.log('4. Delete OK');

  console.log('5. Exists after delete:', await prescriptionObjectExists(key));
} catch (err) {
  console.error('Stage 4 test failed:', err.name, '-', err.message);
  process.exitCode = 1;
}