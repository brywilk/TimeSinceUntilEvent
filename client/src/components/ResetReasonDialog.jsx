import { useState } from 'react';
import './ResetReasonDialog.css';
import { say } from '../siteConfig';

export default function ResetReasonDialog({ onConfirm, onCancel, isLoading = false }) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();

    if (reason.length > 200) {
      setError('Reason must be 200 characters or less');
      return;
    }

    setError('');
    onConfirm(reason.trim());
  };

  const handleCancel = () => {
    setReason('');
    setError('');
    onCancel();
  };

  const charCount = reason.length;
  const maxChars = 200;

  return (
    <div className="reset-reason-overlay" onClick={handleCancel}>
      <div className="reset-reason-modal card" onClick={(e) => e.stopPropagation()}>
        <button className="close-btn" onClick={handleCancel} disabled={isLoading}>✕</button>

        <h2>RESET COUNTER</h2>
        <p className="modal-subtitle">Why are you resetting this counter?</p>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Reason (optional):</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={say('Briefly describe the incident...')}
              disabled={isLoading}
              className="reason-input"
              rows="4"
              maxLength={maxChars}
            />
            <div className="char-count">
              {charCount}/{maxChars}
            </div>
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="cancel-btn"
              onClick={handleCancel}
              disabled={isLoading}
            >
              ✕ CANCEL
            </button>
            <button
              type="submit"
              className="confirm-btn"
              disabled={isLoading}
            >
              {isLoading ? 'RESETTING...' : '✓ RESET'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
