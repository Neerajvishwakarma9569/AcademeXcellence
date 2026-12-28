import React, { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  BookOpen,
  FileDown,
  Clock,
  CheckCircle2,
  AlertTriangle,
  MessageSquare,
  X,
  Eye,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Loader from '../../components/common/Loader';
import './CSS/ParentHomework.css';

const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

const ParentHomework = () => {
  const { api } = useAuth();
  const { selectedChild, selectedChildId } = useOutletContext() || {};

  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState({ total: 0, pending: 0, overdue: 0, submitted: 0, reviewed: 0 });
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [subjectFilter, setSubjectFilter] = useState('');
  const [kindFilter, setKindFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadHomework = useCallback(async () => {
    if (!selectedChildId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      if (subjectFilter) qs.set('subject', subjectFilter);
      if (kindFilter) qs.set('kind', kindFilter);
      if (statusFilter) qs.set('status', statusFilter);
      const { data } = await api.get(`/parent/homework/${selectedChildId}?${qs.toString()}`);
      if (data?.success) {
        setItems(data.data || []);
        setCounts(data.counts || {});
        setSubjects(data.subjects || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load homework & assignments.');
    } finally {
      setLoading(false);
    }
  }, [api, selectedChildId, subjectFilter, kindFilter, statusFilter]);

  useEffect(() => {
    loadHomework();
  }, [loadHomework]);

  const openDetail = async (hw) => {
    setDetail(hw);
    setDetailLoading(true);
    try {
      const { data } = await api.get(`/parent/homework/${selectedChildId}/${hw._id}`);
      if (data?.success && data.data) setDetail(data.data);
    } catch {
      // Keep card preview visible
    } finally {
      setDetailLoading(false);
    }
  };

  if (!selectedChildId) {
    return (
      <div className="phw-empty">
        <BookOpen size={36} />
        <h3>No Student Selected</h3>
        <p>Link a student account to view assigned homework and assignments.</p>
      </div>
    );
  }

  return (
    <div className="phw-page">
      <header className="phw-head">
        <div>
          <h1>Homework &amp; Assignments — {selectedChild?.name || 'Student'}</h1>
          <p>Subject-wise coursework, deadlines, downloadable attachments &amp; teacher feedback.</p>
        </div>
        <div className="phw-filters">
          <select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} aria-label="Filter by subject">
            <option value="">All Subjects</option>
            {subjects.map((sub) => (
              <option key={sub} value={sub}>{sub}</option>
            ))}
          </select>
          <select value={kindFilter} onChange={(e) => setKindFilter(e.target.value)} aria-label="Filter by type">
            <option value="">All Types</option>
            <option value="homework">Homework</option>
            <option value="assignment">Assignment</option>
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status">
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="overdue">Overdue</option>
            <option value="submitted">Submitted</option>
            <option value="reviewed">Reviewed</option>
          </select>
        </div>
      </header>

      {error && <div className="phw-error">{error}</div>}

      <section className="phw-kpis">
        <div className="phw-kpi"><span>Total</span><strong>{counts.total ?? 0}</strong></div>
        <div className="phw-kpi pending"><span>Pending</span><strong>{counts.pending ?? 0}</strong></div>
        <div className="phw-kpi overdue"><span>Overdue</span><strong>{counts.overdue ?? 0}</strong></div>
        <div className="phw-kpi submitted"><span>Submitted</span><strong>{counts.submitted ?? 0}</strong></div>
        <div className="phw-kpi reviewed"><span>Reviewed</span><strong>{counts.reviewed ?? 0}</strong></div>
      </section>

      {loading ? (
        <Loader label="Loading homework & assignments..." />
      ) : items.length === 0 ? (
        <div className="phw-empty">
          <BookOpen size={36} />
          <h3>No Homework Found</h3>
          <p>There are no matching assignments or homework items for this filter.</p>
        </div>
      ) : (
        <div className="phw-grid">
          {items.map((hw) => (
            <article key={hw._id} className="phw-card">
              <div className="phw-card-top">
                <div className="phw-chips">
                  <span className="phw-chip blue">{hw.subject}</span>
                  <span className="phw-chip">{hw.kind}</span>
                </div>
                <span className={`phw-status ${hw.submissionStatus}`}>
                  {hw.submissionStatus === 'reviewed' && <CheckCircle2 size={12} />}
                  {hw.submissionStatus === 'overdue' && <AlertTriangle size={12} />}
                  {hw.submissionStatus === 'pending' && <Clock size={12} />}
                  {hw.submissionStatus}
                </span>
              </div>

              <h3>{hw.title}</h3>
              {hw.description && <p className="phw-desc">{hw.description}</p>}

              <div className="phw-meta">
                <span><strong>Teacher:</strong> {hw.teacherName}</span>
                <span><strong>Due:</strong> {formatDate(hw.dueDate)}</span>
                <span><strong>Max Marks:</strong> {hw.maxMarks}</span>
              </div>

              {hw.submission?.feedback && (
                <div className="phw-feedback">
                  <MessageSquare size={13} />
                  <span>
                    <strong>Feedback:</strong> {hw.submission.feedback}
                    {hw.submission.marks !== null && ` (${hw.submission.marks}/${hw.maxMarks})`}
                  </span>
                </div>
              )}

              <div className="phw-actions">
                <button type="button" className="phw-btn-sec" onClick={() => openDetail(hw)}>
                  <Eye size={14} /> View Details
                </button>
                {hw.attachmentUrl && (
                  <a href={hw.attachmentUrl} target="_blank" rel="noreferrer" className="phw-btn-pri">
                    <FileDown size={14} /> {hw.attachmentName || 'Attachment'}
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {detail && (
        <div className="phw-modal-backdrop" onClick={() => setDetail(null)}>
          <div className="phw-modal" onClick={(e) => e.stopPropagation()}>
            <div className="phw-modal-head">
              <div>
                <div className="phw-chips">
                  <span className="phw-chip blue">{detail.subject}</span>
                  <span className="phw-chip">{detail.kind}</span>
                </div>
                <h2>{detail.title}</h2>
              </div>
              <button type="button" className="phw-close" onClick={() => setDetail(null)} aria-label="Close">
                <X size={18} />
              </button>
            </div>

            {detailLoading ? (
              <Loader label="Loading details..." />
            ) : (
              <div className="phw-detail-body">
                <div className="phw-detail-meta">
                  <div><span>Teacher</span><strong>{detail.teacherName}</strong></div>
                  <div><span>Due Date</span><strong>{formatDate(detail.dueDate)}</strong></div>
                  <div><span>Max Marks</span><strong>{detail.maxMarks}</strong></div>
                  <div><span>Status</span><strong className="phw-cap">{detail.submissionStatus}</strong></div>
                </div>
                <div className="phw-detail-box">
                  <h4>Description / Instructions</h4>
                  <p>{detail.description || 'No additional instructions provided.'}</p>
                </div>
                {detail.attachmentUrl && (
                  <a href={detail.attachmentUrl} target="_blank" rel="noreferrer" className="phw-btn-pri">
                    <FileDown size={14} /> Download Attachment ({detail.attachmentName || 'file'})
                  </a>
                )}
                {detail.submission ? (
                  <div className="phw-detail-box sub">
                    <h4>Submission &amp; Teacher Feedback</h4>
                    <p><strong>Submitted:</strong> {formatDate(detail.submission.submittedAt)}</p>
                    {detail.submission.marks !== null && (
                      <p><strong>Marks:</strong> {detail.submission.marks} / {detail.maxMarks}</p>
                    )}
                    <p><strong>Feedback:</strong> {detail.submission.feedback || 'Pending review.'}</p>
                  </div>
                ) : (
                  <p className="phw-muted">No submission recorded yet for {selectedChild?.name}.</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ParentHomework;
