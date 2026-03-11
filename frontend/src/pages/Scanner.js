import React, { useState, useEffect, useRef, useCallback } from 'react';
import { scanAPI } from '../utils/api';
import toast from 'react-hot-toast';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { QrCode, CheckCircle, XCircle, AlertTriangle, RotateCcw, Car } from 'lucide-react';
import { format } from 'date-fns';

const Scanner = () => {
  const [mode, setMode] = useState('entry'); // entry | exit
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const scannerRef = useRef(null);
  const html5QrCodeRef = useRef(null);

  const handleScanResult = useCallback(async (decodedText) => {
    if (loading) return;
    setLoading(true);
    stopScanner();

    try {
      let res;
      if (mode === 'entry') {
        res = await scanAPI.entry(decodedText);
      } else {
        res = await scanAPI.exit(decodedText);
      }

      const data = res.data;
      setResult({ ...data, scannedData: decodedText });

      if (data.success) {
        toast.success(data.message, { duration: 4000 });
      } else if (data.already_inside || data.already_outside) {
        toast(data.message, { icon: '⚠️', duration: 4000 });
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Scan failed. Please try again.';
      setResult({ success: false, error: true, message: msg });
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [mode, loading]);

  const startScanner = useCallback(() => {
    setResult(null);
    setScanning(true);
    setTimeout(() => {
      if (!scannerRef.current) return;
      const scanner = new Html5QrcodeScanner(
        'qr-reader',
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1,
          showTorchButtonIfSupported: true,
          showZoomSliderIfSupported: true,
          defaultZoomValueIfSupported: 2
        },
        false
      );
      scanner.render(
        (decodedText) => handleScanResult(decodedText),
        (error) => {}
      );
      html5QrCodeRef.current = scanner;
    }, 100);
  }, [handleScanResult]);

  const stopScanner = () => {
    if (html5QrCodeRef.current) {
      try {
        html5QrCodeRef.current.clear();
      } catch {}
      html5QrCodeRef.current = null;
    }
    setScanning(false);
  };

  const handleReset = () => {
    setResult(null);
    stopScanner();
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    await handleScanResult(manualInput.trim().toUpperCase());
    setManualInput('');
  };

  useEffect(() => {
    return () => stopScanner();
  }, []);

  const getResultType = () => {
    if (!result) return null;
    if (result.error) return 'error';
    if (result.success) return 'success';
    if (result.already_inside || result.already_outside) return 'warning';
    return 'error';
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">QR Scanner</div>
          <div className="page-subtitle">Scan vehicle QR codes to log entry or exit</div>
        </div>
      </div>

      <div className="page-content">
        <div className="scanner-page">
          {/* Mode Selector */}
          <div className="scanner-mode-tabs">
            <button
              className={`mode-tab entry ${mode === 'entry' ? 'active' : ''}`}
              onClick={() => { setMode('entry'); handleReset(); }}
            >
              🚗 Entry
            </button>
            <button
              className={`mode-tab exit ${mode === 'exit' ? 'active' : ''}`}
              onClick={() => { setMode('exit'); handleReset(); }}
            >
              🚪 Exit
            </button>
          </div>

          {/* Current Mode Badge */}
          <div style={{ textAlign: 'center', marginBottom: '16px' }}>
            <span className={`badge ${mode === 'entry' ? 'badge-inside' : 'badge-danger'}`} style={{ fontSize: '13px', padding: '6px 16px' }}>
              {mode === 'entry' ? '🟢 ENTRY MODE — Logging vehicle arrivals' : '🔴 EXIT MODE — Logging vehicle departures'}
            </span>
          </div>

          {/* Scanner */}
          {!result && (
            <div className="card" style={{ padding: '16px', marginBottom: '16px' }}>
              {!scanning ? (
                <div style={{ textAlign: 'center', padding: '32px 20px' }}>
                  <div style={{ fontSize: '64px', marginBottom: '16px' }}>
                    {mode === 'entry' ? '📷' : '🔍'}
                  </div>
                  <div style={{ fontSize: '16px', fontWeight: 600, marginBottom: '8px' }}>
                    Ready to scan
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px' }}>
                    Point camera at vehicle QR code to log {mode}
                  </div>
                  <button
                    className={`btn btn-lg ${mode === 'entry' ? 'btn-success' : 'btn-danger'}`}
                    onClick={startScanner}
                    style={{ width: '100%', justifyContent: 'center' }}
                  >
                    <QrCode size={18} />
                    Start Scanner
                  </button>
                </div>
              ) : (
                <div>
                  <div className="scanner-container">
                    <div ref={scannerRef} id="qr-reader" />
                  </div>
                  {loading && (
                    <div style={{ textAlign: 'center', padding: '12px', color: 'var(--accent)' }}>
                      <div className="spinner" style={{ margin: '0 auto 8px', width: 24, height: 24 }} />
                      <div style={{ fontSize: '13px' }}>Processing...</div>
                    </div>
                  )}
                  <button className="btn btn-secondary" onClick={stopScanner} style={{ width: '100%', marginTop: '12px', justifyContent: 'center' }}>
                    Stop Scanner
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Scan Result */}
          {result && (
            <div className={`scan-result ${getResultType()}`}>
              <div className="scan-result-title">
                {getResultType() === 'success' && (
                  <><CheckCircle size={20} style={{ display: 'inline', marginRight: '8px' }} />
                  {result.action === 'ENTRY' ? 'Entry Recorded!' : 'Exit Recorded!'}</>
                )}
                {getResultType() === 'warning' && (
                  <><AlertTriangle size={20} style={{ display: 'inline', marginRight: '8px' }} />
                  Status Notice</>
                )}
                {getResultType() === 'error' && (
                  <><XCircle size={20} style={{ display: 'inline', marginRight: '8px' }} />
                  Scan Failed</>
                )}
              </div>
              <div style={{ fontSize: '14px', marginBottom: '12px' }}>{result.message}</div>

              {result.vehicle && (
                <div style={{ background: 'rgba(0,0,0,0.2)', borderRadius: '8px', padding: '12px', marginBottom: '12px' }}>
                  <div className="vehicle-detail">
                    <span className="vehicle-detail-label">Vehicle No.</span>
                    <span className="vehicle-detail-value" style={{ color: 'var(--accent)' }}>{result.vehicle.vehicle_number}</span>
                  </div>
                  <div className="vehicle-detail">
                    <span className="vehicle-detail-label">Owner</span>
                    <span className="vehicle-detail-value">{result.vehicle.owner_name}</span>
                  </div>
                  <div className="vehicle-detail">
                    <span className="vehicle-detail-label">Type</span>
                    <span className="vehicle-detail-value">{result.vehicle.vehicle_type}</span>
                  </div>
                  <div className="vehicle-detail">
                    <span className="vehicle-detail-label">Purpose</span>
                    <span className="vehicle-detail-value">{result.vehicle.purpose}</span>
                  </div>
                  {result.entry_time && (
                    <div className="vehicle-detail">
                      <span className="vehicle-detail-label">Entry Time</span>
                      <span className="vehicle-detail-value">{format(new Date(result.entry_time), 'HH:mm, MMM d')}</span>
                    </div>
                  )}
                  {result.exit_time && (
                    <div className="vehicle-detail">
                      <span className="vehicle-detail-label">Exit Time</span>
                      <span className="vehicle-detail-value">{format(new Date(result.exit_time), 'HH:mm, MMM d')}</span>
                    </div>
                  )}
                  {result.duration_minutes !== null && result.duration_minutes !== undefined && (
                    <div className="vehicle-detail">
                      <span className="vehicle-detail-label">Duration</span>
                      <span className="vehicle-detail-value">{result.duration_minutes} min</span>
                    </div>
                  )}
                </div>
              )}

              <button
                className="btn btn-secondary"
                onClick={handleReset}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                <RotateCcw size={16} /> Scan Another Vehicle
              </button>
            </div>
          )}

          {/* Manual Entry */}
          <div className="card" style={{ marginTop: '16px' }}>
            <div className="card-title" style={{ marginBottom: '12px', fontSize: '13px' }}>Manual Vehicle Number Entry</div>
            <form onSubmit={handleManualSubmit} style={{ display: 'flex', gap: '8px' }}>
              <input
                className="form-input"
                placeholder="e.g. MH12AB1234"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value.toUpperCase())}
                style={{ flex: 1, textTransform: 'uppercase' }}
              />
              <button type="submit" className={`btn ${mode === 'entry' ? 'btn-success' : 'btn-danger'}`} disabled={loading || !manualInput}>
                {loading ? <div className="spinner" /> : 'Log'}
              </button>
            </form>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '8px' }}>Use this if camera scanning fails</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Scanner;
