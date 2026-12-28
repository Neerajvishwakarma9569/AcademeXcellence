import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Users, BookOpen, GraduationCap, X, UserPlus, CalendarClock, FileDown, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Model from '../../components/common/Model';
import Loader from '../../components/common/Loader';
import './CSS/Department.css';

const GRADES = ['LKG', 'UKG', ...Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`)];
const SECTIONS = ['A', 'B', 'C', 'D', 'E'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const PERIODS = ['Period 1', 'Period 2', 'Period 3', 'Period 4', 'Period 5', 'Period 6', 'Period 7', 'Period 8'];
const SUBJECT_PRESETS = [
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
  'History',
  'Geography',
  'Physical Education',
  'EVS',
  'General Knowledge',
  'Drawing',
  'Rhymes',
];

const CURRENT_YEAR = `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`;

const EMPTY_FORM = {
  name: 'Class 1',
  section: 'A',
  room: '',
  academicYear: CURRENT_YEAR,
  classTeacherId: '',
  subjectAssignments: [
    { subject: 'Hindi', teacherId: '' },
    { subject: 'English', teacherId: '' },
    { subject: 'Mathematics', teacherId: '' },
  ],
};

const Departments = () => {
  const { api } = useAuth();
  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const [gradeFilter, setGradeFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const [studentsModal, setStudentsModal] = useState(null);
  const [classStudents, setClassStudents] = useState([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [studentForm, setStudentForm] = useState({
    rollNumber: '',
    name: '',
    gender: '',
    guardianName: '',
    guardianPhone: '',
    email: '',
  });

  // Class Timetable Builder
  const [ttModal, setTtModal] = useState(null);
  const [ttSlots, setTtSlots] = useState([]);
  const [allOrgSlots, setAllOrgSlots] = useState([]);
  const [ttLoading, setTtLoading] = useState(false);
  const [ttPdfBusy, setTtPdfBusy] = useState(false);
  const [ttError, setTtError] = useState('');
  const [ttConflictPopup, setTtConflictPopup] = useState(null);
  const [ttForm, setTtForm] = useState({
    dayOfWeek: 'Monday',
    period: 'Period 1',
    startTime: '09:00',
    endTime: '09:45',
    subject: '',
    teacherId: '',
    room: '',
  });
  const [ttCustomSubject, setTtCustomSubject] = useState('');

  // Compute all subjects & class-specific subjects for a teacher
  const getTeacherSubjectInfo = useCallback(
    (teacherId, targetClass = null) => {
      if (!teacherId) {
        return { classSubjects: [], otherSubjects: [], allSubjects: [], totalCount: 0, classMappings: [] };
      }
      const tid = String(teacherId);
      const tObj = teachers.find((t) => String(t._id) === tid);
      const classSubSet = new Set();
      const allSubSet = new Set();
      const classMappings = [];

      // From backend enriched teacher profile
      (tObj?.assignedSubjects || []).forEach((s) => {
        const clean = String(s || '').trim();
        if (clean) allSubSet.add(clean);
      });

      // Cross-check from loaded classes so changes reflect immediately
      classes.forEach((cls) => {
        const clsLabel = `${cls.name}-${cls.section}`;
        (cls.subjectAssignments || []).forEach((sa) => {
          const saTid = String(sa.teacherId?._id || sa.teacherId || '');
          const clean = String(sa.subject || '').trim();
          if (saTid === tid && clean) {
            allSubSet.add(clean);
            classMappings.push({ classId: String(cls._id), classLabel: clsLabel, subject: clean });
            if (targetClass && String(cls._id) === String(targetClass._id)) {
              classSubSet.add(clean);
            }
          }
        });
      });

      // Also check targetClass directly in case it came from state
      if (targetClass) {
        (targetClass.subjectAssignments || []).forEach((sa) => {
          const saTid = String(sa.teacherId?._id || sa.teacherId || '');
          const clean = String(sa.subject || '').trim();
          if (saTid === tid && clean) {
            classSubSet.add(clean);
            allSubSet.add(clean);
          }
        });
      }

      const classSubjects = [...classSubSet];
      const allSubjects = [...allSubSet];
      const lowerClassSubs = new Set(classSubjects.map((s) => s.toLowerCase()));
      const otherSubjects = allSubjects.filter((s) => !lowerClassSubs.has(s.toLowerCase()));

      return {
        classSubjects,
        otherSubjects,
        allSubjects,
        totalCount: allSubjects.length,
        classMappings,
      };
    },
    [teachers, classes]
  );

  const showToast = (text, type = 'success') => setToast({ text, type });

  const fetchClasses = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/organizations/me/classes');
      if (data.success) {
        setClasses(data.data || []);
        setTeachers(data.teachers || []);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load classes.', 'error');
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    fetchClasses();
  }, [fetchClasses]);

  const openCreate = () => {
    setEditing(null);
    setFormError('');
    setForm({
      ...EMPTY_FORM,
      subjectAssignments: [
        { subject: 'Hindi', teacherId: '' },
        { subject: 'English', teacherId: '' },
        { subject: 'Mathematics', teacherId: '' },
      ],
    });
    setModalOpen(true);
  };

  const openEdit = (cls) => {
    setEditing(cls);
    setFormError('');
    setForm({
      name: cls.name || 'Class 1',
      section: cls.section || 'A',
      room: cls.room || '',
      academicYear: cls.academicYear || CURRENT_YEAR,
      classTeacherId: cls.classTeacherId?._id || cls.classTeacherId || '',
      subjectAssignments: (cls.subjectAssignments || []).length
        ? cls.subjectAssignments.map((sa) => ({
            subject: sa.subject || '',
            teacherId: sa.teacherId?._id || sa.teacherId || '',
          }))
        : [{ subject: cls.subject || 'General', teacherId: '' }],
    });
    setModalOpen(true);
  };

  const addSubjectRow = (presetName = '') => {
    setForm((p) => ({
      ...p,
      subjectAssignments: [...p.subjectAssignments, { subject: presetName, teacherId: '' }],
    }));
  };

  const updateSubjectRow = (idx, key, val) => {
    setForm((p) => {
      const next = [...p.subjectAssignments];
      next[idx] = { ...next[idx], [key]: val };
      return { ...p, subjectAssignments: next };
    });
  };

  const removeSubjectRow = (idx) => {
    setForm((p) => ({
      ...p,
      subjectAssignments: p.subjectAssignments.filter((_, i) => i !== idx),
    }));
  };

  const handleSaveClass = async (e) => {
    e.preventDefault();
    setFormError('');
    const cleanedSubjects = form.subjectAssignments.filter((sa) => sa.subject.trim());
    if (!cleanedSubjects.length) {
      setFormError('Please add at least one subject for this class.');
      showToast('Please add at least one subject for this class.', 'error');
      return;
    }
    setBusy(true);
    try {
      const payload = {
        ...form,
        subjectAssignments: cleanedSubjects,
      };
      if (editing) {
        await api.put(`/organizations/me/classes/${editing._id}`, payload);
        showToast(`${form.name} - ${form.section} updated.`);
      } else {
        await api.post('/organizations/me/classes', payload);
        showToast(`${form.name} - ${form.section} created & teachers notified.`);
      }
      setModalOpen(false);
      fetchClasses();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to save class.';
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteClass = async (cls) => {
    if (!window.confirm(`Delete ${cls.name} - Section ${cls.section} and its enrolled students?`)) return;
    try {
      await api.delete(`/organizations/me/classes/${cls._id}`);
      showToast('Class deleted.');
      fetchClasses();
    } catch (err) {
      showToast(err.response?.data?.message || 'Delete failed.', 'error');
    }
  };

  const openStudentsModal = async (cls) => {
    setStudentsModal(cls);
    setStudentsLoading(true);
    try {
      const { data } = await api.get(`/organizations/me/classes/${cls._id}/students`);
      setClassStudents(data.data || []);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load students.', 'error');
    } finally {
      setStudentsLoading(false);
    }
  };

  const handleAddStudent = async (e) => {
    e.preventDefault();
    if (!studentsModal) return;
    setBusy(true);
    try {
      await api.post(`/organizations/me/classes/${studentsModal._id}/students`, studentForm);
      setStudentForm({ rollNumber: '', name: '', gender: '', guardianName: '', guardianPhone: '', email: '' });
      showToast('Student added to class.');
      const { data } = await api.get(`/organizations/me/classes/${studentsModal._id}/students`);
      setClassStudents(data.data || []);
      fetchClasses();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not add student.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteStudent = async (studentId) => {
    if (!studentsModal) return;
    try {
      await api.delete(`/organizations/me/classes/${studentsModal._id}/students/${studentId}`);
      setClassStudents((prev) => prev.filter((s) => s._id !== studentId));
      fetchClasses();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not remove student.', 'error');
    }
  };

  const toMinutes = (hhmm = '') => {
    const [h, m] = String(hhmm).split(':').map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return -1;
    return h * 60 + m;
  };

  const rangesOverlap = (s1, e1, s2, e2) => {
    const a1 = toMinutes(s1);
    const a2 = toMinutes(e1);
    const b1 = toMinutes(s2);
    const b2 = toMinutes(e2);
    if (a1 < 0 || a2 < 0 || b1 < 0 || b2 < 0) return false;
    return a1 < b2 && b1 < a2;
  };

  // Real-time check if the selected teacher already has a class at the same/overlapping time
  const liveTeacherConflict = useMemo(() => {
    if (!ttModal || !ttForm.teacherId || !ttForm.dayOfWeek) return null;
    const tid = String(ttForm.teacherId);
    const conflict = allOrgSlots.find((s) => {
      const sTid = String(s.teacherId?._id || s.teacherId || '');
      if (sTid !== tid || s.dayOfWeek !== ttForm.dayOfWeek) return false;
      return (
        s.period === ttForm.period ||
        rangesOverlap(ttForm.startTime, ttForm.endTime, s.startTime, s.endTime)
      );
    });
    if (!conflict) return null;
    const teacherName =
      teachers.find((t) => String(t._id) === tid)?.name || 'Selected teacher';
    const clsName = conflict.classId?.name
      ? `${conflict.classId.name}-${conflict.classId.section || ''}`
      : 'another class';
    return {
      teacherName,
      classLabel: clsName,
      subject: conflict.subject,
      dayOfWeek: conflict.dayOfWeek,
      period: conflict.period,
      startTime: conflict.startTime,
      endTime: conflict.endTime,
      isSameTime: rangesOverlap(ttForm.startTime, ttForm.endTime, conflict.startTime, conflict.endTime),
    };
  }, [ttModal, ttForm.teacherId, ttForm.dayOfWeek, ttForm.period, ttForm.startTime, ttForm.endTime, allOrgSlots, teachers]);

  const openTimetableModal = async (cls) => {
    setTtModal(cls);
    setTtError('');
    setTtConflictPopup(null);
    setTtCustomSubject('');
    setTtLoading(true);
    const firstSub = cls.subjectAssignments?.[0];
    const initialTeacherId =
      firstSub?.teacherId?._id || firstSub?.teacherId || cls.classTeacherId?._id || '';
    const info = getTeacherSubjectInfo(initialTeacherId, cls);
    const initialSubject =
      firstSub?.subject || info.classSubjects[0] || info.allSubjects[0] || cls.subject || '';
    setTtForm({
      dayOfWeek: 'Monday',
      period: 'Period 1',
      startTime: '09:00',
      endTime: '09:45',
      subject: initialSubject,
      teacherId: initialTeacherId,
      room: cls.room || '',
    });
    try {
      const { data } = await api.get(`/organizations/me/classes/${cls._id}/timetable`);
      setTtSlots(data.data || []);
      setAllOrgSlots(data.allOrgSlots || data.data || []);
    } catch (err) {
      setTtError(err.response?.data?.message || 'Failed to load class timetable.');
    } finally {
      setTtLoading(false);
    }
  };

  const handleTtTeacherChange = (newTeacherId) => {
    const info = getTeacherSubjectInfo(newTeacherId, ttModal);
    const autoSub = info.classSubjects[0] || info.otherSubjects[0] || '';
    setTtCustomSubject('');
    setTtForm((p) => ({
      ...p,
      teacherId: newTeacherId,
      subject: autoSub,
    }));
  };

  const handleTtSubjectChange = (subName) => {
    if (subName === '__custom__') {
      setTtForm((p) => ({ ...p, subject: '__custom__' }));
      return;
    }
    setTtCustomSubject('');
    setTtForm((p) => ({ ...p, subject: subName }));
  };

  const handleAddTtSlot = async (e) => {
    e.preventDefault();
    if (!ttModal) return;
    if (liveTeacherConflict) {
      const msg = `${liveTeacherConflict.teacherName} already ${liveTeacherConflict.classLabel} (${liveTeacherConflict.subject}) me ${liveTeacherConflict.dayOfWeek}, ${liveTeacherConflict.period} (${liveTeacherConflict.startTime}–${liveTeacherConflict.endTime}) par assigned hain. Ek hi time me dusri class assign nahi ho sakti!`;
      setTtError(msg);
      setTtConflictPopup({
        title: 'Teacher Time Conflict Alert!',
        message: msg,
        detail: liveTeacherConflict,
      });
      return;
    }
    const finalSubject =
      ttForm.subject === '__custom__' ? ttCustomSubject.trim() : ttForm.subject.trim();
    if (!finalSubject) {
      setTtError('Please select or enter a subject.');
      return;
    }
    setBusy(true);
    setTtError('');
    try {
      const { data } = await api.post(`/organizations/me/classes/${ttModal._id}/timetable`, {
        ...ttForm,
        subject: finalSubject,
      });
      setTtSlots((prev) => [...prev, data.data]);
      setAllOrgSlots((prev) => [
        ...prev,
        {
          ...data.data,
          classId: { _id: ttModal._id, name: ttModal.name, section: ttModal.section },
        },
      ]);
      if (ttForm.subject === '__custom__') setTtCustomSubject('');
      showToast(data.message || 'Timetable slot added & teacher notified.');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to add timetable slot.';
      setTtError(msg);
      if (err.response?.status === 409) {
        setTtConflictPopup({
          title: 'Teacher / Class Time Conflict Alert!',
          message: msg,
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteTtSlot = async (slotId) => {
    if (!ttModal) return;
    try {
      await api.delete(`/organizations/me/classes/${ttModal._id}/timetable/${slotId}`);
      setTtSlots((prev) => prev.filter((s) => s._id !== slotId));
      setAllOrgSlots((prev) => prev.filter((s) => s._id !== slotId));
      showToast('Timetable slot removed.');
    } catch (err) {
      setTtError(err.response?.data?.message || 'Could not remove slot.');
    }
  };

  const handleDownloadTimetablePdf = async (cls) => {
    if (!cls) return;
    setTtPdfBusy(true);
    setTtError('');
    try {
      const res = await api.get(`/organizations/me/classes/${cls._id}/timetable/pdf`, {
        responseType: 'blob',
      });
      const slug = `${cls.name}-${cls.section}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `timetable-${slug}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      showToast(`Downloaded ${cls.name}-${cls.section} timetable PDF.`);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to download timetable PDF.';
      setTtError(msg);
      showToast(msg, 'error');
    } finally {
      setTtPdfBusy(false);
    }
  };

  const filteredClasses = gradeFilter
    ? classes.filter((c) => c.name === gradeFilter)
    : classes;

  const totalStudents = classes.reduce((s, c) => s + (c.studentCount || 0), 0);
  const totalSubjectSlots = classes.reduce((s, c) => s + ((c.subjectAssignments || []).length || 1), 0);

  return (
    <div className="dept-page">
      <header className="dept-head">
        <div>
          <h1>School Classes (LKG–12) &amp; Subjects</h1>
          <p>Create LKG, UKG &amp; Class 1 to 12, assign Class Teachers, define subjects, and choose which teacher teaches each subject.</p>
        </div>
        <div className="dept-head-actions">
          <Link to="/organization/users" className="dept-btn-sec" style={{ textDecoration: 'none' }}>
            <UserPlus size={15} /> Create / Manage Teachers
          </Link>
          <button type="button" className="dept-btn-pri" onClick={openCreate}>
            <Plus size={16} /> Create Class (LKG–12)
          </button>
        </div>
      </header>

      {toast && (
        <div className={`dept-toast ${toast.type === 'error' ? 'error' : ''}`}>
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)}>✕</button>
        </div>
      )}

      {teachers.length === 0 && !loading && (
        <div className="dept-note-banner">
          No teachers created yet. First go to{' '}
          <Link to="/organization/users"><strong>Teachers &amp; Users</strong></Link> to create teacher accounts, then assign them as Class Teacher &amp; Subject Teachers here.
        </div>
      )}

      {/* Summary KPIs */}
      <div className="dept-kpi-strip">
        <div className="dept-kpi"><span>Total Classes</span><strong>{classes.length}</strong></div>
        <div className="dept-kpi"><span>Total Students</span><strong>{totalStudents}</strong></div>
        <div className="dept-kpi"><span>Total Subject Slots</span><strong>{totalSubjectSlots}</strong></div>
        <div className="dept-kpi"><span>Total Teachers</span><strong>{teachers.length}</strong></div>
      </div>

      {/* Grade Filter */}
      <div className="dept-filter-pills">
        <button
          type="button"
          className={`dept-pill-btn ${gradeFilter === '' ? 'active' : ''}`}
          onClick={() => setGradeFilter('')}
        >
          All Grades
        </button>
        {GRADES.map((g) => (
          <button
            key={g}
            type="button"
            className={`dept-pill-btn ${gradeFilter === g ? 'active' : ''}`}
            onClick={() => setGradeFilter(g)}
          >
            {g.replace('Class ', '')}
          </button>
        ))}
      </div>

      {loading ? (
        <Loader label="Loading school classes..." />
      ) : filteredClasses.length === 0 ? (
        <div className="dept-empty">
          <h3>No classes created yet</h3>
          <p>Click &ldquo;Create Class (LKG–12)&rdquo; to set up LKG, UKG &amp; Class 1 to 12, assign Class Teacher, and configure subjects.</p>
          <button type="button" className="dept-btn-pri" onClick={openCreate}>
            <Plus size={15} /> Create First Class
          </button>
        </div>
      ) : (
        <div className="dept-grid">
          {filteredClasses.map((cls) => (
            <article key={cls._id} className="dept-card">
              <div className="dept-card-top">
                <div>
                  <h3>{cls.name} — Section {cls.section}</h3>
                  <p className="dept-desc">
                    Room: {cls.room || '—'} &bull; Session: {cls.academicYear}
                  </p>
                </div>
                <span className="dept-code">{(cls.subjectAssignments || []).length || 1} Subj</span>
              </div>

              <div className="dept-ct-box">
                <GraduationCap size={16} />
                <div>
                  <span>Class Teacher</span>
                  <strong>{cls.classTeacherId?.name || 'Not Assigned'}</strong>
                </div>
              </div>

              <div className="dept-stats">
                <div className="dept-stat">
                  <strong>{cls.studentCount || 0}</strong>
                  <span>Students</span>
                </div>
                <div className="dept-stat">
                  <strong>{(cls.subjectAssignments || []).length || 1}</strong>
                  <span>Subjects</span>
                </div>
                <div className="dept-stat">
                  <strong>{new Set((cls.subjectAssignments || []).map((s) => s.teacherId?._id || s.teacherId).filter(Boolean)).size}</strong>
                  <span>Teachers</span>
                </div>
              </div>

              <div className="dept-sub-list">
                <div className="dept-sub-head">
                  <BookOpen size={13} /> Subjects &amp; Teachers
                </div>
                {(cls.subjectAssignments || []).length ? (
                  cls.subjectAssignments.map((sa, idx) => (
                    <div key={`${sa.subject}-${idx}`} className="dept-sub-row">
                      <strong>{sa.subject}</strong>
                      <span>{sa.teacherId?.name || 'Unassigned'}</span>
                    </div>
                  ))
                ) : (
                  <div className="dept-sub-row">
                    <strong>{cls.subject || 'General'}</strong>
                    <span>{cls.teacherId?.name || 'Unassigned'}</span>
                  </div>
                )}
              </div>

              <div className="dept-actions">
                <button type="button" className="dept-act-btn" onClick={() => openTimetableModal(cls)}>
                  <CalendarClock size={13} /> Timetable
                </button>
                <button type="button" className="dept-act-btn" onClick={() => openStudentsModal(cls)}>
                  <Users size={13} /> Students ({cls.studentCount || 0})
                </button>
                <button type="button" className="dept-act-btn" onClick={() => openEdit(cls)}>
                  <Pencil size={13} />
                </button>
                <button type="button" className="dept-act-btn danger" onClick={() => handleDeleteClass(cls)}>
                  <Trash2 size={13} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Create / Edit Class Modal */}
      <Model
        isOpen={modalOpen}
        size="lg"
        title={editing ? `Edit ${editing.name} — Section ${editing.section}` : 'Create School Class (LKG–12)'}
        onClose={() => setModalOpen(false)}
      >
        <form className="dept-cls-form" onSubmit={handleSaveClass}>
          {formError && (
            <div className="dept-toast error">
              <span>{formError}</span>
              <button type="button" onClick={() => setFormError('')}>✕</button>
            </div>
          )}
          {/* Section 1: Class Identity */}
          <div className="dept-form-section">
            <div className="dept-sec-head">
              <span className="dept-sec-num">1</span>
              <div>
                <h4>Class Details</h4>
                <p>Select grade (LKG, UKG, or 1–12), section, classroom number, and academic session.</p>
              </div>
            </div>
            <div className="dept-form-2">
              <div className="dept-field">
                <label>Class (LKG–12) *</label>
                <select value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required>
                  {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div className="dept-field">
                <label>Section *</label>
                <div className="dept-sec-pills">
                  {SECTIONS.map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      className={`dept-sec-pill ${form.section === sec ? 'active' : ''}`}
                      onClick={() => setForm((p) => ({ ...p, section: sec }))}
                    >
                      {sec}
                    </button>
                  ))}
                </div>
              </div>
              <div className="dept-field">
                <label>Room Number</label>
                <input value={form.room} onChange={(e) => setForm((p) => ({ ...p, room: e.target.value }))} placeholder="e.g. Room 102" />
              </div>
              <div className="dept-field">
                <label>Academic Session</label>
                <input value={form.academicYear} onChange={(e) => setForm((p) => ({ ...p, academicYear: e.target.value }))} placeholder="2026-2027" />
              </div>
            </div>
          </div>

          {/* Section 2: Class Teacher */}
          <div className="dept-form-section dept-ct-section">
            <div className="dept-sec-head">
              <span className="dept-sec-num ct">2</span>
              <div>
                <h4>Class Teacher (Homeroom Incharge)</h4>
                <p>This teacher manages class attendance, roster, and sees this class on their dashboard.</p>
              </div>
            </div>
            <div className="dept-field">
              <select
                value={form.classTeacherId}
                onChange={(e) => setForm((p) => ({ ...p, classTeacherId: e.target.value }))}
              >
                <option value="">-- Select Class Teacher --</option>
                {teachers.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.name} ({t.email})
                  </option>
                ))}
              </select>
              {teachers.length === 0 && (
                <small style={{ color: 'var(--color-warning)' }}>
                  No teachers found. First create teachers in &ldquo;Teachers&rdquo;.
                </small>
              )}
            </div>
          </div>

          {/* Section 3: Subjects & Teachers */}
          <div className="dept-form-section">
            <div className="dept-sec-head-row">
              <div className="dept-sec-head">
                <span className="dept-sec-num sub">3</span>
                <div>
                  <h4>Subjects &amp; Subject Teachers ({form.subjectAssignments.length})</h4>
                  <p>Add all subjects for {form.name} and assign which teacher teaches each one.</p>
                </div>
              </div>
              <button type="button" className="dept-mini-add" onClick={() => addSubjectRow('')}>
                <Plus size={13} /> Add Subject
              </button>
            </div>

            <div className="dept-presets">
              {SUBJECT_PRESETS.filter(
                (sub) => !form.subjectAssignments.some((s) => s.subject.toLowerCase() === sub.toLowerCase())
              )
                .slice(0, 12)
                .map((sub) => (
                  <button key={sub} type="button" className="dept-preset-chip" onClick={() => addSubjectRow(sub)}>
                    + {sub}
                  </button>
                ))}
            </div>

            <div className="dept-sub-builder">
              {form.subjectAssignments.length === 0 ? (
                <div className="dept-empty" style={{ padding: 14 }}>
                  Click a subject chip above or &ldquo;Add Subject&rdquo; to start.
                </div>
              ) : (
                form.subjectAssignments.map((row, idx) => (
                  <div key={idx} className="dept-sub-builder-card">
                    <span className="dept-row-idx">{idx + 1}</span>
                    <input
                      placeholder="Subject name (e.g. Physics)"
                      value={row.subject}
                      onChange={(e) => updateSubjectRow(idx, 'subject', e.target.value)}
                      required
                    />
                    <select
                      value={row.teacherId}
                      onChange={(e) => updateSubjectRow(idx, 'teacherId', e.target.value)}
                    >
                      <option value="">Assign Teacher</option>
                      {teachers.map((t) => (
                        <option key={t._id} value={t._id}>{t.name}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="dept-sub-del"
                      onClick={() => removeSubjectRow(idx)}
                      aria-label="Remove subject"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Modal Action Footer */}
          <div className="dept-modal-foot">
            <div className="dept-live-preview">
              <GraduationCap size={15} />
              <span>
                <strong>{form.name} - {form.section}</strong> &bull; {form.subjectAssignments.filter((s) => s.subject.trim()).length} subject(s)
              </span>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" className="dept-btn-sec" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="dept-btn-pri" disabled={busy}>
                <Plus size={15} />
                {busy ? 'Saving...' : editing ? 'Update Class' : 'Create Class & Save'}
              </button>
            </div>
          </div>
        </form>
      </Model>

      {/* Class Students Modal */}
      <Model
        isOpen={Boolean(studentsModal)}
        size="md"
        title={studentsModal ? `Students — ${studentsModal.name} Section ${studentsModal.section}` : 'Class Students'}
        onClose={() => setStudentsModal(null)}
      >
        {studentsModal && (
          <div className="dept-form">
            <form className="dept-form-2" onSubmit={handleAddStudent}>
              <div className="dept-field">
                <label>Roll No *</label>
                <input value={studentForm.rollNumber} onChange={(e) => setStudentForm((p) => ({ ...p, rollNumber: e.target.value }))} placeholder="01" required />
              </div>
              <div className="dept-field">
                <label>Student Name *</label>
                <input value={studentForm.name} onChange={(e) => setStudentForm((p) => ({ ...p, name: e.target.value }))} placeholder="Full Name" required />
              </div>
              <div className="dept-field">
                <label>Parent / Guardian Name</label>
                <input value={studentForm.guardianName} onChange={(e) => setStudentForm((p) => ({ ...p, guardianName: e.target.value }))} />
              </div>
              <div className="dept-field">
                <label>Guardian Phone</label>
                <input value={studentForm.guardianPhone} onChange={(e) => setStudentForm((p) => ({ ...p, guardianPhone: e.target.value }))} />
              </div>
              <button type="submit" className="dept-btn-pri" disabled={busy} style={{ gridColumn: '1 / -1', justifyContent: 'center' }}>
                <Plus size={14} /> Add Student to {studentsModal.name}-{studentsModal.section}
              </button>
            </form>

            {studentsLoading ? (
              <Loader label="Loading students..." />
            ) : classStudents.length === 0 ? (
              <div className="dept-empty" style={{ padding: 20 }}>No students added to this class yet.</div>
            ) : (
              <div className="dept-emp-list">
                {classStudents.map((stu) => (
                  <div key={stu._id} className="dept-emp-check" style={{ justifyContent: 'space-between' }}>
                    <span>
                      <strong>#{stu.rollNumber}</strong> {stu.name}
                      {stu.guardianName ? ` • Guardian: ${stu.guardianName}` : ''}
                    </span>
                    <button type="button" className="dept-sub-del" onClick={() => handleDeleteStudent(stu._id)}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Model>
      {/* Class Timetable Builder Modal */}
      {ttModal && (
        <div className="dept-tt-backdrop" onClick={() => setTtModal(null)}>
          <div className="dept-tt-modal" onClick={(e) => e.stopPropagation()}>
            <div className="dept-tt-head">
              <div>
                <h2>Timetable — {ttModal.name} Section {ttModal.section}</h2>
                <p className="dept-desc">
                  Assign Day, Period, Subject &amp; Teacher. Teachers automatically see their assigned slots on their Teacher Timetable &amp; Dashboard.
                </p>
              </div>
              <div className="dept-tt-head-actions">
                <button
                  type="button"
                  className="dept-btn-sec dept-tt-pdf-btn"
                  onClick={() => handleDownloadTimetablePdf(ttModal)}
                  disabled={ttPdfBusy || ttLoading}
                >
                  <FileDown size={15} /> {ttPdfBusy ? 'Generating PDF...' : 'Download PDF'}
                </button>
                <button type="button" className="dept-sub-del" onClick={() => setTtModal(null)} aria-label="Close timetable">
                  <X size={16} />
                </button>
              </div>
            </div>

            {ttError && (
              <div className="dept-toast error">
                <span>{ttError}</span>
                <button type="button" onClick={() => setTtError('')}>✕</button>
              </div>
            )}

            <form className="dept-tt-form" onSubmit={handleAddTtSlot}>
              <div className="dept-field">
                <label>Day</label>
                <select value={ttForm.dayOfWeek} onChange={(e) => setTtForm((p) => ({ ...p, dayOfWeek: e.target.value }))}>
                  {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div className="dept-field">
                <label>Period</label>
                <select value={ttForm.period} onChange={(e) => setTtForm((p) => ({ ...p, period: e.target.value }))}>
                  {PERIODS.map((pr) => <option key={pr} value={pr}>{pr}</option>)}
                </select>
              </div>
              <div className="dept-field">
                <label>Start Time</label>
                <input type="time" value={ttForm.startTime} onChange={(e) => setTtForm((p) => ({ ...p, startTime: e.target.value }))} required />
              </div>
              <div className="dept-field">
                <label>End Time</label>
                <input type="time" value={ttForm.endTime} onChange={(e) => setTtForm((p) => ({ ...p, endTime: e.target.value }))} required />
              </div>
              <div className="dept-field">
                <label>Assigned Teacher *</label>
                <select value={ttForm.teacherId} onChange={(e) => handleTtTeacherChange(e.target.value)} required>
                  <option value="">-- Select Teacher --</option>
                  {teachers.map((t) => {
                    const tInfo = getTeacherSubjectInfo(t._id, ttModal);
                    return (
                      <option key={t._id} value={t._id}>
                        {t.name} ({tInfo.totalCount} {tInfo.totalCount === 1 ? 'subject' : 'subjects'})
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="dept-field">
                <label>Subject *</label>
                {(() => {
                  const selInfo = getTeacherSubjectInfo(ttForm.teacherId, ttModal);
                  const knownLower = new Set(selInfo.allSubjects.map((s) => s.toLowerCase()));
                  const remainingClassSubjects = [
                    ...new Set(
                      (ttModal.subjectAssignments || [])
                        .map((sa) => String(sa.subject || '').trim())
                        .filter((s) => s && !knownLower.has(s.toLowerCase()))
                    ),
                  ];
                  return (
                    <>
                      <select value={ttForm.subject} onChange={(e) => handleTtSubjectChange(e.target.value)} required>
                        <option value="">-- Select Subject --</option>
                        {selInfo.classSubjects.length > 0 && (
                          <optgroup label={`In ${ttModal.name}-${ttModal.section} (${selInfo.classSubjects.length})`}>
                            {selInfo.classSubjects.map((sub) => (
                              <option key={`cls-${sub}`} value={sub}>{sub}</option>
                            ))}
                          </optgroup>
                        )}
                        {selInfo.otherSubjects.length > 0 && (
                          <optgroup label={`Teacher's Other Subjects (${selInfo.otherSubjects.length})`}>
                            {selInfo.otherSubjects.map((sub) => (
                              <option key={`oth-${sub}`} value={sub}>{sub}</option>
                            ))}
                          </optgroup>
                        )}
                        {remainingClassSubjects.length > 0 && (
                          <optgroup label={`Other Subjects in ${ttModal.name}-${ttModal.section}`}>
                            {remainingClassSubjects.map((sub) => (
                              <option key={`rem-${sub}`} value={sub}>{sub}</option>
                            ))}
                          </optgroup>
                        )}
                        <option value="__custom__">+ Type Custom Subject...</option>
                      </select>
                      {ttForm.subject === '__custom__' && (
                        <input
                          style={{ marginTop: 6 }}
                          placeholder="Enter custom subject name"
                          value={ttCustomSubject}
                          onChange={(e) => setTtCustomSubject(e.target.value)}
                          required
                        />
                      )}
                    </>
                  );
                })()}
              </div>
              <div className="dept-field">
                <label>Room</label>
                <input value={ttForm.room} onChange={(e) => setTtForm((p) => ({ ...p, room: e.target.value }))} placeholder="102" />
              </div>
              <button type="submit" className="dept-btn-pri" disabled={busy} style={{ alignSelf: 'end', justifyContent: 'center' }}>
                <Plus size={14} /> Add Period
              </button>

              {liveTeacherConflict && (
                <div className="dept-tt-conflict-banner" role="alert">
                  <AlertTriangle size={18} />
                  <div>
                    <strong>
                      Alert: {liveTeacherConflict.teacherName} already same time me exist hain!
                    </strong>
                    <span>
                      Assigned in <b>{liveTeacherConflict.classLabel}</b> &bull; {liveTeacherConflict.subject} &bull; {liveTeacherConflict.dayOfWeek}, {liveTeacherConflict.period} ({liveTeacherConflict.startTime}–{liveTeacherConflict.endTime}). Please choose another time, period, or teacher.
                    </span>
                  </div>
                </div>
              )}

              {ttForm.teacherId && (() => {
                const selectedTeacher = teachers.find((t) => String(t._id) === String(ttForm.teacherId));
                const info = getTeacherSubjectInfo(ttForm.teacherId, ttModal);
                if (!selectedTeacher) return null;
                return (
                  <div className="dept-tt-teacher-info">
                    <div className="dept-tt-teacher-head">
                      <GraduationCap size={16} />
                      <span>
                        <strong>{selectedTeacher.name}</strong> teaches{' '}
                        <strong className="dept-tt-count-badge">
                          {info.totalCount} {info.totalCount === 1 ? 'Subject' : 'Subjects'}
                        </strong>
                        {info.classSubjects.length > 0 && (
                          <> ({info.classSubjects.length} in {ttModal.name}-{ttModal.section})</>
                        )}
                      </span>
                    </div>
                    {info.allSubjects.length > 0 ? (
                      <div className="dept-tt-chip-row">
                        {info.classSubjects.map((sub) => (
                          <button
                            key={`chip-cls-${sub}`}
                            type="button"
                            className={`dept-tt-sub-chip in-class ${ttForm.subject === sub ? 'active' : ''}`}
                            onClick={() => handleTtSubjectChange(sub)}
                          >
                            <BookOpen size={12} /> {sub}
                            <small>This Class</small>
                          </button>
                        ))}
                        {info.otherSubjects.map((sub) => (
                          <button
                            key={`chip-oth-${sub}`}
                            type="button"
                            className={`dept-tt-sub-chip ${ttForm.subject === sub ? 'active' : ''}`}
                            onClick={() => handleTtSubjectChange(sub)}
                          >
                            <BookOpen size={12} /> {sub}
                            <small>Other Class</small>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="dept-tt-teacher-empty">
                        No subjects assigned to {selectedTeacher.name} yet. Pick any subject from the Subject dropdown or select &ldquo;+ Type Custom Subject...&rdquo;.
                      </p>
                    )}
                  </div>
                );
              })()}
            </form>

            {ttLoading ? (
              <Loader label="Loading class timetable..." />
            ) : (
              <div className="dept-tt-wrap">
                <table className="dept-tt-table">
                  <thead>
                    <tr>
                      <th>Period</th>
                      {DAYS.map((d) => <th key={d}>{d.slice(0, 3)}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {PERIODS.map((pr) => (
                      <tr key={pr}>
                        <td><strong>{pr}</strong></td>
                        {DAYS.map((d) => {
                          const slot = ttSlots.find((s) => s.dayOfWeek === d && s.period === pr);
                          return (
                            <td key={d}>
                              {slot ? (
                                <div className="dept-tt-cell">
                                  <strong>{slot.subject}</strong>
                                  <span>{slot.teacherId?.name || 'Teacher'}</span>
                                  <small>{slot.startTime}–{slot.endTime}{slot.room ? ` • Rm ${slot.room}` : ''}</small>
                                  <button type="button" className="dept-tt-rm" onClick={() => handleDeleteTtSlot(slot._id)} aria-label="Remove period">
                                    <Trash2 size={11} />
                                  </button>
                                </div>
                              ) : (
                                <div className="dept-tt-free">Free</div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Teacher / Class Time Conflict Alert Popup */}
      {ttConflictPopup && (
        <div className="dept-alert-backdrop" role="alertdialog" aria-modal="true" onClick={() => setTtConflictPopup(null)}>
          <div className="dept-alert-box" onClick={(e) => e.stopPropagation()}>
            <div className="dept-alert-icon">
              <AlertTriangle size={28} />
            </div>
            <h3>{ttConflictPopup.title}</h3>
            <p>{ttConflictPopup.message}</p>
            <button type="button" className="dept-btn-pri" onClick={() => setTtConflictPopup(null)}>
              OK, Got It
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Departments;
