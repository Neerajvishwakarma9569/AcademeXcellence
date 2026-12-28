import React, { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  MessageSquare,
  CalendarClock,
  Send,
  GraduationCap,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Loader from '../../components/common/Loader';
import './CSS/ParentCommunication.css';

const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

const ParentCommunication = () => {
  const { api } = useAuth();
  const { selectedChild, selectedChildId } = useOutletContext() || {};

  const [tab, setTab] = useState('messages');
  const [teachers, setTeachers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);

  const [msgForm, setMsgForm] = useState({
    teacherId: '',
    category: 'message',
    subject: '',
    body: '',
  });

  const [mtgForm, setMtgForm] = useState({
    teacherId: '',
    preferredDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    preferredTime: '10:30',
    mode: 'in_person',
    agenda: '',
  });

  const loadAll = useCallback(async () => {
    if (!selectedChildId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [tRes, mRes, mtRes] = await Promise.all([
        api.get(`/parent/teachers/${selectedChildId}`),
        api.get(`/parent/messages?studentId=${selectedChildId}`),
        api.get(`/parent/meetings?studentId=${selectedChildId}`),
      ]);
      const tList = tRes.data?.data || [];
      setTeachers(tList);
      setMessages(mRes.data?.data || []);
      setMeetings(mtRes.data?.data || []);
      if (tList.length > 0) {
        setMsgForm((p) => ({ ...p, teacherId: p.teacherId || tList[0]._id }));
        setMtgForm((p) => ({ ...p, teacherId: p.teacherId || tList[0]._id }));
      }
    } catch (err) {
      setToast({ type: 'error', text: err.response?.data?.message || 'Unable to load communication data.' });
    } finally {
      setLoading(false);
    }
  }, [api, selectedChildId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    setBusy(true);
    setToast(null);
    try {
      const { data } = await api.post('/parent/messages', {
        studentId: selectedChildId,
        ...msgForm,
      });
      setToast({ type: 'success', text: data?.message || 'Message sent.' });
      setMsgForm((p) => ({ ...p, subject: '', body: '' }));
      loadAll();
    } catch (err) {
      setToast({ type: 'error', text: err.response?.data?.message || 'Could not send message.' });
    } finally {
      setBusy(false);
    }
  };

  const handleRequestMeeting = async (e) => {
    e.preventDefault();
    setBusy(true);
    setToast(null);
    try {
      const { data } = await api.post('/parent/meetings', {
        studentId: selectedChildId,
        ...mtgForm,
      });
      setToast({ type: 'success', text: data?.message || 'Meeting requested.' });
      setMtgForm((p) => ({ ...p, agenda: '' }));
      loadAll();
    } catch (err) {
      setToast({ type: 'error', text: err.response?.data?.message || 'Could not request meeting.' });
    } finally {
      setBusy(false);
    }
  };

  if (!selectedChildId) {
    return (
      <div className="pcom-empty">
        <MessageSquare size={36} />
        <h3>No Student Selected</h3>
        <p>Link a student account to communicate with assigned teachers.</p>
      </div>
    );
  }

  return (
    <div className="pcom-page">
      <header className="pcom-head">
        <div>
          <h1>Teacher Communication — {selectedChild?.name || 'Student'}</h1>
          <p>Message authorized class teachers, submit feedback, or request parent-teacher meetings.</p>
        </div>
        <div className="pcom-tabs">
          <button
            type="button"
            className={`pcom-tab ${tab === 'messages' ? 'active' : ''}`}
            onClick={() => setTab('messages')}
          >
            <MessageSquare size={14} /> Messages ({messages.length})
          </button>
          <button
            type="button"
            className={`pcom-tab ${tab === 'meetings' ? 'active' : ''}`}
            onClick={() => setTab('meetings')}
          >
            <CalendarClock size={14} /> Meetings ({meetings.length})
          </button>
        </div>
      </header>

      {toast && (
        <div className={`pcom-toast ${toast.type}`}>
          {toast.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)}>✕</button>
        </div>
      )}

      {loading ? (
        <Loader label="Loading teachers & conversations..." />
      ) : tab === 'messages' ? (
        <div className="pcom-grid">
          <form className="pcom-card" onSubmit={handleSendMessage}>
            <h2><Send size={16} /> Send Message / Feedback</h2>
            <div className="pcom-field">
              <label>Assigned Teacher *</label>
              <select
                value={msgForm.teacherId}
                onChange={(e) => setMsgForm((p) => ({ ...p, teacherId: e.target.value }))}
                required
              >
                <option value="">-- Select Teacher --</option>
                {teachers.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.name} {t.isClassTeacher ? '(Class Teacher)' : ''}
                    {t.subjects?.length ? ` — ${t.subjects.join(', ')}` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="pcom-field">
              <label>Category</label>
              <select
                value={msgForm.category}
                onChange={(e) => setMsgForm((p) => ({ ...p, category: e.target.value }))}
              >
                <option value="message">General Message</option>
                <option value="feedback">Feedback</option>
                <option value="complaint">Complaint / Concern</option>
              </select>
            </div>
            <div className="pcom-field">
              <label>Subject</label>
              <input
                value={msgForm.subject}
                onChange={(e) => setMsgForm((p) => ({ ...p, subject: e.target.value }))}
                placeholder="e.g. Homework query or attendance note"
              />
            </div>
            <div className="pcom-field">
              <label>Message *</label>
              <textarea
                rows={4}
                value={msgForm.body}
                onChange={(e) => setMsgForm((p) => ({ ...p, body: e.target.value }))}
                placeholder="Write your message to the teacher..."
                required
              />
            </div>
            <button type="submit" className="pcom-btn-pri" disabled={busy || teachers.length === 0}>
              <Send size={14} /> {busy ? 'Sending...' : 'Send Message'}
            </button>

            <div className="pcom-teacher-strip">
              <h4><GraduationCap size={14} /> Authorized Teachers ({teachers.length})</h4>
              {teachers.length === 0 ? (
                <p className="pcom-muted">No teachers assigned to this class yet.</p>
              ) : (
                teachers.map((t) => (
                  <div key={t._id} className="pcom-t-row">
                    <strong>{t.name}</strong>
                    <span>{t.isClassTeacher ? 'Class Teacher' : t.subjects.join(', ') || 'Teacher'}</span>
                  </div>
                ))
              )}
            </div>
          </form>

          <section className="pcom-card">
            <h2>Conversation History</h2>
            {messages.length === 0 ? (
              <p className="pcom-muted">No messages yet. Start a conversation with your child&apos;s teacher.</p>
            ) : (
              <div className="pcom-list">
                {messages.map((m) => (
                  <article key={m._id} className={`pcom-msg ${m.senderRole === 'PARENT' ? 'sent' : 'received'}`}>
                    <div className="pcom-msg-top">
                      <strong>
                        {m.senderRole === 'PARENT' ? `To: ${m.teacherId?.name || 'Teacher'}` : `From: ${m.teacherId?.name || 'School'}`}
                      </strong>
                      <span className="pcom-cat">{m.category}</span>
                    </div>
                    {m.subject && <div className="pcom-msg-sub">{m.subject}</div>}
                    <p>{m.body}</p>
                    <small>{formatDate(m.createdAt)}</small>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="pcom-grid">
          <form className="pcom-card" onSubmit={handleRequestMeeting}>
            <h2><CalendarClock size={16} /> Request Parent-Teacher Meeting</h2>
            <div className="pcom-field">
              <label>Teacher *</label>
              <select
                value={mtgForm.teacherId}
                onChange={(e) => setMtgForm((p) => ({ ...p, teacherId: e.target.value }))}
                required
              >
                <option value="">-- Select Teacher --</option>
                {teachers.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.name} {t.isClassTeacher ? '(Class Teacher)' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="pcom-row2">
              <div className="pcom-field">
                <label>Preferred Date *</label>
                <input
                  type="date"
                  value={mtgForm.preferredDate}
                  onChange={(e) => setMtgForm((p) => ({ ...p, preferredDate: e.target.value }))}
                  required
                />
              </div>
              <div className="pcom-field">
                <label>Time</label>
                <input
                  type="time"
                  value={mtgForm.preferredTime}
                  onChange={(e) => setMtgForm((p) => ({ ...p, preferredTime: e.target.value }))}
                />
              </div>
            </div>
            <div className="pcom-field">
              <label>Meeting Mode</label>
              <select
                value={mtgForm.mode}
                onChange={(e) => setMtgForm((p) => ({ ...p, mode: e.target.value }))}
              >
                <option value="in_person">In-Person (School)</option>
                <option value="phone">Phone Call</option>
                <option value="online">Online Call</option>
              </select>
            </div>
            <div className="pcom-field">
              <label>Agenda *</label>
              <textarea
                rows={3}
                value={mtgForm.agenda}
                onChange={(e) => setMtgForm((p) => ({ ...p, agenda: e.target.value }))}
                placeholder="Topics to discuss in the meeting..."
                required
              />
            </div>
            <button type="submit" className="pcom-btn-pri" disabled={busy || teachers.length === 0}>
              <CalendarClock size={14} /> {busy ? 'Submitting...' : 'Request Meeting'}
            </button>
          </form>

          <section className="pcom-card">
            <h2>Meeting Requests &amp; Schedules</h2>
            {meetings.length === 0 ? (
              <p className="pcom-muted">No meeting requests scheduled yet.</p>
            ) : (
              <div className="pcom-list">
                {meetings.map((mt) => (
                  <article key={mt._id} className="pcom-msg">
                    <div className="pcom-msg-top">
                      <strong>{mt.teacherId?.name || 'Teacher'}</strong>
                      <span className={`pcom-badge ${mt.status}`}>{mt.status}</span>
                    </div>
                    <div className="pcom-msg-sub">
                      {formatDate(mt.preferredDate)} &bull; {mt.preferredTime} &bull; {mt.mode.replace('_', ' ')}
                    </div>
                    <p>{mt.agenda}</p>
                    {mt.responseNotes && <small>Teacher Notes: {mt.responseNotes}</small>}
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};

export default ParentCommunication;
