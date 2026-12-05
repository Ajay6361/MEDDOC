import { useMemo, useRef, useState } from 'react';
import { Plus, Trash2, CheckCircle2, AlertTriangle, Upload } from 'lucide-react';
import { adminApi } from '../../api/endpoints.js';
import { rupees } from '../../utils/format.js';

// Column order for pasted rows. Copy from a spreadsheet or type with | or commas.
const COLUMNS = 'Medicine | Brand | Category | Pack | Batch | Expiry (MM/YYYY) | Quantity | MRP | Price | Prescription (yes/no)';
const SAMPLE = [
  'MOOV OINT | REC | diabetes-care | 30GM | A1996 | 05/2028 | 3 | 180 | 134 | no',
  'PREGALIN M 75CAPS | TOR | medicines | 15S | CUM8N001 | 01/2028 | 1 | 358.50 | 273.14 | yes',
].join('\n');

const blankRow = () => ({
  uid: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  name: '', brand: '', category: '', packSize: '', batchNumber: '', expiry: '',
  quantity: '', freeQuantity: '0', purchasePrice: '', mrp: '', price: '', requiresPrescription: false, isActive: true,
});

const splitCells = (line) => {
  if (line.includes('\t')) return line.split('\t');
  if (line.includes('|')) return line.split('|');
  return line.split(',');
};

// Accepts MM/YYYY, MM/YY or YYYY-MM. Stored as the last day of the month.
function expiryFromMonth(text) {
  const t = (text || '').trim();
  let m = t.match(/^(\d{1,2})[\/\-](\d{4}|\d{2})$/);
  let year;
  let month;
  if (m) { month = Number(m[1]); year = Number(m[2]); }
  else if ((m = t.match(/^(\d{4})-(\d{1,2})$/))) { year = Number(m[1]); month = Number(m[2]); }
  if (!m || month < 1 || month > 12) return '';
  if (year < 100) year += 2000;
  return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
}
function parseRows(text) {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const c = splitCells(line).map((x) => x.trim());
      const rx = /^(y|yes|true|rx|1)$/i.test(c[9] || '');
      return {
        ...blankRow(),
        name: c[0] || '', brand: c[1] || '', category: c[2] || '', packSize: c[3] || '',
        batchNumber: (c[4] || '').toUpperCase(), expiry: c[5] || '', quantity: c[6] || '',
        mrp: c[7] || '', price: c[8] || '', requiresPrescription: rx,
      };
    });
}

// Checks a row before sending it. The server checks again.
function problems(r) {
  const p = [];
  if (r.name.trim().length < 2) p.push('name');
  if (!r.brand.trim()) p.push('brand');
  if (!r.category.trim()) p.push('category');
  if (!(Number(r.mrp) >= 0) || r.mrp === '') p.push('mrp');
  if (!(Number(r.price) > 0)) p.push('price');
  if (Number(r.price) > Number(r.mrp)) p.push('price');
  if (r.purchasePrice !== '' && !(Number(r.purchasePrice) >= 0)) p.push('purchasePrice');
  if ((r.batchNumber || r.ocrSource === 'invoice') && !expiryFromMonth(r.expiry)) p.push('expiry');
  if (r.ocrSource === 'invoice' && !r.batchNumber) p.push('batch');
  if (r.expiry && !r.batchNumber) p.push('batch');
  if ((r.batchNumber || r.ocrSource === 'invoice') && !(Number(r.quantity) + Number(r.freeQuantity) > 0)) p.push('quantity');
  return p;
}

