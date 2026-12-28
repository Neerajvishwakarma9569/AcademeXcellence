import React, { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Award,
  FileDown,
  TrendingUp,
  BookOpen,
  CalendarDays,
  GraduationCap,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import Loader from '../../components/common/Loader';
import './CSS/ParentAcademics.css';

const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

const ParentAcademics = () => {
  const { api } = useAuth();
  const { selectedChild, selectedChildId } = useOutletContext() || {};

  const [data, setData] = useState(null);
  const [selectedExamName, setSelectedExamName] = useState('');
  const [loading, setLoading] = useState(true);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [error, setError] = useState('');

  const loadResults = useCallback(async () => {
    if (!selectedChildId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/parent/results/${selectedChildId}`);
      if (res.data?.success) {
        setData(res.data);
        const firstExam = res.data.exams?.[0]?.examName || '';
        setSelectedExamName(firstExam);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load academic results.');
    } finally {
      setLoading(false);
    }
  }, [api, selectedChildId]);

  useEffect(() => {
    loadResults();
  }, [loadResults]);

  const handleDownloadReportCard = async (examName = '') => {
    if (!selectedChildId) return;
    setPdfBusy(true);
    setError('');
    try {
      const qs = examName ? `?examName=${encodeURIComponent(examName)}` : '';
      const res = await api.get(`/parent/report-card/${selectedChildId}${qs}`, {
        responseType: 'blob',
      });
      const slug = String(selectedChild?.name || 'student')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-');
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `report-card-${slug}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.message || 'No published results available for PDF report card.');
    } finally {
      setPdfBusy(false);
    }
  };

  if (!selectedChildId) {
    return (
      <div className="pac-empty">
        <Award size={36} />
        <h3>No Student Selected</h3>
        <p>Link a child account to view examination results and report cards.</p>
      </div>
    );
  }

  if (loading) return <Loader label="Loading academic performance..." />;

  const summary = data?.summary || {};
  const exams = data?.exams || [];
  const upcomingExams = data?.upcomingExams || [];
  const activeExam = exams.find((e) => e.examName === selectedExamName) || exams[0] || null;

  return (
    <div className="pac-page">
      <header className="pac-head">
        <div>
          <h1>Academic Performance — {selectedChild?.name || 'Student'}</h1>
          <p>Published examination results, subject-wise grades, teacher remarks &amp; report cards.</p>
        </div>
        {exams.length > 0 && (
          <button
            type="button"
            className="pac-btn-pri"
            disabled={pdfBusy}
            onClick={() => handleDownloadReportCard(activeExam?.examName || '')}
          >
            <FileDown size={15} /> {pdfBusy ? 'Generating PDF...' : 'Download Report Card (PDF)'}
          </button>
        )}
      </header>

      {error && <div className="pac-error">{error}</div>}

      <section className="pac-kpis">
        <div className="pac-kpi blue">
          <TrendingUp size={18} />
          <div><span>Overall Percentage</span><strong>{summary.overallPercentage ?? 0}%</strong></div>
        </div>
        <div className="pac-kpi success">
          <Award size={18} />
          <div><span>Overall Grade</span><strong>{summary.overallGrade || '—'}</strong></div>
        </div>
        <div className="pac-kpi indigo">
          <GraduationCap size={18} />
          <div><span>Published Exams</span><strong>{summary.examsPublished ?? 0}</strong></div>
        </div>
        <div className="pac-kpi sky">
          <BookOpen size={18} />
          <div>
            <span>Best Subject</span>
            <strong>{summary.bestSubject ? `${summary.bestSubject.subject} (${summary.bestSubject.percentage}%)` : '—'}</strong>
          </div>
        </div>
      </section>

      {exams.length === 0 ? (
        <div className="pac-empty">
          <Award size={36} />
          <h3>No Published Results Yet</h3>
          <p>Only results officially published (approved) by the school are displayed here.</p>
        </div>
      ) : (
        <>
          <div className="pac-exam-tabs">
            {exams.map((ex) => (
              <button
                key={ex.examName}
                type="button"
                className={`pac-tab ${activeExam?.examName === ex.examName ? 'active' : ''}`}
                onClick={() => setSelectedExamName(ex.examName)}
              >
                {ex.examName} ({ex.percentage}%)
              </button>
            ))}
          </div>

          {activeExam && (
            <div className="pac-grid">
              <section className="pac-card">
                <div className="pac-card-head">
                  <div>
                    <h2>{activeExam.examName} — Subject-wise Marks</h2>
                    <p>
                      Total: {activeExam.totalObtained} / {activeExam.totalMax} &bull;{' '}
                      {activeExam.percentage}% (Grade {activeExam.grade})
                    </p>
                  </div>
                </div>
                <div className="pac-table-wrap">
                  <table className="pac-table">
                    <thead>
                      <tr>
                        <th>Subject</th>
                        <th>Marks</th>
                        <th>%</th>
                        <th>Grade</th>
                        <th>Teacher Remarks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeExam.subjects.map((s) => (
                        <tr key={s._id}>
                          <td><strong>{s.subject}</strong></td>
                          <td>{s.obtainedMarks} / {s.maxMarks}</td>
                          <td>{s.percentage}%</td>
                          <td><span className="pac-grade">{s.grade}</span></td>
                          <td>{s.remarks || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="pac-card">
                <h2>Score Visualization (%)</h2>
                <div className="pac-chart">
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={activeExam.subjects}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                      <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="percentage" name="Score %" fill="#2563eb" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>
            </div>
          )}
        </>
      )}

      {upcomingExams.length > 0 && (
        <section className="pac-card">
          <h2><CalendarDays size={16} /> Upcoming Examination Schedule</h2>
          <div className="pac-up-list">
            {upcomingExams.map((ex) => (
              <div key={ex._id} className="pac-up-item">
                <div>
                  <strong>{ex.examName} — {ex.subject}</strong>
                  <span>Max Marks: {ex.maxMarks}{ex.instructions ? ` • ${ex.instructions}` : ''}</span>
                </div>
                <span className="pac-date-chip">{formatDate(ex.examDate)}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default ParentAcademics;
