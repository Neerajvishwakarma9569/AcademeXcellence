import React, { useCallback, useEffect, useState } from 'react';
import { ImagePlus, Save } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Loader from '../../components/common/Loader';
import './CSS/CompanyProfile.css';

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const BOARDS = ['CBSE', 'ICSE', 'State Board', 'IB', 'NIOS', 'Cambridge (IGCSE)', 'Other'];
const SCHOOL_TYPES = ['Co-Educational', 'Boys School', 'Girls School'];
const MEDIUMS = ['English', 'Hindi', 'Bilingual (Hindi & English)', 'Regional'];

const CompanyProfile = () => {
  const { api, refreshMe } = useAuth();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');

  const [form, setForm] = useState({
    companyName: '',
    companyEmail: '',
    phoneNumber: '',
    industry: 'Education',
    principalName: '',
    board: 'CBSE',
    affiliationNumber: '',
    establishedYear: '',
    schoolType: 'Co-Educational',
    medium: 'English',
    classesOffered: 'LKG to Class 12',
    website: '',
    address: '',
    workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    workingHoursPerDay: 8,
    timeZone: 'Asia/Kolkata',
    attendanceRules: {
      gracePeriodMinutes: 15,
      halfDayHours: 4,
      allowRemoteCheckIn: true,
      requireApprovalForCorrections: true,
    },
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/organizations/me/profile');
      if (data.success && data.data) {
        const d = data.data;
        setForm({
          companyName: d.companyName || '',
          companyEmail: d.companyEmail || '',
          phoneNumber: d.phoneNumber || '',
          industry: d.industry || 'Education',
          principalName: d.principalName || '',
          board: d.board || 'CBSE',
          affiliationNumber: d.affiliationNumber || '',
          establishedYear: d.establishedYear || '',
          schoolType: d.schoolType || 'Co-Educational',
          medium: d.medium || 'English',
          classesOffered: d.classesOffered || 'LKG to Class 12',
          website: d.website || '',
          address: d.address || '',
          workingDays: d.workingDays || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
          workingHoursPerDay: d.workingHoursPerDay || 8,
          timeZone: d.timeZone || 'Asia/Kolkata',
          attendanceRules: {
            gracePeriodMinutes: d.attendanceRules?.gracePeriodMinutes ?? 15,
            halfDayHours: d.attendanceRules?.halfDayHours ?? 4,
            allowRemoteCheckIn: d.attendanceRules?.allowRemoteCheckIn ?? true,
            requireApprovalForCorrections: d.attendanceRules?.requireApprovalForCorrections ?? true,
          },
        });
        setLogoPreview(d.logo || '');
      }
    } catch {
      setToast({ type: 'error', text: 'Failed to load school bio-data.' });
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleDay = (day) => {
    setForm((prev) => ({
      ...prev,
      workingDays: prev.workingDays.includes(day)
        ? prev.workingDays.filter((x) => x !== day)
        : [...prev.workingDays, day],
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = new FormData();
      payload.append('companyName', form.companyName);
      payload.append('phoneNumber', form.phoneNumber);
      payload.append('industry', form.industry || 'Education');
      payload.append('principalName', form.principalName);
      payload.append('board', form.board);
      payload.append('affiliationNumber', form.affiliationNumber);
      payload.append('establishedYear', form.establishedYear);
      payload.append('schoolType', form.schoolType);
      payload.append('medium', form.medium);
      payload.append('classesOffered', form.classesOffered);
      payload.append('website', form.website);
      payload.append('address', form.address);
      payload.append('timeZone', form.timeZone);
      payload.append('workingHoursPerDay', String(form.workingHoursPerDay));
      payload.append('workingDays', JSON.stringify(form.workingDays));
      payload.append('attendanceRules', JSON.stringify(form.attendanceRules));
      if (logoFile) payload.append('logo', logoFile);

      const { data } = await api.put('/organizations/me/profile', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setToast({ type: 'success', text: data.message || 'School bio-data saved!' });
      refreshMe();
    } catch (err) {
      setToast({ type: 'error', text: err.response?.data?.message || 'Save failed.' });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Loader label="Loading school bio-data..." />;

  return (
    <div className="cp-page">
      <header>
        <h1>School Profile &amp; Bio-Data</h1>
        <p>Manage school branding, principal &amp; board details, campus address, working days, and attendance rules.</p>
      </header>

      {toast && (
        <div className={`cp-toast ${toast.type === 'error' ? 'error' : ''}`}>
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)}>✕</button>
        </div>
      )}

      <form className="cp-card" onSubmit={handleSave}>
        <h3>School Bio-Data</h3>
        <div className="cp-logo-row">
          <div className="cp-logo-box">
            {logoPreview ? <img src={logoPreview} alt="School Logo" /> : <ImagePlus size={22} />}
          </div>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) {
                setLogoFile(f);
                setLogoPreview(URL.createObjectURL(f));
              }
            }}
          />
        </div>

        <div className="cp-grid">
          <div className="cp-field">
            <label>School Name *</label>
            <input value={form.companyName} onChange={(e) => setForm((p) => ({ ...p, companyName: e.target.value }))} required />
          </div>
          <div className="cp-field">
            <label>School Email (read-only)</label>
            <input value={form.companyEmail} disabled />
          </div>
          <div className="cp-field">
            <label>School Phone Number</label>
            <input value={form.phoneNumber} onChange={(e) => setForm((p) => ({ ...p, phoneNumber: e.target.value }))} />
          </div>
          <div className="cp-field">
            <label>Principal / Headmaster Name</label>
            <input value={form.principalName} onChange={(e) => setForm((p) => ({ ...p, principalName: e.target.value }))} placeholder="Dr. Rajesh Verma" />
          </div>
          <div className="cp-field">
            <label>Board</label>
            <select value={form.board} onChange={(e) => setForm((p) => ({ ...p, board: e.target.value }))}>
              {BOARDS.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>
          <div className="cp-field">
            <label>Affiliation / UDISE Code</label>
            <input value={form.affiliationNumber} onChange={(e) => setForm((p) => ({ ...p, affiliationNumber: e.target.value }))} placeholder="CBSE/AFF/2130456" />
          </div>
          <div className="cp-field">
            <label>Established Year</label>
            <input value={form.establishedYear} onChange={(e) => setForm((p) => ({ ...p, establishedYear: e.target.value }))} placeholder="1998" />
          </div>
          <div className="cp-field">
            <label>School Type</label>
            <select value={form.schoolType} onChange={(e) => setForm((p) => ({ ...p, schoolType: e.target.value }))}>
              {SCHOOL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="cp-field">
            <label>Medium of Instruction</label>
            <select value={form.medium} onChange={(e) => setForm((p) => ({ ...p, medium: e.target.value }))}>
              {MEDIUMS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div className="cp-field">
            <label>Classes Offered</label>
            <input value={form.classesOffered} onChange={(e) => setForm((p) => ({ ...p, classesOffered: e.target.value }))} placeholder="LKG to Class 12" />
          </div>
          <div className="cp-field span-2">
            <label>School Website</label>
            <input value={form.website} onChange={(e) => setForm((p) => ({ ...p, website: e.target.value }))} placeholder="https://sunriseschool.edu" />
          </div>
          <div className="cp-field span-2">
            <label>Full School Campus Address</label>
            <textarea rows={2} value={form.address} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))} />
          </div>
        </div>

        <h3>Working Days &amp; School Rules</h3>
        <div className="cp-days">
          {WEEKDAYS.map((d) => (
            <button
              key={d}
              type="button"
              className={`cp-day ${form.workingDays.includes(d) ? 'active' : ''}`}
              onClick={() => toggleDay(d)}
            >
              {d.slice(0, 3)}
            </button>
          ))}
        </div>

        <div className="cp-grid">
          <div className="cp-field">
            <label>School Hours / Day</label>
            <input
              type="number"
              min={1}
              max={16}
              value={form.workingHoursPerDay}
              onChange={(e) => setForm((p) => ({ ...p, workingHoursPerDay: Number(e.target.value) }))}
            />
          </div>
          <div className="cp-field">
            <label>Time Zone</label>
            <select value={form.timeZone} onChange={(e) => setForm((p) => ({ ...p, timeZone: e.target.value }))}>
              <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
              <option value="UTC">UTC</option>
              <option value="America/New_York">America/New_York (EST)</option>
              <option value="Europe/London">Europe/London (GMT)</option>
              <option value="Asia/Dubai">Asia/Dubai (GST)</option>
            </select>
          </div>
          <div className="cp-field">
            <label>Grace Period (minutes)</label>
            <input
              type="number"
              min={0}
              value={form.attendanceRules.gracePeriodMinutes}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  attendanceRules: { ...p.attendanceRules, gracePeriodMinutes: Number(e.target.value) },
                }))
              }
            />
          </div>
          <div className="cp-field">
            <label>Half Day Threshold (hours)</label>
            <input
              type="number"
              min={1}
              max={12}
              value={form.attendanceRules.halfDayHours}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  attendanceRules: { ...p.attendanceRules, halfDayHours: Number(e.target.value) },
                }))
              }
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18 }}>
          <label className="cp-check">
            <input
              type="checkbox"
              checked={form.attendanceRules.allowRemoteCheckIn}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  attendanceRules: { ...p.attendanceRules, allowRemoteCheckIn: e.target.checked },
                }))
              }
            />
            <span>Allow remote check-in</span>
          </label>
          <label className="cp-check">
            <input
              type="checkbox"
              checked={form.attendanceRules.requireApprovalForCorrections}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  attendanceRules: { ...p.attendanceRules, requireApprovalForCorrections: e.target.checked },
                }))
              }
            />
            <span>Require approval for manual corrections</span>
          </label>
        </div>

        <button type="submit" className="cp-btn-pri" disabled={busy}>
          <Save size={15} />
          <span>{busy ? 'Saving...' : 'Save School Bio-Data'}</span>
        </button>
      </form>
    </div>
  );
};

export default CompanyProfile;