export default function BulkProductsPage() {
  const [pasteText, setPasteText] = useState('');
  const [rows, setRows] = useState([]);
  const [invoiceFile, setInvoiceFile] = useState(null);
  const [ocrWarnings, setOcrWarnings] = useState([]);
  const [scanning, setScanning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [result, setResult] = useState(null);
  const invoiceInput = useRef(null);

  const issues = useMemo(() => rows.map((row, index) => {
    const rowIssues = problems(row);
    const name = row.name.trim().replace(/^\W+/, '').toLowerCase();
    const duplicateBatch = row.batchNumber && rows.some((other, otherIndex) =>
      otherIndex !== index
      && other.name.trim().replace(/^\W+/, '').toLowerCase() === name
      && other.batchNumber.trim().toUpperCase() === row.batchNumber.trim().toUpperCase()
    );
    if (duplicateBatch) rowIssues.push('batch');
    return rowIssues;
  }), [rows]);
  const blocked = issues.some((p) => p.length > 0);

  const update = (uid, field, value) =>
    setRows((rs) => rs.map((r) => (r.uid === uid ? { ...r, [field]: value } : r)));

  const addFromPaste = () => {
    const parsed = parseRows(pasteText);
    if (parsed.length === 0) return setNotice({ type: 'error', text: 'Paste at least one medicine row first.' });
    setRows((rs) => [...rs, ...parsed]);
    setPasteText('');
    setResult(null);
    setNotice({ type: 'ok', text: `Added ${parsed.length} row(s). Check them below, then save.` });
  };

  const scanInvoice = async () => {
    if (!invoiceFile) return setNotice({ type: 'error', text: 'Choose a JPEG or PNG invoice image first.' });
    setNotice(null);
    setScanning(true);
    try {
      const scanned = await adminApi.scanBulkInvoice(invoiceFile);
      const importedRows = scanned.rows.map((row) => ({
        ...row,
        uid: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      }));
      setRows((current) => [...current, ...importedRows]);
      setOcrWarnings(scanned.warnings || []);
      setInvoiceFile(null);
      if (invoiceInput.current) invoiceInput.current.value = '';
      setResult(null);
      setNotice({ type: 'ok', text: `Found ${importedRows.length} medicine row(s). Enter quantities and verify every value before saving.` });
    } catch (e) {
      setNotice({ type: 'error', text: e.message });
    } finally {
      setScanning(false);
    }
  };

  const save = async () => {
    setNotice(null);
    if (rows.length === 0) return setNotice({ type: 'error', text: 'Nothing to save yet.' });
    if (blocked) return setNotice({ type: 'error', text: 'Fix the highlighted rows first.' });
    setBusy(true);
    try {
      const summary = await adminApi.bulkProducts(rows.map((r) => ({
        name: r.name.trim(),
        brand: r.brand.trim(),
        category: r.category.trim(),
        packSize: r.packSize.trim() || null,
        batchNumber: r.batchNumber.trim() || null,
        expiryDate: r.batchNumber ? expiryFromMonth(r.expiry) : null,
        quantity: r.quantity === '' ? 0 : Number(r.quantity),
        freeQuantity: r.freeQuantity === '' ? 0 : Number(r.freeQuantity),
        mrp: Number(r.mrp),
        price: Number(r.price),
        purchasePrice: r.purchasePrice === '' ? null : Number(r.purchasePrice),
        requiresPrescription: r.requiresPrescription,
        isActive: r.isActive,
      })));
      setResult(summary);
      setRows([]);
      setOcrWarnings([]);
      setNotice({ type: 'ok', text: 'Medicines saved to Products.' });
    } catch (e) {
      setNotice({ type: 'error', text: e.details?.length ? e.details.map((d) => `Row ${d.rowNo ?? ''} ${d.field}: ${d.message}`).join(' · ') : e.message });
    } finally {
      setBusy(false);
    }
  };

  const cls = (r, field, extra = '') => `inv-input ${issues[rows.indexOf(r)]?.includes(field) ? 'is-missing' : ''} ${extra}`.trim();

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <h1>Bulk add products</h1>
          <p className="muted small">Upload an invoice or paste medicine rows. Review the extracted values before adding products, batches, and stock.</p>
        </div>
      </header>

      {notice && (
        <div className={`alert ${notice.type === 'error' ? 'alert-error' : 'alert-success'}`} role="status">{notice.text}</div>
      )}

      <section className="card">
        <h2>1. Upload a supplier invoice</h2>
        <p className="muted small">Upload a clear JPEG or PNG. OCR runs locally on your app server; the image is not saved or sent to a cloud OCR service. Review and correct the extracted list before importing.</p>
        <div className="form-actions">
          <input
            ref={invoiceInput}
            type="file"
            accept="image/jpeg,image/png"
            onChange={(e) => setInvoiceFile(e.target.files?.[0] || null)}
            aria-label="Choose supplier invoice image"
          />
          <button type="button" className="btn btn--primary" onClick={scanInvoice} disabled={scanning || busy || !invoiceFile}>
            <Upload size={14} aria-hidden="true" /> {scanning ? 'Scanning invoice locally…' : 'Scan invoice'}
          </button>
        </div>
      </section>

      <section className="card">
        <h2>Or paste the medicine rows</h2>
        <p className="muted small">Columns, in order: <strong>{COLUMNS}</strong>. Leave a column empty if you don't have it.</p>
        <textarea
          rows={6}
          className="mono"
          value={pasteText}
          onChange={(e) => setPasteText(e.target.value)}
          placeholder={SAMPLE}
          aria-label="Paste medicine rows"
        />
        <div className="form-actions">
          
          <button type="button" className="btn btn--primary" onClick={addFromPaste} disabled={!pasteText.trim()}>
            <Plus size={14} aria-hidden="true" /> Add rows
          </button>
        </div>
      </section>

      {rows.length > 0 && (
        <section className="card">
          <h2>2. Review and correct every medicine row</h2>
          {ocrWarnings.map((warning, index) => (
            <p className="alert alert-warn small" key={index}><AlertTriangle size={13} aria-hidden="true" /> {warning}</p>
          ))}
          <p className="muted small">New products start at MRP for customer price; existing products keep their current price and MRP. Invoice rate is recorded separately as purchase cost. Verify quantity and free quantity before saving.</p>
          <div className="inv-table-wrap">
            <table className="inv-table">
              <thead>
                <tr>
                  <th>#</th><th>Medicine</th><th>Brand</th><th>Category</th><th>Pack</th><th>Batch</th>
                  <th>Expiry MM/YYYY</th><th>Qty</th><th>Free</th><th>Purchase ₹</th><th>MRP ₹</th><th>Price ₹</th><th>OCR</th><th>Prescription</th><th>Visible</th><th />
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.uid}>
                    <td className="row-no">{i + 1}</td>
                    <td><input className={cls(r, 'name')} value={r.name} onChange={(e) => update(r.uid, 'name', e.target.value)} aria-label={`Row ${i + 1} medicine`} /></td>
                    <td><input className={cls(r, 'brand')} value={r.brand} onChange={(e) => update(r.uid, 'brand', e.target.value)} aria-label={`Row ${i + 1} brand`} /></td>
                    <td><input className={cls(r, 'category')} value={r.category} onChange={(e) => update(r.uid, 'category', e.target.value)} aria-label={`Row ${i + 1} category`} /></td>
                    <td><input className="inv-input" value={r.packSize} onChange={(e) => update(r.uid, 'packSize', e.target.value)} aria-label={`Row ${i + 1} pack`} /></td>
                    <td><input className={cls(r, 'batch', 'mono')} value={r.batchNumber} onChange={(e) => update(r.uid, 'batchNumber', e.target.value.toUpperCase())} aria-label={`Row ${i + 1} batch`} /></td>
                    <td><input className={cls(r, 'expiry')} placeholder="MM/YYYY" value={r.expiry} onChange={(e) => update(r.uid, 'expiry', e.target.value)} aria-label={`Row ${i + 1} expiry`} /></td>
                    <td><input className={cls(r, 'quantity', 'num')} inputMode="numeric" value={r.quantity} onChange={(e) => update(r.uid, 'quantity', e.target.value.replace(/\D/g, ''))} aria-label={`Row ${i + 1} quantity`} /></td>
                    <td><input className="inv-input num" inputMode="numeric" value={r.freeQuantity} onChange={(e) => update(r.uid, 'freeQuantity', e.target.value.replace(/\D/g, ''))} aria-label={`Row ${i + 1} free quantity`} /></td>
                    <td><input className={cls(r, 'purchasePrice', 'num')} inputMode="decimal" value={r.purchasePrice} onChange={(e) => update(r.uid, 'purchasePrice', e.target.value)} aria-label={`Row ${i + 1} purchase price`} /></td>
                    <td><input className={cls(r, 'mrp', 'num')} inputMode="decimal" value={r.mrp} onChange={(e) => update(r.uid, 'mrp', e.target.value)} aria-label={`Row ${i + 1} MRP`} /></td>
                    <td><input className={cls(r, 'price', 'num')} inputMode="decimal" value={r.price} onChange={(e) => update(r.uid, 'price', e.target.value)} aria-label={`Row ${i + 1} price`} /></td>
                    <td className="center">{r.ocrSource ? <span className={`badge-confidence ${r.ocrConfidence >= 80 ? 'conf-high' : r.ocrConfidence >= 65 ? 'conf-med' : 'conf-low'}`}>{r.ocrConfidence}%</span> : '—'}</td>
                    <td className="center">
                      <label className="rx-toggle">
                        <input type="checkbox" checked={r.requiresPrescription} onChange={(e) => update(r.uid, 'requiresPrescription', e.target.checked)} aria-label={`Row ${i + 1} prescription required`} />
                        <span>{r.requiresPrescription ? 'Required' : 'No'}</span>
                      </label>
                    </td>
                    <td className="center">
                      <input type="checkbox" checked={r.isActive} onChange={(e) => update(r.uid, 'isActive', e.target.checked)} aria-label={`Row ${i + 1} visible to customers`} />
                    </td>
                    <td>
                      <button type="button" className="icon-button danger" onClick={() => setRows((rs) => rs.filter((x) => x.uid !== r.uid))} aria-label={`Remove row ${i + 1}`}>
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {blocked && (
            <p className="alert alert-warn small"><AlertTriangle size={13} aria-hidden="true" /> Highlighted cells need a value. A batch needs an expiry month and a quantity above zero. Price cannot be above MRP.</p>
          )}
          <div className="form-actions">
            <button type="button" className="btn btn--ghost" onClick={() => { setRows([]); setOcrWarnings([]); }} disabled={busy}>Clear list</button>
            <button type="button" className="btn btn--primary" onClick={save} disabled={busy || blocked}>
              <CheckCircle2 size={15} aria-hidden="true" /> {busy ? 'Saving…' : `Save ${rows.length} medicine(s) to Products`}
            </button>
          </div>
        </section>
      )}

      {result && (
        <section className="card inv-result" aria-live="polite">
          <h2>Saved</h2>
          <div className="inv-summary">
            <div><span className="stat-label">New products</span><strong>{result.productsCreated}</strong></div>
            <div><span className="stat-label">Already existed</span><strong>{result.productsUpdated}</strong></div>
            <div><span className="stat-label">New batches</span><strong>{result.batchesCreated}</strong></div>
            <div><span className="stat-label">Batches topped up</span><strong>{result.batchesUpdated}</strong></div>
            <div><span className="stat-label">Units added</span><strong>{result.unitsAdded}</strong></div>
          </div>
          {result.warnings.length > 0 && (
            <ul className="inv-warnings">{result.warnings.map((w, i) => <li key={i}><AlertTriangle size={13} aria-hidden="true" /> Row {w.rowNo}: {w.message}</li>)}</ul>
          )}
          <p className="small">Prescription choices were saved for all these medicines. Existing products keep their current price and MRP.</p>
        </section>
      )}
    </div>
  );
}
