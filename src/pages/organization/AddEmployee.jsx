import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import './CSS/AddEmployee.css';

const SUBJECT_OPTIONS = [
  'Hindi',
  'English',
  'Mathematics',
  'Science',
  'Social Science',
  'Physics',
  'Chemistry',
  'Biology',
  'Computer Science',
  'Sanskrit',
  'Commerce',
  'Accountancy',
  'Economics',
];

const AddEmployee = () => {
  const { api } = useAuth();
  const navigate = useNavigate();

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [selectedSubjects, setSelectedSubjects] = useState([]);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    qualification: '',
    designation: 'Teacher',
    department: 'Academics',
    salary: '',
    assignedSubjects: '',
  });

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError('');
  };

  const toggleSubject = (sub) => {
    setSelectedSubjects((prev) =>
      prev.includes(sub) ? prev.filter((s) => s !== sub) : [...prev, sub]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const manual = form.assignedSubjects
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const mergedSubjects = [...new Set([...selectedSubjects, ...manual])];

      await api.post('/organizations/me/teachers', {
        ...form,
        assignedSubjects: mergedSubjects,
      });

      navigate('/organization/employees', {
        state: { toast: `Teacher "${form.name}" created successfully.` },
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create teacher.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="addemp-page">
      <header className="addemp-head">
        <div>
          <Link to="/organization/employees" className="addemp-back">
            <ArrowLeft size={16} /> Back to Teachers
          </Link>
          <h1>Add New Teacher</h1>
          <p>Create a Teacher account with login ID, password, and assigned school subjects.</p>
        </div>
      </header>

      <form className="addemp-card" onSubmit={handleSubmit}>
        {error && (
          <div className="addemp-error" role="alert">
            {error}
          </div>
        )}

        <div className="addemp-grid">
          <div className="addemp-field">
            <label>Full Name *</label>
            <input name="name" value={form.name} onChange={handleChange} placeholder="e.g. Priya Sharma" required />
          </div>
          <div className="addemp-field">
            <label>Email ID (Login Username) *</label>
            <input type="email" name="email" value={form.email} onChange={handleChange} placeholder="priya@school.edu" required />
          </div>
          <div className="addemp-field">
            <label>Phone Number</label>
            <input name="phone" value={form.phone} onChange={handleChange} placeholder="+91 9876543210" />
          </div>
          <div className="addemp-field">
            <label>Login Password *</label>
            <input type="password" name="password" value={form.password} onChange={handleChange} placeholder="Min 8 chars, upper/lower/number" required />
          </div>
          <div className="addemp-field">
            <label>Qualification</label>
            <input name="qualification" value={form.qualification} onChange={handleChange} placeholder="M.Sc., B.Ed." />
          </div>
          <div className="addemp-field">
            <label>Designation</label>
            <input name="designation" value={form.designation} onChange={handleChange} placeholder="Senior Teacher / PGT / TGT" />
          </div>
          <div className="addemp-field">
            <label>Monthly Salary (₹) *</label>
            <input
              type="number"
              min="0"
              step="0.01"
              name="salary"
              value={form.salary}
              onChange={handleChange}
              placeholder="e.g. 25000"
              required
            />
          </div>

          <div className="addemp-field" style={{ gridColumn: '1 / -1' }}>
            <label>Select Subjects (Quick Toggle)</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginTop: 4 }}>
              {SUBJECT_OPTIONS.map((sub) => {
                const active = selectedSubjects.includes(sub);
                return (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => toggleSubject(sub)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 999,
                      border: `1px solid ${active ? 'var(--color-primary)' : 'var(--border-color)'}`,
                      background: active ? 'var(--color-primary)' : 'var(--bg-surface-muted)',
                      color: active ? '#fff' : 'var(--text-primary)',
                      fontSize: '0.79rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {sub}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="addemp-field" style={{ gridColumn: '1 / -1' }}>
            <label>Additional Subjects (comma separated)</label>
            <input
              name="assignedSubjects"
              value={form.assignedSubjects}
              onChange={handleChange}
              placeholder="Sanskrit, Moral Science"
            />
          </div>
        </div>

        <button type="submit" className="addemp-submit" disabled={submitting}>
          <UserPlus size={16} />
          <span>{submitting ? 'Creating Teacher...' : 'Create Teacher Account'}</span>
        </button>
      </form>
    </div>
  );
};

export default AddEmployee;
