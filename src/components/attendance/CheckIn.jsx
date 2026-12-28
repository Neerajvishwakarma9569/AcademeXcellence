import React, { useState } from 'react';
import { LogIn } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import '../CSS/CheckIn.css';

const CheckIn = ({ employeeId = null, label = 'Check In', onSuccess, onError }) => {
  const { api } = useAuth();
  const [busy, setBusy] = useState(false);

  const handleCheckIn = async () => {
    setBusy(true);
    try {
      const payload = employeeId ? { employeeId } : {};
      const { data } = await api.post('/attendance/check-in', payload);
      onSuccess?.(data.message || 'Checked in successfully.');
    } catch (err) {
      onError?.(err.response?.data?.message || 'Check-in failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <button type="button" className="ci-btn" onClick={handleCheckIn} disabled={busy}>
      <LogIn size={15} />
      <span>{busy ? 'Checking in...' : label}</span>
    </button>
  );
};

export default CheckIn;
