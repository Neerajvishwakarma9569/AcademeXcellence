import React, { useState } from 'react';
import { LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import '../CSS/CheckOut.css';

const CheckOut = ({ employeeId = null, label = 'Check Out', onSuccess, onError }) => {
  const { api } = useAuth();
  const [busy, setBusy] = useState(false);

  const handleCheckOut = async () => {
    setBusy(true);
    try {
      const payload = employeeId ? { employeeId } : {};
      const { data } = await api.post('/attendance/check-out', payload);
      onSuccess?.(data.message || 'Checked out successfully.');
    } catch (err) {
      onError?.(err.response?.data?.message || 'Check-out failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <button type="button" className="co-btn" onClick={handleCheckOut} disabled={busy}>
      <LogOut size={15} />
      <span>{busy ? 'Checking out...' : label}</span>
    </button>
  );
};

export default CheckOut;
