import React, { useCallback, useEffect, useState } from 'react';
import { Plus, MessageSquare } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Model from '../../components/common/Model';
import Loader from '../../components/common/Loader';
import './CSS/Support.css';

const Support = () => {
  const { api } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [superAdmins, setSuperAdmins] = useState([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [toast, setToast] = useState(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [activeTicket, setActiveTicket] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    organizationId: '',
    subject: '',
    category: 'support',
    priority: 'medium',
    description: '',
  });

  const showToast = (text, type = 'success') => setToast({ text, type });

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (priorityFilter) params.set('priority', priorityFilter);

      const { data } = await api.get(`/notifications/tickets?${params.toString()}`);
      if (data.success) {
        setTickets(data.data || []);
        setOrganizations(data.meta?.organizations || []);
        setSuperAdmins(data.meta?.superAdmins || []);
        if (activeTicket) {
          const updated = (data.data || []).find((t) => t._id === activeTicket._id);
          if (updated) setActiveTicket(updated);
        }
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load tickets.', 'error');
    } finally {
      setLoading(false);
    }
  }, [api, statusFilter, priorityFilter, activeTicket?._id]);

  useEffect(() => {
    fetchTickets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, priorityFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/notifications/tickets', form);
      showToast(data.message || 'Ticket created.');
      setCreateOpen(false);
      setForm({ organizationId: '', subject: '', category: 'support', priority: 'medium', description: '' });
      fetchTickets();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to create ticket.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const updateTicketField = async (ticketId, payload) => {
    try {
      await api.patch(`/notifications/tickets/${ticketId}`, payload);
      showToast('Ticket updated.');
      fetchTickets();
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed.', 'error');
    }
  };

  const handleReply = async (e) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim()) return;
    setBusy(true);
    try {
      await api.post(`/notifications/tickets/${activeTicket._id}/reply`, { message: replyText.trim() });
      setReplyText('');
      showToast('Reply sent.');
      fetchTickets();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to send reply.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="sup-page">
      <header className="sup-header">
        <div>
          <h1>Support &amp; Complaints</h1>
          <p>Assign customer tickets, prioritize issues, reply in threads, and resolve complaints.</p>
        </div>

        <button type="button" className="sup-btn-primary" onClick={() => setCreateOpen(true)}>
          <Plus size={16} />
          <span>New Ticket</span>
        </button>
      </header>

      {toast && (
        <div className={`sup-toast ${toast.type === 'error' ? 'error' : ''}`}>
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)}>
            ✕
          </button>
        </div>
      )}

      <section className="sup-card">
        <div className="sup-toolbar">
          <select
            className="sup-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="waiting_customer">Waiting Customer</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>

          <select
            className="sup-select"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
        </div>

        {loading ? (
          <Loader label="Loading support tickets..." />
        ) : tickets.length === 0 ? (
          <div className="sup-empty">No support tickets or complaints recorded yet.</div>
        ) : (
          <div className="sup-table-wrap">
            <table className="sup-table">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Organization</th>
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Assignee</th>
                  <th>Status</th>
                  <th>Thread</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((t) => (
                  <tr key={t._id}>
                    <td>
                      <strong>{t.ticketCode}</strong>
                      <div style={{ fontSize: '0.79rem', color: 'var(--text-secondary)' }}>
                        {t.subject}
                      </div>
                    </td>
                    <td>{t.organizationId?.companyName || 'Platform'}</td>
                    <td style={{ textTransform: 'capitalize' }}>
                      {String(t.category || '').replaceAll('_', ' ')}
                    </td>
                    <td>
                      <select
                        className="sup-select"
                        style={{ height: 32 }}
                        value={t.priority}
                        onChange={(e) => updateTicketField(t._id, { priority: e.target.value })}
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                      </select>
                    </td>
                    <td>
                      <select
                        className="sup-select"
                        style={{ height: 32 }}
                        value={t.assignedTo?._id || ''}
                        onChange={(e) => updateTicketField(t._id, { assignedTo: e.target.value })}
                      >
                        <option value="">Unassigned</option>
                        {superAdmins.map((a) => (
                          <option key={a._id} value={a._id}>
                            {a.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <select
                        className="sup-select"
                        style={{ height: 32 }}
                        value={t.status}
                        onChange={(e) => updateTicketField(t._id, { status: e.target.value })}
                      >
                        <option value="open">Open</option>
                        <option value="in_progress">In Progress</option>
                        <option value="waiting_customer">Waiting</option>
                        <option value="resolved">Resolved</option>
                        <option value="closed">Closed</option>
                      </select>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="sup-btn-secondary"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 10px' }}
                        onClick={() => setActiveTicket(t)}
                      >
                        <MessageSquare size={14} />
                        <span>{t.replies?.length || 0}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Create Ticket Modal */}
      <Model
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Log Support Ticket / Complaint"
        footer={
          <>
            <button type="button" className="sup-btn-secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" form="ticket-form" className="sup-btn-primary" disabled={busy}>
              {busy ? 'Creating...' : 'Create Ticket'}
            </button>
          </>
        }
      >
        <form id="ticket-form" className="sup-form" onSubmit={handleCreate}>
          <div className="sup-field">
            <label>Organization</label>
            <select
              value={form.organizationId}
              onChange={(e) => setForm((p) => ({ ...p, organizationId: e.target.value }))}
            >
              <option value="">General / Platform</option>
              {organizations.map((o) => (
                <option key={o._id} value={o._id}>
                  {o.companyName}
                </option>
              ))}
            </select>
          </div>
          <div className="sup-field">
            <label>Subject *</label>
            <input
              value={form.subject}
              onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
              required
            />
          </div>
          <div className="sup-field">
            <label>Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
            >
              <option value="support">Support</option>
              <option value="complaint">Complaint</option>
              <option value="billing">Billing</option>
              <option value="technical">Technical</option>
              <option value="feature_request">Feature Request</option>
            </select>
          </div>
          <div className="sup-field">
            <label>Priority</label>
            <select
              value={form.priority}
              onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
          <div className="sup-field">
            <label>Description *</label>
            <textarea
              rows={4}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              required
            />
          </div>
        </form>
      </Model>

      {/* Ticket Thread Modal */}
      <Model
        isOpen={Boolean(activeTicket)}
        onClose={() => setActiveTicket(null)}
        title={activeTicket ? `${activeTicket.ticketCode} — ${activeTicket.subject}` : 'Ticket'}
        size="lg"
        footer={
          <button
            type="button"
            className="sup-btn-secondary"
            onClick={() => setActiveTicket(null)}
          >
            Close
          </button>
        }
      >
        {activeTicket && (
          <div>
            <div className="sup-msg" style={{ marginBottom: 14 }}>
              <div className="sup-msg-meta">
                Original Description •{' '}
                <span className={`sup-badge ${activeTicket.status}`}>
                  {activeTicket.status.replaceAll('_', ' ')}
                </span>
              </div>
              <div>{activeTicket.description}</div>
            </div>

            <div className="sup-thread">
              {(activeTicket.replies || []).map((r) => (
                <div key={r._id} className="sup-msg">
                  <div className="sup-msg-meta">
                    <strong>{r.senderName}</strong> ({r.senderRole}) •{' '}
                    {new Date(r.createdAt).toLocaleString('en-IN')}
                  </div>
                  <div>{r.message}</div>
                </div>
              ))}
            </div>

            <form className="sup-form" onSubmit={handleReply}>
              <div className="sup-field">
                <label>Post Reply</label>
                <textarea
                  rows={3}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write your response..."
                  required
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                <button
                  type="button"
                  className="sup-btn-secondary"
                  onClick={() =>
                    updateTicketField(activeTicket._id, {
                      status: activeTicket.status === 'closed' ? 'open' : 'closed',
                    })
                  }
                >
                  {activeTicket.status === 'closed' ? 'Reopen Ticket' : 'Close Ticket'}
                </button>
                <button type="submit" className="sup-btn-primary" disabled={busy}>
                  {busy ? 'Sending...' : 'Send Reply'}
                </button>
              </div>
            </form>
          </div>
        )}
      </Model>
    </div>
  );
};

export default Support;
