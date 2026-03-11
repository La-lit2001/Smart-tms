import React, { useState } from 'react';
import { vehiclesAPI } from '../utils/api';
import toast from 'react-hot-toast';
import { PlusCircle, Download, Printer, Car, CheckCircle } from 'lucide-react';

const VEHICLE_TYPES = ['Car', 'Bike', 'Truck', 'Van', 'Bus', 'Other'];
const PURPOSES = ['Staff', 'Visitor', 'Delivery', 'Resident', 'Emergency'];

const initialForm = {
  vehicle_number: '', owner_name: '', vehicle_type: 'Car', purpose: 'Staff',
  phone_number: '', email: '', notes: ''
};

const RegisterVehicle = () => {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [registered, setRegistered] = useState(null);

  const validate = () => {
    const errs = {};
    if (!form.vehicle_number.trim()) errs.vehicle_number = 'Vehicle number is required';
    else if (!/^[A-Z0-9\s\-]{3,15}$/i.test(form.vehicle_number.trim())) errs.vehicle_number = 'Invalid vehicle number format';
    if (!form.owner_name.trim()) errs.owner_name = 'Owner name is required';
    if (!form.vehicle_type) errs.vehicle_type = 'Vehicle type is required';
    if (!form.purpose) errs.purpose = 'Purpose is required';
    if (form.email && !/\S+@\S+\.\S+/.test(form.email)) errs.email = 'Invalid email format';
    return errs;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: name === 'vehicle_number' ? value.toUpperCase() : value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }
    setLoading(true);
    try {
      const res = await vehiclesAPI.register(form);
      setRegistered(res.data.vehicle);
      toast.success('Vehicle registered successfully!');
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed';
      toast.error(msg);
      if (msg.includes('already registered')) {
        setErrors({ vehicle_number: msg });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadQR = () => {
    if (!registered?.qr_code) return;
    const link = document.createElement('a');
    link.href = registered.qr_code;
    link.download = `QR_${registered.vehicle_number}.png`;
    link.click();
    toast.success('QR code downloaded!');
  };

  const handlePrint = () => {
    const win = window.open('', '_blank');
    win.document.write(`
      <html><head><title>QR Code - ${registered.vehicle_number}</title>
      <style>
        body { font-family: Arial, sans-serif; text-align: center; padding: 40px; }
        .qr-container { border: 2px solid #333; display: inline-block; padding: 20px; border-radius: 12px; }
        h2 { margin: 0 0 8px; font-size: 20px; }
        p { margin: 4px 0; color: #555; font-size: 14px; }
        img { display: block; margin: 16px auto; }
      </style></head>
      <body>
        <div class="qr-container">
          <h2>SmartTMS Vehicle Pass</h2>
          <img src="${registered.qr_code}" width="200" />
          <h2>${registered.vehicle_number}</h2>
          <p>Owner: ${registered.owner_name}</p>
          <p>Type: ${registered.vehicle_type} | Purpose: ${registered.purpose}</p>
          <p style="font-size:11px;color:#999;margin-top:12px">Scan this QR code at the gate</p>
        </div>
        <script>window.print(); window.close();</script>
      </body></html>
    `);
    win.document.close();
  };

  const handleRegisterAnother = () => {
    setRegistered(null);
    setForm(initialForm);
    setErrors({});
  };

  if (registered) {
    return (
      <div>
        <div className="page-header">
          <div>
            <div className="page-title">Vehicle Registered!</div>
            <div className="page-subtitle">QR code generated successfully</div>
          </div>
        </div>
        <div className="page-content">
          <div style={{ maxWidth: '500px', margin: '0 auto' }}>
            <div className="card" style={{ textAlign: 'center', marginBottom: '16px' }}>
              <div style={{ color: 'var(--accent-green)', marginBottom: '12px' }}>
                <CheckCircle size={48} style={{ margin: '0 auto' }} />
              </div>
              <div style={{ fontSize: '18px', fontWeight: 700, marginBottom: '4px', fontFamily: 'Syne' }}>
                {registered.vehicle_number}
              </div>
              <div style={{ color: 'var(--text-secondary)', marginBottom: '20px' }}>
                {registered.owner_name} · {registered.vehicle_type} · {registered.purpose}
              </div>

              <div className="qr-display">
                <img src={registered.qr_code} alt="Vehicle QR Code" />
                <div className="qr-vehicle-number">{registered.vehicle_number}</div>
                <div style={{ fontSize: '11px', color: '#666' }}>Scan at gate entry/exit</div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="btn btn-primary" onClick={handleDownloadQR} style={{ flex: 1, justifyContent: 'center' }}>
                <Download size={16} /> Download QR
              </button>
              <button className="btn btn-secondary" onClick={handlePrint} style={{ flex: 1, justifyContent: 'center' }}>
                <Printer size={16} /> Print Pass
              </button>
            </div>

            <button
              className="btn btn-secondary"
              onClick={handleRegisterAnother}
              style={{ width: '100%', justifyContent: 'center', marginTop: '10px' }}
            >
              <PlusCircle size={16} /> Register Another Vehicle
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Register Vehicle</div>
          <div className="page-subtitle">Add a new vehicle to the system and generate QR code</div>
        </div>
      </div>

      <div className="page-content">
        <div style={{ maxWidth: '620px' }}>
          <div className="card">
            <div className="card-header">
              <div className="card-title">Vehicle Information</div>
              <Car size={18} style={{ color: 'var(--text-muted)' }} />
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Vehicle Number <span>*</span></label>
                  <input className="form-input" name="vehicle_number" value={form.vehicle_number}
                    onChange={handleChange} placeholder="e.g. MH12AB1234" style={{ textTransform: 'uppercase' }} />
                  {errors.vehicle_number && <div className="form-error">{errors.vehicle_number}</div>}
                </div>

                <div className="form-group">
                  <label className="form-label">Owner Name <span>*</span></label>
                  <input className="form-input" name="owner_name" value={form.owner_name}
                    onChange={handleChange} placeholder="Full name" />
                  {errors.owner_name && <div className="form-error">{errors.owner_name}</div>}
                </div>

                <div className="form-group">
                  <label className="form-label">Vehicle Type <span>*</span></label>
                  <select className="form-select" name="vehicle_type" value={form.vehicle_type} onChange={handleChange}>
                    {VEHICLE_TYPES.map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Purpose <span>*</span></label>
                  <select className="form-select" name="purpose" value={form.purpose} onChange={handleChange}>
                    {PURPOSES.map(p => <option key={p}>{p}</option>)}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input className="form-input" name="phone_number" value={form.phone_number}
                    onChange={handleChange} placeholder="+91 98765 43210" type="tel" />
                </div>

                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="form-input" name="email" value={form.email}
                    onChange={handleChange} placeholder="owner@example.com" type="email" />
                  {errors.email && <div className="form-error">{errors.email}</div>}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" name="notes" value={form.notes}
                  onChange={handleChange} placeholder="Any additional information..." />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                <button type="submit" className="btn btn-primary btn-lg" disabled={loading} style={{ flex: 1, justifyContent: 'center' }}>
                  {loading ? <><div className="spinner" /> Registering...</> : <><PlusCircle size={16} /> Register & Generate QR</>}
                </button>
                <button type="button" className="btn btn-secondary btn-lg" onClick={() => setForm(initialForm)}>
                  Clear
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterVehicle;
