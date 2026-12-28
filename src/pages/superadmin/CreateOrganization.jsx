import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ImagePlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import './CSS/CreateOrganization.css';

const BOARDS = ['CBSE', 'ICSE', 'State Board', 'IB', 'NIOS', 'Cambridge (IGCSE)', 'Other'];
const SCHOOL_TYPES = ['Co-Educational', 'Boys School', 'Girls School'];
const MEDIUMS = ['English', 'Hindi', 'Bilingual (Hindi & English)', 'Regional'];

const CreateOrganization = () => {
  const { api } = useAuth();
  const navigate = useNavigate();

  const [plans, setPlans] = useState([]);
  const [createAdmin, setCreateAdmin] = useState(true);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    companyName: '',
    companyEmail: '',
    phoneNumber: '',
    address: '',
    industry: 'Education',
    principalName: '',
    board: 'CBSE',
    affiliationNumber: '',
    establishedYear: '',
    schoolType: 'Co-Educational',
    medium: 'English',
    classesOffered: 'LKG to Class 12',
    website: '',
    employeeLimit: 25,
    subscriptionPlan: '',
    billingCycle: 'monthly',
    status: 'active',
    adminName: '',
    adminEmail: '',
    adminPhone: '',
    adminPassword: '',
  });

  useEffect(() => {
    let active = true;
    const loadPlans = async () => {
      try {
        const { data } = await api.get('/organizations/plans/options');
        if (active && data.success) {
          setPlans(data.data || []);
        }
      } catch {
        // Plans may not exist yet
      }
    };
    loadPlans();
    return () => {
      active = false;
    };
  }, [api]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => {
      const next = { ...prev, [name]: value };
      if (name === 'subscriptionPlan' && value) {
        const matched = plans.find((p) => p._id === value);
        if (matched) next.employeeLimit = matched.employeeLimit;
      }
      return next;
    });
    if (error) setError('');
  };

  const handleLogoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('School logo image must be 2 MB or smaller.');
      return;
    }
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const payload = new FormData();
      payload.append('companyName', form.companyName.trim());
      payload.append('companyEmail', form.companyEmail.trim());
      payload.append('phoneNumber', form.phoneNumber.trim());
      payload.append('address', form.address.trim());
      payload.append('industry', 'Education');
      payload.append('principalName', form.principalName.trim());
      payload.append('board', form.board);
      payload.append('affiliationNumber', form.affiliationNumber.trim());
      payload.append('establishedYear', form.establishedYear.trim());
      payload.append('schoolType', form.schoolType);
      payload.append('medium', form.medium);
      payload.append('classesOffered', form.classesOffered.trim());
      payload.append('website', form.website.trim());
      payload.append('employeeLimit', String(form.employeeLimit || 25));
      payload.append('status', form.status);
      payload.append('billingCycle', form.billingCycle);
      if (form.subscriptionPlan) {
        payload.append('subscriptionPlan', form.subscriptionPlan);
      }
      if (logoFile) {
        payload.append('logo', logoFile);
      }
      if (createAdmin) {
        payload.append('adminName', form.adminName.trim());
        payload.append('adminEmail', form.adminEmail.trim());
        payload.append('adminPhone', form.adminPhone.trim());
        payload.append('adminPassword', form.adminPassword);
      }

      await api.post('/organizations', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      navigate('/superadmin/organizations', {
        replace: true,
        state: { toast: `School "${form.companyName.trim()}" bio-data added successfully.` },
      });
    } catch (err) {
      const validationErrors = err.response?.data?.errors;
      if (Array.isArray(validationErrors) && validationErrors.length) {
        setError(validationErrors.map((item) => item.message).join(' • '));
      } else {
        setError(err.response?.data?.message || 'Failed to add school bio-data.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="co-page">
      <header className="co-header">
        <div>
          <h1>Add School (Bio-Data)</h1>
          <p>Register a new school with complete bio-data, board details, and optional School Admin login.</p>
        </div>

        <Link to="/superadmin/organizations" className="co-back-btn">
          <ArrowLeft size={16} />
          <span>Back to Schools</span>
        </Link>
      </header>

      <form className="co-card" onSubmit={handleSubmit}>
        {error && (
          <div className="co-error" role="alert">
            {error}
          </div>
        )}

        <div>
          <h3 className="co-section-title">School Bio-Data</h3>
          <div className="co-grid">
            <div className="co-field span-2">
              <label>School Logo / Emblem (optional, PNG/JPG/WebP, max 2MB)</label>
              <div className="co-logo-row">
                <div className="co-logo-preview">
                  {logoPreview ? (
                    <img src={logoPreview} alt="School logo preview" />
                  ) : (
                    <ImagePlus size={22} />
                  )}
                </div>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleLogoChange}
                />
              </div>
            </div>

            <div className="co-field">
              <label htmlFor="co-companyName">School Name *</label>
              <input
                id="co-companyName"
                name="companyName"
                value={form.companyName}
                onChange={handleChange}
                placeholder="Sunrise Public School"
                required
              />
            </div>

            <div className="co-field">
              <label htmlFor="co-companyEmail">School Email *</label>
              <input
                id="co-companyEmail"
                name="companyEmail"
                type="email"
                value={form.companyEmail}
                onChange={handleChange}
                placeholder="info@sunriseschool.edu"
                required
              />
            </div>

            <div className="co-field">
              <label htmlFor="co-phoneNumber">School Phone Number</label>
              <input
                id="co-phoneNumber"
                name="phoneNumber"
                value={form.phoneNumber}
                onChange={handleChange}
                placeholder="+91 98765 43210"
              />
            </div>

            <div className="co-field">
              <label htmlFor="co-principalName">Principal / Headmaster Name</label>
              <input
                id="co-principalName"
                name="principalName"
                value={form.principalName}
                onChange={handleChange}
                placeholder="Dr. Rajesh Verma"
              />
            </div>

            <div className="co-field">
              <label htmlFor="co-board">School Board</label>
              <select id="co-board" name="board" value={form.board} onChange={handleChange}>
                {BOARDS.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>

            <div className="co-field">
              <label htmlFor="co-affiliationNumber">Affiliation / UDISE Code</label>
              <input
                id="co-affiliationNumber"
                name="affiliationNumber"
                value={form.affiliationNumber}
                onChange={handleChange}
                placeholder="CBSE/AFF/2130456"
              />
            </div>

            <div className="co-field">
              <label htmlFor="co-establishedYear">Established Year</label>
              <input
                id="co-establishedYear"
                name="establishedYear"
                value={form.establishedYear}
                onChange={handleChange}
                placeholder="1998"
              />
            </div>

            <div className="co-field">
              <label htmlFor="co-schoolType">School Type</label>
              <select id="co-schoolType" name="schoolType" value={form.schoolType} onChange={handleChange}>
                {SCHOOL_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div className="co-field">
              <label htmlFor="co-medium">Medium of Instruction</label>
              <select id="co-medium" name="medium" value={form.medium} onChange={handleChange}>
                {MEDIUMS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            <div className="co-field">
              <label htmlFor="co-classesOffered">Classes Offered</label>
              <input
                id="co-classesOffered"
                name="classesOffered"
                value={form.classesOffered}
                onChange={handleChange}
                placeholder="LKG to Class 12"
              />
            </div>

            <div className="co-field span-2">
              <label htmlFor="co-website">School Website (optional)</label>
              <input
                id="co-website"
                name="website"
                value={form.website}
                onChange={handleChange}
                placeholder="https://sunriseschool.edu"
              />
            </div>

            <div className="co-field span-2">
              <label htmlFor="co-address">Full School Address</label>
              <textarea
                id="co-address"
                name="address"
                value={form.address}
                onChange={handleChange}
                placeholder="Campus address, street, city, state, PIN code"
              />
            </div>
          </div>
        </div>

        <div>
          <h3 className="co-section-title">Subscription Plan &amp; Teacher Limit</h3>
          <div className="co-grid">
            <div className="co-field">
              <label htmlFor="co-plan">Subscription Plan</label>
              <select
                id="co-plan"
                name="subscriptionPlan"
                value={form.subscriptionPlan}
                onChange={handleChange}
              >
                <option value="">Trial (No plan yet)</option>
                {plans.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} — ₹{p.monthlyPrice}/mo ({p.employeeLimit} teachers/staff)
                  </option>
                ))}
              </select>
            </div>

            <div className="co-field">
              <label htmlFor="co-billing">Billing Cycle</label>
              <select
                id="co-billing"
                name="billingCycle"
                value={form.billingCycle}
                onChange={handleChange}
              >
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>

            <div className="co-field">
              <label htmlFor="co-limit">Teacher / Staff Limit *</label>
              <input
                id="co-limit"
                name="employeeLimit"
                type="number"
                min={1}
                max={100000}
                value={form.employeeLimit}
                onChange={handleChange}
                required
              />
            </div>

            <div className="co-field">
              <label htmlFor="co-status">School Account Status</label>
              <select id="co-status" name="status" value={form.status} onChange={handleChange}>
                <option value="active">Active</option>
                <option value="pending">Pending</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>
          </div>
        </div>

        <div>
          <div className="co-section-title">
            <span>Initial School Admin Account</span>
            <label className="co-toggle-check">
              <input
                type="checkbox"
                checked={createAdmin}
                onChange={(e) => setCreateAdmin(e.target.checked)}
              />
              <span>Create School Admin login now</span>
            </label>
          </div>

          {createAdmin && (
            <div className="co-grid">
              <div className="co-field">
                <label htmlFor="co-adminName">School Admin Name *</label>
                <input
                  id="co-adminName"
                  name="adminName"
                  value={form.adminName}
                  onChange={handleChange}
                  placeholder="Priya Sharma"
                  required={createAdmin}
                />
              </div>

              <div className="co-field">
                <label htmlFor="co-adminEmail">School Admin Email *</label>
                <input
                  id="co-adminEmail"
                  name="adminEmail"
                  type="email"
                  value={form.adminEmail}
                  onChange={handleChange}
                  placeholder="admin@sunriseschool.edu"
                  required={createAdmin}
                />
              </div>

              <div className="co-field">
                <label htmlFor="co-adminPhone">Admin Phone</label>
                <input
                  id="co-adminPhone"
                  name="adminPhone"
                  value={form.adminPhone}
                  onChange={handleChange}
                  placeholder="+91 98765 00000"
                />
              </div>

              <div className="co-field">
                <label htmlFor="co-adminPassword">Temporary Password *</label>
                <input
                  id="co-adminPassword"
                  name="adminPassword"
                  type="password"
                  value={form.adminPassword}
                  onChange={handleChange}
                  placeholder="Min 8 chars, upper, lower & number"
                  required={createAdmin}
                />
              </div>
            </div>
          )}
        </div>

        <div className="co-actions">
          <button
            type="button"
            className="co-btn-secondary"
            onClick={() => navigate('/superadmin/organizations')}
          >
            Cancel
          </button>
          <button type="submit" className="co-btn-primary" disabled={submitting}>
            {submitting ? 'Saving School...' : 'Save School Bio-Data'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateOrganization;
