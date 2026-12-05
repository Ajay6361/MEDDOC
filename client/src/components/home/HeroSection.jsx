import { ShieldCheck, Pill, Upload, Camera, FolderOpen, FileText, Cloud, ArrowRight, Lock, Clock } from 'lucide-react';

const METRICS = [
  { value: '100%', label: 'Genuine Sourced', tone: 'primary' },
  { value: '25,000+', label: 'Pincodes Active', tone: 'primary' },
  { value: '15 Mins', label: 'Rx Validation SLA', tone: 'success' },
];

export default function HeroSection({ onUploadClick, onShopClick, onExploreClick }) {
  return (
    <section className="hero-section" aria-labelledby="hero-title">
      <div className="hero-glow hero-glow--top" aria-hidden="true" />
      <div className="hero-glow hero-glow--bottom" aria-hidden="true" />

      <div className="hero-grid">
        <div className="hero-copy">
          <span className="badge">
            <ShieldCheck size={12} aria-hidden="true" />
            Licensed Indian Dispensing Facility
          </span>

          <h1 id="hero-title" className="hero-title">
            Your Health,
            <span>Our Priority.</span>
          </h1>

          <p className="hero-lede">
            The care you need, just a click away. Certified Indian pharmacy with doorstep express delivery,
            genuine batch-coded medications, and licensed medical reviews.
          </p>

          <div className="hero-ctas">
            <button type="button" className="btn btn--primary" onClick={onShopClick}>
              <Pill size={16} aria-hidden="true" /> Shop Medicines
            </button>
            <button type="button" className="btn btn--secondary" onClick={onExploreClick}>
              <ShieldCheck size={16} aria-hidden="true" /> Explore Health Products
            </button>
          </div>

          
        </div>

        <aside className="hero-card rx-card" aria-label="Quick prescription upload">
          <div className="rx-head">
            <div className="rx-head-left">
              <div className="rx-icon" aria-hidden="true">
                <FileText size={18} />
              </div>
              <div>
                <p className="rx-title">Quick Prescription Upload</p>
                <p className="rx-sub">Compliant with Indian Tele-Pharmacy Laws</p>
              </div>
            </div>
            <span className="rx-encrypted">
              <Lock size={11} aria-hidden="true" /> Encrypted
            </span>
          </div>

          <p className="rx-body">
            Upload your prescription. Our licensed in-house clinical pharmacists verify dosage, interactions,
            and dispense in tamper-evident seals.
          </p>

          <div className="dropzone">
            <div className="dropzone-icon" aria-hidden="true">
              <Cloud size={22} />
            </div>
            <p className="dropzone-title">Drag &amp; drop prescription or browse</p>
            <p className="dropzone-hint">Supports clear photos (JPG, PNG) or PDFs up to 10MB</p>
            <div className="dropzone-links">
              <button type="button" className="dropzone-link" onClick={onUploadClick}>
                <Camera size={13} aria-hidden="true" /> Take Photo
              </button>
              <button type="button" className="dropzone-link" onClick={onUploadClick}>
                <FolderOpen size={13} aria-hidden="true" /> Saved Rx
              </button>
            </div>
          </div>

          <div className="rx-footer">
            <span className="rx-footer-note">
              <Clock size={13} aria-hidden="true" /> Free Pharmacist Tele-Consultation
            </span>
            <button type="button" className="btn btn--primary btn--small" onClick={onUploadClick}>
              Upload Now <ArrowRight size={11} aria-hidden="true" />
            </button>
          </div>
        </aside>
      </div>
    </section>
  );
}
