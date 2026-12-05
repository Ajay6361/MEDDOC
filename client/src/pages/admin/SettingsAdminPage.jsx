import { useState } from 'react';
import {
  Settings,
  Cpu,
  Store,
  CheckCircle2,
  Clock,
  Layers,
  Save,
} from 'lucide-react';

export default function SettingsAdminPage() {
  const [storeInfo, setStoreInfo] = useState({
    name: 'MedDoc Pharmacy',
    branch: 'Urapakkam Main Branch',
    gstin: '33PTDPS5561R1ZK',
    dlNo: 'TN-06-21-00420 & TN-05-20-00420',
    fssai: '12421008000451',
    address: 'No. 2, Ground Floor, Sathya Nagar, Urapakkam, Iyancheri, Chennai, Tamil Nadu - 603210',
    phone: '+91 7550267008',
    email: 'admin@meddocpharmacy.in',
  });

  const [aiSettings, setAiSettings] = useState({
    defaultGstPercent: 5,
    lowStockThreshold: 10,
    expiryAlertDays: 90,
    hideNewProducts: true,
  });

  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <div className="admin-badge">
            <Settings size={13} /> Administration
          </div>
          <h1>Pharmacy Settings</h1>
          <p className="muted small">
            Configure MedDoc Pharmacy store details and inventory alert thresholds.
          </p>
        </div>
      </header>

      {savedNotice && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 size={16} /> Settings saved successfully!
        </div>
      )}

      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* Pharmacy Store Profile */}
        <section className="card">
          <div className="card-head">
            <h2><Store size={18} /> Pharmacy Store Profile</h2>
            <span className="muted small">Printed on receipts and supplier purchase invoices</span>
          </div>

          <div className="form-grid">
            <label className="field">
              <span>Pharmacy Name</span>
              <input
                value={storeInfo.name}
                onChange={(e) => setStoreInfo({ ...storeInfo, name: e.target.value })}
              />
            </label>

            <label className="field">
              <span>Branch / Outlet</span>
              <input
                value={storeInfo.branch}
                onChange={(e) => setStoreInfo({ ...storeInfo, branch: e.target.value })}
              />
            </label>

            <label className="field">
              <span>GSTIN (15 Characters)</span>
              <input
                className="mono"
                maxLength={15}
                value={storeInfo.gstin}
                onChange={(e) => setStoreInfo({ ...storeInfo, gstin: e.target.value.toUpperCase() })}
              />
            </label>

            <label className="field">
              <span>Drug License Number(s)</span>
              <input
                value={storeInfo.dlNo}
                onChange={(e) => setStoreInfo({ ...storeInfo, dlNo: e.target.value })}
              />
            </label>

            <label className="field">
              <span>FSSAI License No.</span>
              <input
                value={storeInfo.fssai}
                onChange={(e) => setStoreInfo({ ...storeInfo, fssai: e.target.value })}
              />
            </label>

            <label className="field">
              <span>Support Phone</span>
              <input
                value={storeInfo.phone}
                onChange={(e) => setStoreInfo({ ...storeInfo, phone: e.target.value })}
              />
            </label>

            <label className="field" style={{ gridColumn: 'span 2' }}>
              <span>Registered Pharmacy Address</span>
              <input
                value={storeInfo.address}
                onChange={(e) => setStoreInfo({ ...storeInfo, address: e.target.value })}
              />
            </label>
          </div>
        </section>

        {/* Invoice OCR status */}
        <section className="card">
          <div className="card-head">
            <h2><Cpu size={18} /> Supplier invoice OCR</h2>
            <span className="badge badge--success">Local OCR active</span>
          </div>

          <div className="inv-engine-status-grid">
            <div className="inv-engine-card active-engine">
              <div className="engine-card-head">
                <Layers size={20} className="text-primary" />
                <div>
                  <strong>Tesseract.js</strong>
                  <span className="muted small">Local OCR with image preprocessing</span>
                </div>
              </div>
              <p className="small muted">
                JPEG and PNG invoice images are processed on this app server. Uploaded images are not saved or sent to a cloud OCR service. Review extracted values before importing.
              </p>
              <div className="engine-status-badge">
                <CheckCircle2 size={13} /> Uses the bundled English recognition model
              </div>
            </div>
          </div>
        </section>

        {/* Inventory & Expiry Thresholds */}
        <section className="card">
          <div className="card-head">
            <h2><Clock size={18} /> Inventory &amp; Expiry Alert Thresholds</h2>
          </div>

          <div className="form-grid">
            <label className="field">
              <span>Low Stock Alert Threshold (Units)</span>
              <input
                type="number"
                min={1}
                max={500}
                value={aiSettings.lowStockThreshold}
                onChange={(e) => setAiSettings({ ...aiSettings, lowStockThreshold: Number(e.target.value) })}
              />
              <span className="muted small">Medicines with stock &le; this number trigger low-stock alerts.</span>
            </label>

            <label className="field">
              <span>Expiry Warning Window (Days)</span>
              <input
                type="number"
                min={15}
                max={365}
                value={aiSettings.expiryAlertDays}
                onChange={(e) => setAiSettings({ ...aiSettings, expiryAlertDays: Number(e.target.value) })}
              />
              <span className="muted small">Batches expiring within this window will be flagged as expiring soon.</span>
            </label>

            <label className="field">
              <span>Default GST Slab (%)</span>
              <input
                type="number"
                min={0}
                max={28}
                value={aiSettings.defaultGstPercent}
                onChange={(e) => setAiSettings({ ...aiSettings, defaultGstPercent: Number(e.target.value) })}
              />
              <span className="muted small">Assigned if GST % cannot be determined from invoice.</span>
            </label>
          </div>
        </section>

        <div className="form-actions">
          <button type="submit" className="btn btn--primary">
            <Save size={15} /> Save Settings
          </button>
        </div>
      </form>
    </div>
  );
}
