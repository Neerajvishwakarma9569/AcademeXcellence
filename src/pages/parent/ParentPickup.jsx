import React, { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  ShieldCheck,
  Plus,
  Pencil,
  Trash2,
  Phone,
  CheckCircle2,
  AlertCircle,
  Lock,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Loader from '../../components/common/Loader';
import './CSS/ParentPickup.css';

const EMPTY_FORM = {
  studentId: '',
  fullName: '',
  relationship: '',
  phone: '',
  idType: 'aadhaar_last4',
  idNumberMasked: '',
  notes: '',
};

const ParentPickup = () => {
  const { api } = useAuth();
  const { selectedChildId, childrenList = [] } = useOutletContext() || {};

  const [pickups, setPickups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [toast, setToast] = useState(null);
  const [form, setForm] = useState({ ...EMPTY_FORM, studentId: selectedChildId || '' });

  useEffect(() => {
    if (!editingId && selectedChildId) {
      setForm((p) => ({ ...p, studentId: selectedChildId }));
    }
  }, [selectedChildId, editingId]);

  const loadPickups = useCallback(async () => {
    setLoading(true);
    try {
      const qs = selectedChildId ? `?studentId=${selectedChildId}` : '';
      const { data } = await api.get(`/parent/pickup${qs}`);
      if (data?.success) setPickups(data.data || []);
    } catch (err) {
      setToast({ type: 'error', text: err.response?.data?.message || 'Unable to load authorized pickups.' });
    } finally {
      setLoading(false);
    }
  }, [api, selectedChildId]);

  useEffect(() => {
    loadPickups();
  }, [loadPickups]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setToast(null);
    try {
      if (editingId) {
        const { data } = await api.put(`/parent/pickup/${editingId}`, form);
        setToast({ type: 'success', text: data?.message || 'Pickup updated.' });
      } else {
        const { data } = await api.post('/parent/pickup', form);
        setToast({ type: 'success', text: data?.message || 'Pickup added.' });
      }
      setEditingId(null);
      setForm({ ...EMPTY_FORM, studentId: selectedChildId || '' });
      loadPickups();
    } catch (err) {
      setToast({ type: 'error', text: err.response?.data?.message || 'Could not save pickup person.' });
    } finally {
      setBusy(false);
    }
  };

  const handleEdit = (p) => {
    setEditingId(p._id);
    setForm({
      studentId: p.studentId?._id || p.studentId || selectedChildId || '',
      fullName: p.fullName || '',
      relationship: p.relationship || '',
      phone: p.phone || '',
      idType: p.idType || 'aadhaar_last4',
      idNumberMasked: p.idNumberMasked || '',
      notes: p.notes || '',
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this authorized pickup person?')) return;
    try {
      await api.delete(`/parent/pickup/${id}`);
      setToast({ type: 'success', text: 'Authorized pickup person removed.' });
      loadPickups();
    } catch (err) {
      setToast({ type: 'error', text: err.response?.data?.message || 'Could not remove pickup person.' });
    }
  };

  return (
    <div className="ppk-page">
      <header className="ppk-head">
        <div>
          <h1>Authorized Pickup Management</h1>
          <p>Register trusted persons allowed to pick up your child from school.</p>
        </div>
      </header>

      <div className="ppk-safety-note">
        <Lock size={15} />
        <span>School staff must verify photo identity before handing over any student. Editing details resets status to Pending for re-verification.</span>
      </div>

      {toast && (
        <div className={`ppk-toast ${toast.type}`}>
          {toast.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)}>✕</button>
        </div>
      )}

      <div className="ppk-grid">
        <form className="ppk-card" onSubmit={handleSubmit}>
          <h2><Plus size={16} /> {editingId ? 'Edit Pickup Person' : 'Add Authorized Pickup Person'}</h2>
          <div className="ppk-field">
            <label>Student *</label>
            <select
              value={form.studentId}
              onChange={(e) => setForm((p) => ({ ...p, studentId: e.target.value }))}
              disabled={Boolean(editingId)}
              required
            >
              <option value="">-- Select Child --</option>
              {childrenList.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="ppk-field">
            <label>Full Name *</label>
            <input value={form.fullName} onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))} required />
          </div>
          <div className="ppk-row2">
            <div className="ppk-field">
              <label>Relationship *</label>
              <input value={form.relationship} onChange={(e) => setForm((p) => ({ ...p, relationship: e.target.value }))} placeholder="Uncle / Grandmother" required />
            </div>
            <div className="ppk-field">
              <label>Phone *</label>
              <input value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} required />
            </div>
          </div>
          <div className="ppk-row2">
            <div className="ppk-field">
              <label>ID Type</label>
              <select value={form.idType} onChange={(e) => setForm((p) => ({ ...p, idType: e.target.value }))}>
                <option value="aadhaar_last4">Aadhaar (Last 4 digits)</option>
                <option value="driving_license">Driving License</option>
                <option value="voter_id">Voter ID</option>
                <option value="passport">Passport</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="ppk-field">
              <label>Masked ID / Last 4</label>
              <input value={form.idNumberMasked} onChange={(e) => setForm((p) => ({ ...p, idNumberMasked: e.target.value }))} placeholder="e.g. XXXX-4821" />
            </div>
          </div>
          <div className="ppk-field">
            <label>Notes</label>
            <textarea rows={2} value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} placeholder="Optional pickup days or instructions..." />
          </div>
          <div className="ppk-btns">
            <button type="submit" className="ppk-btn-pri" disabled={busy}>
              <ShieldCheck size={15} /> {busy ? 'Saving...' : editingId ? 'Update & Re-verify' : 'Submit for Approval'}
            </button>
            {editingId && (
              <button
                type="button"
                className="ppk-btn-sec"
                onClick={() => {
                  setEditingId(null);
                  setForm({ ...EMPTY_FORM, studentId: selectedChildId || '' });
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <section className="ppk-card">
          <h2>Registered Pickup Persons ({pickups.length})</h2>
          {loading ? (
            <Loader label="Loading pickup list..." />
          ) : pickups.length === 0 ? (
            <p className="ppk-muted">No authorized pickup persons registered yet.</p>
          ) : (
            <div className="ppk-list">
              {pickups.map((p) => (
                <article key={p._id} className="ppk-item">
                  <div className="ppk-item-top">
                    <div>
                      <strong>{p.fullName}</strong>
                      <span>{p.relationship} &bull; {p.studentId?.name || 'Student'}</span>
                    </div>
                    <span className={`ppk-badge ${p.status}`}>{p.status}</span>
                  </div>
                  <div className="ppk-meta">
                    <span><Phone size={12} /> {p.phone}</span>
                    {p.idNumberMasked && <span>ID: {p.idNumberMasked}</span>}
                  </div>
                  {p.notes && <p className="ppk-notes">{p.notes}</p>}
                  {p.schoolRemarks && <p className="ppk-remarks">School Remarks: {p.schoolRemarks}</p>}
                  <div className="ppk-actions">
                    <button type="button" className="ppk-act" onClick={() => handleEdit(p)}>
                      <Pencil size={12} /> Edit
                    </button>
                    <button type="button" className="ppk-act danger" onClick={() => handleDelete(p._id)}>
                      <Trash2 size={12} /> Remove
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default ParentPickup;
