import React, { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  Users,
  GraduationCap,
  Phone,
  Mail,
  MapPin,
  Droplets,
  Calendar,
  BookOpen,
  CheckCircle2,
  CalendarCheck,
  Award,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Loader from '../../components/common/Loader';
import './CSS/ParentChildren.css';

const formatDate = (d) => {
  if (!d) return '—';
  const dt = new Date(d);
  return Number.isNaN(dt.getTime())
    ? '—'
    : dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const ParentChildren = () => {
  const { api } = useAuth();
  const {
    childrenList = [],
    childrenLoading,
    selectedChildId,
    setSelectedChildId,
    refreshChildren,
  } = useOutletContext() || {};

  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    refreshChildren?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openChildDetail = async (child) => {
    setDetail(child);
    setDetailLoading(true);
    try {
      const { data } = await api.get(`/parent/children/${child._id}`);
      if (data?.success && data.data) setDetail(data.data);
    } catch {
      // Keep summary card data visible
    } finally {
      setDetailLoading(false);
    }
  };

  if (childrenLoading) return <Loader label="Loading linked children..." />;

  return (
    <div className="pch-page">
      <header className="pch-head">
        <div>
          <h1>My Children</h1>
          <p>View full student profiles, assigned classes, class teachers, and switch active child.</p>
        </div>
        <span className="pch-count-chip">
          <Users size={15} /> {childrenList.length} Linked
        </span>
      </header>

      {childrenList.length === 0 ? (
        <div className="pch-empty">
          <Users size={38} />
          <h3>No Students Linked</h3>
          <p>Please ask your school administrator to link your child to your parent account.</p>
        </div>
      ) : (
        <div className="pch-grid">
          {childrenList.map((child) => {
            const isSelected = String(child._id) === String(selectedChildId);
            return (
              <article key={child._id} className={`pch-card ${isSelected ? 'active' : ''}`}>
                <div className="pch-card-top">
                  <div className="pch-avatar">{String(child.name || 'S').slice(0, 2).toUpperCase()}</div>
                  <div className="pch-title">
                    <h3>{child.name}</h3>
                    <span>
                      {child.classId
                        ? `${child.classId.name} — Section ${child.classId.section}`
                        : 'Class Unassigned'}
                      {' '}&bull; Roll #{child.rollNumber}
                    </span>
                  </div>
                  {isSelected && (
                    <span className="pch-active-pill">
                      <CheckCircle2 size={13} /> Active
                    </span>
                  )}
                </div>

                <div className="pch-meta">
                  <div>
                    <span>Admission No</span>
                    <strong>{child.admissionNumber || '—'}</strong>
                  </div>
                  <div>
                    <span>Relation</span>
                    <strong className="pch-cap">{child.relationship || 'Guardian'}</strong>
                  </div>
                  <div>
                    <span>Class Teacher</span>
                    <strong>{child.classId?.classTeacherId?.name || 'Not Assigned'}</strong>
                  </div>
                  <div>
                    <span>Room</span>
                    <strong>{child.classId?.room || '—'}</strong>
                  </div>
                </div>

                <div className="pch-actions">
                  {!isSelected && (
                    <button
                      type="button"
                      className="pch-btn-pri"
                      onClick={() => setSelectedChildId?.(child._id)}
                    >
                      Set Active Child
                    </button>
                  )}
                  <button
                    type="button"
                    className="pch-btn-sec"
                    onClick={() => openChildDetail(child)}
                  >
                    Full Profile
                  </button>
                  <Link
                    to="/parent/attendance"
                    className="pch-btn-link"
                    onClick={() => setSelectedChildId?.(child._id)}
                  >
                    <CalendarCheck size={14} /> Attendance
                  </Link>
                  <Link
                    to="/parent/academics"
                    className="pch-btn-link"
                    onClick={() => setSelectedChildId?.(child._id)}
                  >
                    <Award size={14} /> Results
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {detail && (
        <div className="pch-modal-backdrop" onClick={() => setDetail(null)}>
          <div className="pch-modal" onClick={(e) => e.stopPropagation()}>
            <div className="pch-modal-head">
              <div>
                <h2>{detail.name}</h2>
                <p>
                  {detail.classId
                    ? `${detail.classId.name} — Section ${detail.classId.section}`
                    : 'Student'}{' '}
                  &bull; Roll #{detail.rollNumber}
                </p>
              </div>
              <button type="button" className="pch-close" onClick={() => setDetail(null)} aria-label="Close">
                <X size={18} />
              </button>
            </div>

            {detailLoading ? (
              <Loader label="Loading profile details..." />
            ) : (
              <div className="pch-detail-body">
                <div className="pch-detail-grid">
                  <div>
                    <Calendar size={14} />
                    <span>Date of Birth</span>
                    <strong>{formatDate(detail.dateOfBirth)}</strong>
                  </div>
                  <div>
                    <Droplets size={14} />
                    <span>Blood Group</span>
                    <strong>{detail.bloodGroup || '—'}</strong>
                  </div>
                  <div>
                    <GraduationCap size={14} />
                    <span>Admission Date</span>
                    <strong>{formatDate(detail.admissionDate)}</strong>
                  </div>
                  <div>
                    <MapPin size={14} />
                    <span>Address</span>
                    <strong>{detail.address || '—'}</strong>
                  </div>
                </div>

                {detail.classId?.classTeacherId && (
                  <div className="pch-ct-card">
                    <strong>Class Teacher: {detail.classId.classTeacherId.name}</strong>
                    <div className="pch-ct-contact">
                      {detail.classId.classTeacherId.phone && (
                        <span><Phone size={13} /> {detail.classId.classTeacherId.phone}</span>
                      )}
                      {detail.classId.classTeacherId.email && (
                        <span><Mail size={13} /> {detail.classId.classTeacherId.email}</span>
                      )}
                    </div>
                  </div>
                )}

                {Array.isArray(detail.classId?.subjectAssignments) && detail.classId.subjectAssignments.length > 0 && (
                  <div className="pch-sub-section">
                    <h4><BookOpen size={15} /> Subjects &amp; Teachers</h4>
                    <div className="pch-sub-list">
                      {detail.classId.subjectAssignments.map((sa, idx) => (
                        <div key={idx} className="pch-sub-row">
                          <strong>{sa.subject}</strong>
                          <span>{sa.teacherId?.name || 'Teacher'}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ParentChildren;
