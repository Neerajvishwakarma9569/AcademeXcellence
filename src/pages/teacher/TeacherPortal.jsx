import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Trash2, FileDown, Send, Plus, Save, MailCheck, ShieldCheck, Upload, BookOpen, School, Eye, X, Users, CalendarClock, Megaphone, Pencil, FileSpreadsheet, Search, KeyRound, Copy } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Loader from '../../components/common/Loader';
import './CSS/TeacherPortal.css';

const ATT_STATUSES = ['PRESENT', 'ABSENT', 'LATE', 'HALF_DAY', 'LEAVE', 'HOLIDAY'];
const PERIOD_OPTIONS = ['Period 1', 'Period 2', 'Period 3', 'Period 4', 'Period 5', 'Period 6', 'Period 7', 'Period 8', 'Full Day'];
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SCHOOL_GRADES = ['LKG', 'UKG', ...Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`)];

const TeacherPortal = ({ section }) => {
  const { api, changePassword, refreshMe, theme, toggleTheme, logout } = useAuth();
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);

  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [profileData, setProfileData] = useState(null);
  const [history, setHistory] = useState([]);
  const [timetable, setTimetable] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [exams, setExams] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [messages, setMessages] = useState([]);

  // Forms
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [profForm, setProfForm] = useState({});
  const [emailForm, setEmailForm] = useState({ newEmail: '', otp: '', pendingEmail: '', devOtp: '' });
  const [classForm, setClassForm] = useState({ name: '', section: 'A', subject: '', room: '' });
  const [annForm, setAnnForm] = useState({ classId: '', title: '', message: '' });
  const [studentForm, setStudentForm] = useState({ classId: '', rollNumber: '', name: '', email: '', guardianName: '', guardianPhone: '' });
  const [studentSearch, setStudentSearch] = useState('');
  const [studentClassFilter, setStudentClassFilter] = useState('');
  const [studentSectionFilter, setStudentSectionFilter] = useState('');
  const [studentStatusFilter, setStudentStatusFilter] = useState('');
  const [availableSections, setAvailableSections] = useState([]);
  const [classDetail, setClassDetail] = useState(null);
  const [studentDetail, setStudentDetail] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [parentModalStudent, setParentModalStudent] = useState(null);
  const [parentForm, setParentForm] = useState({ name: '', email: '', phone: '', password: '', relationship: 'father', resetPassword: true });
  const [parentCreds, setParentCreds] = useState(null);
  const [parentCopied, setParentCopied] = useState(false);

  const openParentLoginModal = (stu) => {
    setParentCreds(null);
    setParentCopied(false);
    setParentModalStudent(stu);
    const pa = stu.parentAccount;
    setParentForm({
      name: pa?.name || stu.guardianName || stu.fatherName || `${stu.name} Parent`,
      email: pa?.email || stu.guardianEmail || '',
      phone: pa?.phone || stu.guardianPhone || '',
      password: '',
      relationship: pa?.relationship || 'father',
      resetPassword: Boolean(pa),
    });
  };

  const handleTeacherProvisionParent = async (e) => {
    e.preventDefault();
    if (!parentModalStudent) return;
    setBusy(true);
    try {
      const { data } = await api.post(
        `/teacher/students/${parentModalStudent._id}/parent-account`,
        parentForm
      );
      showToast(data?.message || 'Parent login saved!');
      if (data?.data?.credentials) {
        setParentCreds({ studentName: parentModalStudent.name, ...data.data.credentials });
      } else {
        setParentModalStudent(null);
      }
      loadData();
    } catch (err) {
      showToast(
        err.response?.data?.errors?.[0]?.message ||
          err.response?.data?.message ||
          'Failed to create parent login.',
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCopyParentCreds = async () => {
    if (!parentCreds) return;
    const text = `Parent Portal Login Details\nStudent: ${parentCreds.studentName}\nEmail: ${parentCreds.email}\nMobile: ${parentCreds.phone || '-'}\nPassword: ${parentCreds.password}\nLogin: ${window.location.origin}/login (Select "Parent" tab)`;
    try {
      await navigator.clipboard.writeText(text);
      setParentCopied(true);
      setTimeout(() => setParentCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  // Attendance Marking State
  const [attClassId, setAttClassId] = useState('');
  const [attDate, setAttDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [attPeriod, setAttPeriod] = useState('Period 1');
  const [attSubject, setAttSubject] = useState('');
  const [attEntries, setAttEntries] = useState({});
  const [attExistingCount, setAttExistingCount] = useState(0);
  const [attSummary, setAttSummary] = useState(null);

  // History & Reports State
  const [histFilters, setHistFilters] = useState({ classId: '', studentId: '', status: '', month: '', from: '', to: '' });
  const [histStudentSearch, setHistStudentSearch] = useState('');
  const [stuPickerQuery, setStuPickerQuery] = useState('');
  const [stuPickerOpen, setStuPickerOpen] = useState(false);
  const stuPickerRef = useRef(null);
  const [histSummary, setHistSummary] = useState(null);
  const [stuReportModal, setStuReportModal] = useState(null);
  const [stuReportMonth, setStuReportMonth] = useState('');
  const [stuReportLoading, setStuReportLoading] = useState(false);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (stuPickerRef.current && !stuPickerRef.current.contains(e.target)) {
        setStuPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);
  const [reportTab, setReportTab] = useState('attendance');
  const [reportData, setReportData] = useState(null);
  const [perfData, setPerfData] = useState(null);
  const [editAtt, setEditAtt] = useState(null);

  const [ttForm, setTtForm] = useState({ classId: '', dayOfWeek: 'Monday', period: 'Period 1', startTime: '09:00', endTime: '09:45', subject: '', room: '' });
  const [ttView, setTtView] = useState('weekly');
  const [ttDay, setTtDay] = useState(() => {
    const wd = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    return WEEKDAYS.includes(wd) ? wd : 'Monday';
  });
  const [ttClassFilter, setTtClassFilter] = useState('');
  const [ttSubjectFilter, setTtSubjectFilter] = useState('');
  const [ttScope, setTtScope] = useState('class');
  const [ttMeta, setTtMeta] = useState({ freePeriods: {}, periods: PERIOD_OPTIONS.slice(0, 8), days: WEEKDAYS });
  const [asgForm, setAsgForm] = useState({ classId: '', title: '', subject: '', dueDate: new Date().toISOString().slice(0, 10), maxMarks: 20, description: '' });
  const [asgFile, setAsgFile] = useState(null);
  const [asgEditId, setAsgEditId] = useState('');
  const [asgFilter, setAsgFilter] = useState({ classId: '', status: '' });
  const [reviewModal, setReviewModal] = useState(null);
  const [reviewStudents, setReviewStudents] = useState([]);
  const [reviewForm, setReviewForm] = useState({ studentId: '', status: 'reviewed', marks: '', feedback: '' });
  const [examForm, setExamForm] = useState({ classId: '', studentId: '', examName: '', subject: '', maxMarks: 100, obtainedMarks: '', examDate: new Date().toISOString().slice(0, 10), instructions: '', remarks: '' });
  const [editMarkModal, setEditMarkModal] = useState(null);
  const [leaveForm, setLeaveForm] = useState({ leaveType: 'casual', startDate: new Date().toISOString().slice(0, 10), endDate: new Date().toISOString().slice(0, 10), reason: '' });
  const [leaveDoc, setLeaveDoc] = useState(null);
  const [leaveStatusFilter, setLeaveStatusFilter] = useState('');
  const [msgForm, setMsgForm] = useState({ classId: '', recipientGroup: 'class_students', subject: '', body: '' });
  const [notifFilter, setNotifFilter] = useState('');
  const [msgFilter, setMsgFilter] = useState('');
  const [msgSearch, setMsgSearch] = useState('');
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [settingsData, setSettingsData] = useState(null);
  const [prefsForm, setPrefsForm] = useState({ language: 'en', emailNotifications: true, attendanceReminders: true, timetableAlerts: true, examUpdates: true });
  const [securityLogs, setSecurityLogs] = useState([]);

  const showToast = (text, type = 'success') => setToast({ text, type });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const clsRes = await api.get('/teacher/classes');
      const clsList = clsRes.data?.data || [];
      setClasses(clsList);
      if (!attClassId && clsList.length) {
        setAttClassId(clsList[0]._id);
        setAttSubject(clsList[0].subject || '');
      }

      if (section === 'profile' || section === 'subjects') {
        const res = await api.get('/teacher/profile');
        setProfileData(res.data.data);
        setPhotoPreview('');
        setPhotoFile(null);
        setProfForm({
          name: res.data.data.user.name || '',
          phone: res.data.data.user.phone || '',
          gender: res.data.data.profile.gender || '',
          dateOfBirth: res.data.data.profile.dateOfBirth ? res.data.data.profile.dateOfBirth.slice(0, 10) : '',
          address: res.data.data.profile.address || '',
          qualification: res.data.data.profile.qualification || '',
          experienceYears: res.data.data.profile.experienceYears || 0,
        });
        if (res.data.data.profile.pendingEmail) {
          setEmailForm((p) => ({ ...p, pendingEmail: res.data.data.profile.pendingEmail }));
        }
      }
      if (['students', 'attendance', 'marks'].includes(section)) {
        const params = new URLSearchParams();
        if (section === 'students' && studentClassFilter) params.set('classId', studentClassFilter);
        if (section === 'students' && studentSectionFilter) params.set('section', studentSectionFilter);
        if (section === 'students' && studentStatusFilter) params.set('status', studentStatusFilter);
        if (section === 'students' && studentSearch) params.set('search', studentSearch);
        if (section === 'attendance' && attClassId) params.set('classId', attClassId);
        const res = await api.get(`/teacher/students?${params.toString()}`);
        const list = res.data?.data || [];
        setStudents(list);
        if (res.data?.sections) setAvailableSections(res.data.sections);
        if (section === 'attendance') {
          let existingMap = new Map();
          if (attClassId && attDate && attPeriod) {
            const attRes = await api.get(
              `/teacher/attendance?classId=${encodeURIComponent(attClassId)}&date=${encodeURIComponent(attDate)}&period=${encodeURIComponent(attPeriod)}`
            );
            const existingRows = attRes.data?.data || [];
            existingRows.forEach((row) => {
              const sid = row.studentId?._id || row.studentId;
              if (sid) existingMap.set(sid, row);
            });
            setAttExistingCount(existingRows.length);
          } else {
            setAttExistingCount(0);
          }
          const map = {};
          list.forEach((s) => {
            const prev = existingMap.get(s._id);
            map[s._id] = {
              status: prev?.status || '',
              remarks: prev?.remarks || '',
              corrections: prev?.correctionHistory?.length || 0,
              saved: Boolean(prev),
            };
          });
          setAttEntries(map);
        }
      }
      if (section === 'attendance-history' || section === 'reports') {
        const params = new URLSearchParams();
        if (histFilters.classId) params.set('classId', histFilters.classId);
        if (histFilters.studentId) params.set('studentId', histFilters.studentId);
        if (histFilters.status) params.set('status', histFilters.status);
        if (histFilters.month) {
          params.set('month', histFilters.month);
        } else {
          if (histFilters.from) params.set('from', histFilters.from);
          if (histFilters.to) params.set('to', histFilters.to);
        }
        const stuParams = new URLSearchParams();
        if (histFilters.classId) stuParams.set('classId', histFilters.classId);
        const [attRepRes, stuListRes, perfRes] = await Promise.all([
          api.get(`/teacher/reports/attendance?${params.toString()}`),
          api.get(`/teacher/students?${stuParams.toString()}`),
          section === 'reports'
            ? api.get(`/teacher/reports/performance${histFilters.classId ? `?classId=${encodeURIComponent(histFilters.classId)}` : ''}`)
            : Promise.resolve(null),
        ]);
        const rep = attRepRes.data?.data || null;
        setReportData(rep);
        setHistSummary(rep?.summary || null);
        setHistory(rep?.records || []);
        setStudents(stuListRes.data?.data || []);
        if (perfRes?.data?.data) setPerfData(perfRes.data.data);
      }
      if (section === 'timetable') {
        const params = new URLSearchParams({ scope: ttScope });
        if (ttClassFilter) params.set('classId', ttClassFilter);
        if (ttSubjectFilter) params.set('subject', ttSubjectFilter);
        const res = await api.get(`/teacher/timetable?${params.toString()}`);
        setTimetable(res.data?.data || []);
        if (res.data?.meta) setTtMeta(res.data.meta);
      }
      if (section === 'assignments' || section === 'homework') {
        const kind = section === 'homework' ? 'homework' : 'assignment';
        const params = new URLSearchParams({ kind });
        if (asgFilter.classId) params.set('classId', asgFilter.classId);
        if (asgFilter.status) params.set('status', asgFilter.status);
        const res = await api.get(`/teacher/assignments?${params.toString()}`);
        setAssignments(res.data?.data || []);
      }
      if (section === 'exams' || section === 'marks') {
        const endpoint = section === 'marks' ? '/teacher/marks' : '/teacher/examinations';
        const res = await api.get(endpoint);
        setExams(res.data?.data || []);
      }
      if (section === 'leaves') {
        const res = await api.get('/teacher/leaves');
        setLeaves(res.data?.data || []);
      }
      if (section === 'notifications') {
        const res = await api.get('/teacher/notifications');
        setNotifications(res.data?.data || []);
      }
      if (section === 'messages') {
        const res = await api.get('/teacher/messages');
        setMessages(res.data?.data || []);
      }
      if (section === 'settings') {
        const [setRes, logRes] = await Promise.all([
          api.get('/teacher/settings'),
          api.get('/teacher/security/logs'),
        ]);
        const sd = setRes.data?.data || null;
        setSettingsData(sd);
        if (sd?.preferences) setPrefsForm(sd.preferences);
        setSecurityLogs(logRes.data?.data || []);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to load section.', 'error');
    } finally {
      setLoading(false);
    }
  }, [api, section, attClassId, attDate, attPeriod, histFilters, ttClassFilter, ttSubjectFilter, ttScope, asgFilter, studentClassFilter, studentSectionFilter, studentStatusFilter, studentSearch]);

  useEffect(() => {
    setToast(null);
    setClassDetail(null);
    setStudentDetail(null);
    setEditAtt(null);
    setReviewModal(null);
    loadData();
  }, [section, attClassId, attDate, attPeriod, histFilters, ttClassFilter, ttSubjectFilter, asgFilter, studentClassFilter, studentSectionFilter, studentStatusFilter, studentSearch, loadData]);

  const openReviewModal = async (asg) => {
    setReviewModal(asg);
    setReviewForm({ studentId: '', status: 'reviewed', marks: '', feedback: '' });
    try {
      const clsId = asg.classId?._id || asg.classId;
      if (clsId) {
        const res = await api.get(`/teacher/students?classId=${encodeURIComponent(clsId)}`);
        setReviewStudents(res.data?.data || []);
      } else {
        setReviewStudents([]);
      }
    } catch {
      setReviewStudents([]);
    }
  };

  const handleSaveAssignment = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('classId', asgForm.classId);
      fd.append('title', asgForm.title);
      fd.append('subject', asgForm.subject || 'General');
      fd.append('dueDate', asgForm.dueDate);
      fd.append('maxMarks', String(asgForm.maxMarks ?? 20));
      fd.append('description', asgForm.description || '');
      fd.append('kind', section === 'homework' ? 'homework' : 'assignment');
      if (asgFile) fd.append('attachment', asgFile);

      if (asgEditId) {
        await api.put(`/teacher/assignments/${asgEditId}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        showToast('Updated successfully.');
      } else {
        await api.post('/teacher/assignments', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        showToast(`${section === 'homework' ? 'Homework' : 'Assignment'} posted & notification sent.`);
      }
      setAsgEditId('');
      setAsgFile(null);
      setAsgForm({ classId: asgForm.classId, title: '', subject: '', dueDate: new Date().toISOString().slice(0, 10), maxMarks: 20, description: '' });
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Save failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const openClassDetail = async (classId) => {
    setModalLoading(true);
    try {
      const { data } = await api.get(`/teacher/classes/${classId}`);
      if (data?.success) setClassDetail(data.data);
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not load class details.', 'error');
    } finally {
      setModalLoading(false);
    }
  };

  const openStudentDetail = async (studentId) => {
    setModalLoading(true);
    try {
      const { data } = await api.get(`/teacher/students/${studentId}`);
      if (data?.success) setStudentDetail(data.data);
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not load student profile.', 'error');
    } finally {
      setModalLoading(false);
    }
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0] || null;
    setPhotoFile(file);
    if (file) {
      setPhotoPreview(URL.createObjectURL(file));
    } else {
      setPhotoPreview('');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!profForm.name || String(profForm.name).trim().length < 2) {
      showToast('Full name must be at least 2 characters.', 'error');
      return;
    }
    setBusy(true);
    try {
      const fd = new FormData();
      Object.entries(profForm).forEach(([k, v]) => fd.append(k, String(v ?? '')));
      if (photoFile) fd.append('photo', photoFile);
      await api.put('/teacher/profile', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      showToast('Profile saved successfully.');
      refreshMe();
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Profile update failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRequestEmailChange = async (e) => {
    e.preventDefault();
    if (!emailForm.newEmail.trim()) {
      showToast('Please enter a new email address.', 'error');
      return;
    }
    setBusy(true);
    try {
      const { data } = await api.post('/teacher/profile/email-request', {
        newEmail: emailForm.newEmail.trim(),
      });
      setEmailForm((p) => ({
        ...p,
        pendingEmail: data?.data?.pendingEmail || p.newEmail.trim(),
        devOtp: data?.data?.devVerificationOtp || '',
        otp: '',
      }));
      showToast(data?.message || 'Verification code sent.');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to request email change.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyEmailChange = async (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(emailForm.otp.trim())) {
      showToast('Enter the 6-digit verification code.', 'error');
      return;
    }
    setBusy(true);
    try {
      const { data } = await api.post('/teacher/profile/email-verify', {
        otp: emailForm.otp.trim(),
      });
      showToast(data?.message || 'Email verified and updated.');
      setEmailForm({ newEmail: '', otp: '', pendingEmail: '', devOtp: '' });
      refreshMe();
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'OTP verification failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleChangePasswordSubmit = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword.length < 6) {
      showToast('New password must be at least 6 characters.', 'error');
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      showToast('Passwords do not match.', 'error');
      return;
    }
    setBusy(true);
    try {
      await changePassword({
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      showToast('Password updated successfully.');
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      showToast(err.response?.data?.message || 'Password update failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const applyBulkStatus = (status) => {
    setAttEntries((prev) => {
      const next = { ...prev };
      students.forEach((s) => {
        next[s._id] = { ...(next[s._id] || { remarks: '' }), status };
      });
      return next;
    });
  };

  const toggleStudentCheck = (studentId, targetStatus) => {
    setAttEntries((prev) => {
      const current = prev[studentId] || { status: '', remarks: '', corrections: 0, saved: false };
      const nextStatus = current.status === targetStatus ? '' : targetStatus;
      return {
        ...prev,
        [studentId]: { ...current, status: nextStatus },
      };
    });
  };

  const handleSubmitAttendance = async () => {
    if (!attClassId || !students.length) {
      showToast('Select a class with students first.', 'error');
      return;
    }

    const unmarked = students.filter((s) => !attEntries[s._id]?.status);
    if (unmarked.length > 0) {
      showToast(
        `Please tick Present or Absent for ${unmarked.length} unmarked student(s) before submitting.`,
        'error'
      );
      return;
    }

    const entries = students.map((s) => ({
      studentId: s._id,
      status: attEntries[s._id]?.status,
      remarks: attEntries[s._id]?.remarks || '',
    }));

    setBusy(true);
    try {
      const { data } = await api.post('/teacher/attendance', {
        classId: attClassId,
        date: attDate,
        period: attPeriod,
        subject: attSubject || 'General',
        entries,
      });
      const summary = data.data || {};
      setAttSummary({
        saved: summary.saved ?? entries.length,
        presentCount: summary.presentCount ?? entries.filter((e) => e.status === 'PRESENT').length,
        absentCount: summary.absentCount ?? entries.filter((e) => e.status === 'ABSENT').length,
        lateCount: summary.lateCount ?? entries.filter((e) => e.status === 'LATE').length,
        otherCount: summary.otherCount ?? 0,
        attendanceRate:
          summary.attendanceRate ??
          (entries.length
            ? Math.round(
                (entries.filter((e) => e.status === 'PRESENT' || e.status === 'LATE').length /
                  entries.length) *
                  100
              )
            : 0),
        absentStudents:
          summary.absentStudents ||
          students
            .filter((s) => attEntries[s._id]?.status === 'ABSENT')
            .map((s) => ({ _id: s._id, name: s.name, rollNumber: s.rollNumber })),
        className: summary.className || '',
        section: summary.section || '',
        subject: summary.subject || attSubject || 'General',
        date: attDate,
        period: attPeriod,
      });
      showToast(data.message);
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Attendance save failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const applyHistoryPreset = (preset) => {
    const today = new Date();
    const toStr = today.toISOString().slice(0, 10);
    const curMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    if (preset === 'daily') {
      setHistFilters((p) => ({ ...p, month: '', from: toStr, to: toStr }));
    } else if (preset === 'weekly') {
      const d = new Date(today);
      d.setDate(today.getDate() - 6);
      setHistFilters((p) => ({ ...p, month: '', from: d.toISOString().slice(0, 10), to: toStr }));
    } else if (preset === 'monthly') {
      setHistFilters((p) => ({ ...p, month: curMonth, from: '', to: '' }));
    } else {
      setHistFilters((p) => ({ ...p, month: '', from: '', to: '' }));
    }
  };

  const openStudentReport = async (studentId, monthOverride) => {
    if (!studentId) return;
    const nextMonth = monthOverride !== undefined ? monthOverride : histFilters.month || '';
    setStuReportMonth(nextMonth);
    setStuReportLoading(true);
    try {
      const params = new URLSearchParams({ studentId });
      if (nextMonth) params.set('month', nextMonth);
      const { data } = await api.get(`/teacher/reports/attendance?${params.toString()}`);
      setStuReportModal({
        studentId,
        data: data?.data || null,
      });
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not load student attendance report.', 'error');
    } finally {
      setStuReportLoading(false);
    }
  };

  const handleExportReport = async (format = 'csv', overrides = null) => {
    try {
      const params = new URLSearchParams({ format });
      const targetClassId = overrides?.classId !== undefined ? overrides.classId : histFilters.classId;
      const targetStudentId = overrides?.studentId !== undefined ? overrides.studentId : histFilters.studentId;
      const targetMonth = overrides?.month !== undefined ? overrides.month : histFilters.month;
      const targetStatus = overrides?.status !== undefined ? overrides.status : histFilters.status;

      if (targetClassId) params.set('classId', targetClassId);
      if (targetStudentId) params.set('studentId', targetStudentId);
      if (targetStatus && !overrides?.studentId) params.set('status', targetStatus);
      if (targetMonth) {
        params.set('month', targetMonth);
      } else if (!overrides?.studentId) {
        if (histFilters.from) params.set('from', histFilters.from);
        if (histFilters.to) params.set('to', histFilters.to);
      }
      const res = await api.get(`/teacher/reports/attendance?${params.toString()}`, { responseType: 'blob' });
      const ext = format === 'excel' ? 'xlsx' : format;
      const slug = overrides?.fileLabel
        ? String(overrides.fileLabel).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
        : '';
      const fileName = slug
        ? `attendance-${slug}-${targetMonth || 'all'}.${ext}`
        : `teacher-attendance-report.${ext}`;
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      showToast(`Downloaded ${ext.toUpperCase()} report.`);
    } catch {
      showToast(`${format.toUpperCase()} export failed.`, 'error');
    }
  };

  const handleSaveAttendanceCorrection = async (e) => {
    e.preventDefault();
    if (!editAtt) return;
    setBusy(true);
    try {
      await api.put(`/teacher/attendance/${editAtt._id}`, {
        status: editAtt.status,
        remarks: editAtt.remarks,
      });
      showToast('Attendance updated with audit trail.');
      setEditAtt(null);
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Correction failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="tp-page">
      <header className="tp-head">
        <div>
          <h1 style={{ textTransform: 'capitalize' }}>{section.replaceAll('-', ' ')}</h1>
          <p>Tenant-scoped Teacher Portal connected to live MongoDB APIs.</p>
        </div>
        {(section === 'reports' || section === 'attendance-history') && (
          <div className="tp-status-row">
            <button type="button" className="tp-btn-sec" onClick={() => handleExportReport('pdf')}>
              <FileDown size={15} /> PDF
            </button>
            <button type="button" className="tp-btn-sec" onClick={() => handleExportReport('excel')}>
              <FileSpreadsheet size={15} /> Excel
            </button>
            <button type="button" className="tp-btn-pri" onClick={() => handleExportReport('csv')}>
              <FileDown size={15} /> CSV
            </button>
          </div>
        )}
      </header>

      {toast && (
        <div className={`tp-toast ${toast.type === 'error' ? 'error' : ''}`}>
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)}>✕</button>
        </div>
      )}

      {loading ? <Loader label="Loading..." /> : (
        <>
          {/* PROFILE */}
          {section === 'profile' && profileData && (
            <div className="tp-profile-stack">
              {/* Hero Card */}
              <div className="tp-card tp-prof-hero">
                <div className="tp-prof-avatar-wrap">
                  {photoPreview || profileData.profile.photo ? (
                    <img
                      src={photoPreview || profileData.profile.photo}
                      alt={profileData.user.name}
                      className="tp-photo-lg"
                    />
                  ) : (
                    <div className="tp-photo-lg tp-photo-fallback">
                      {(profileData.user.name || 'T').slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <label className="tp-upload-btn">
                    <Upload size={14} /> {photoFile ? 'Change Selected Photo' : 'Upload Photo'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handlePhotoChange}
                      hidden
                    />
                  </label>
                </div>
                <div className="tp-prof-identity">
                  <h2>{profileData.user.name}</h2>
                  <p>{profileData.user.email}</p>
                  <div className="tp-status-row">
                    <span className="tp-pill">{profileData.profile.teacherCode}</span>
                    <span className="tp-pill active">{profileData.profile.designation || 'Teacher'}</span>
                    <span className="tp-pill">{profileData.profile.department || 'Academics'}</span>
                    <span className="tp-meta-inline">
                      Joined:{' '}
                      {profileData.profile.joiningDate
                        ? new Date(profileData.profile.joiningDate).toLocaleDateString('en-IN')
                        : '—'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Personal & Professional Details */}
              <form className="tp-card" onSubmit={handleSaveProfile}>
                <h3 className="tp-card-title">Personal &amp; Professional Information</h3>
                <div className="tp-grid">
                  <div className="tp-field">
                    <label>Teacher ID (read-only)</label>
                    <input value={profileData.profile.teacherCode || ''} disabled />
                  </div>
                  <div className="tp-field">
                    <label>Joining Date (read-only)</label>
                    <input
                      value={
                        profileData.profile.joiningDate
                          ? new Date(profileData.profile.joiningDate).toLocaleDateString('en-IN')
                          : '—'
                      }
                      disabled
                    />
                  </div>
                  <div className="tp-field">
                    <label>Full Name *</label>
                    <input
                      value={profForm.name || ''}
                      onChange={(e) => setProfForm((p) => ({ ...p, name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="tp-field">
                    <label>Phone Number</label>
                    <input
                      value={profForm.phone || ''}
                      onChange={(e) => setProfForm((p) => ({ ...p, phone: e.target.value }))}
                      placeholder="+91 9876543210"
                    />
                  </div>
                  <div className="tp-field">
                    <label>Gender</label>
                    <select
                      value={profForm.gender || ''}
                      onChange={(e) => setProfForm((p) => ({ ...p, gender: e.target.value }))}
                    >
                      <option value="">Select gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div className="tp-field">
                    <label>Date of Birth</label>
                    <input
                      type="date"
                      value={profForm.dateOfBirth || ''}
                      onChange={(e) => setProfForm((p) => ({ ...p, dateOfBirth: e.target.value }))}
                    />
                  </div>
                  <div className="tp-field">
                    <label>Qualification</label>
                    <input
                      value={profForm.qualification || ''}
                      onChange={(e) => setProfForm((p) => ({ ...p, qualification: e.target.value }))}
                      placeholder="M.Sc., B.Ed."
                    />
                  </div>
                  <div className="tp-field">
                    <label>Experience (Years)</label>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={profForm.experienceYears ?? 0}
                      onChange={(e) => setProfForm((p) => ({ ...p, experienceYears: e.target.value }))}
                    />
                  </div>
                  <div className="tp-field">
                    <label>Department (Admin managed)</label>
                    <input value={profileData.profile.department || 'Academics'} disabled />
                  </div>
                  <div className="tp-field">
                    <label>Designation (Admin managed)</label>
                    <input value={profileData.profile.designation || 'Teacher'} disabled />
                  </div>
                  <div className="tp-field span-2">
                    <label>Address</label>
                    <textarea
                      rows={2}
                      value={profForm.address || ''}
                      onChange={(e) => setProfForm((p) => ({ ...p, address: e.target.value }))}
                      placeholder="Full residential address"
                    />
                  </div>
                </div>
                <button type="submit" className="tp-btn-pri" disabled={busy}>
                  <Save size={15} /> {busy ? 'Saving...' : 'Save Profile'}
                </button>
              </form>

              {/* Assigned Subjects & Classes */}
              <div className="tp-card">
                <h3 className="tp-card-title">Assigned Subjects &amp; Classes</h3>
                <div className="tp-assign-grid">
                  <div>
                    <div className="tp-mini-label">
                      <BookOpen size={14} /> Assigned Subjects (Admin managed)
                    </div>
                    <div className="tp-status-row">
                      {[...new Set([
                        ...(profileData.profile.assignedSubjects || []),
                        ...(profileData.assignedClasses || []).map((c) => c.subject),
                      ])]
                        .filter(Boolean)
                        .map((sub) => (
                          <span key={sub} className="tp-pill">{sub}</span>
                        ))}
                      {!(profileData.profile.assignedSubjects || []).length &&
                        !(profileData.assignedClasses || []).length && (
                          <span className="tp-muted-text">No subjects assigned yet.</span>
                        )}
                    </div>
                  </div>
                  <div>
                    <div className="tp-mini-label">
                      <School size={14} /> Assigned Classes
                    </div>
                    <div className="tp-status-row">
                      {(profileData.assignedClasses || []).length ? (
                        profileData.assignedClasses.map((c) => (
                          <span key={c._id} className="tp-pill active">
                            {c.name}-{c.section} ({c.subject})
                          </span>
                        ))
                      ) : (
                        <span className="tp-muted-text">No classes assigned yet.</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Email Update & Change Password side by side */}
              <div className="tp-grid">
                <div className="tp-card">
                  <h3 className="tp-card-title">
                    <MailCheck size={16} /> Update Email (With Verification)
                  </h3>
                  <p className="tp-muted-text">
                    Current email: <strong>{profileData.user.email}</strong>
                  </p>
                  <form className="tp-subform" onSubmit={handleRequestEmailChange}>
                    <div className="tp-field">
                      <label>New Email Address</label>
                      <input
                        type="email"
                        value={emailForm.newEmail}
                        onChange={(e) => setEmailForm((p) => ({ ...p, newEmail: e.target.value }))}
                        placeholder="newemail@school.edu"
                        required
                      />
                    </div>
                    <button type="submit" className="tp-btn-sec" disabled={busy}>
                      Send Verification Code
                    </button>
                  </form>

                  {emailForm.pendingEmail && (
                    <form className="tp-subform tp-verify-box" onSubmit={handleVerifyEmailChange}>
                      <div className="tp-muted-text">
                        Pending verification for <strong>{emailForm.pendingEmail}</strong>
                        {emailForm.devOtp && (
                          <span className="tp-dev-otp"> (Dev OTP: {emailForm.devOtp})</span>
                        )}
                      </div>
                      <div className="tp-field">
                        <label>6-Digit Verification Code</label>
                        <input
                          type="text"
                          maxLength={6}
                          value={emailForm.otp}
                          onChange={(e) =>
                            setEmailForm((p) => ({ ...p, otp: e.target.value.replace(/\D/g, '') }))
                          }
                          placeholder="123456"
                          required
                        />
                      </div>
                      <button type="submit" className="tp-btn-pri" disabled={busy}>
                        Verify &amp; Update Email
                      </button>
                    </form>
                  )}
                </div>

                <form className="tp-card" onSubmit={handleChangePasswordSubmit}>
                  <h3 className="tp-card-title">
                    <ShieldCheck size={16} /> Change Password
                  </h3>
                  <div className="tp-field">
                    <label>Current Password</label>
                    <input
                      type="password"
                      value={pwdForm.currentPassword}
                      onChange={(e) => setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="tp-field">
                    <label>New Password</label>
                    <input
                      type="password"
                      value={pwdForm.newPassword}
                      onChange={(e) => setPwdForm((p) => ({ ...p, newPassword: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="tp-field">
                    <label>Confirm New Password</label>
                    <input
                      type="password"
                      value={pwdForm.confirmPassword}
                      onChange={(e) => setPwdForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                      required
                    />
                  </div>
                  <button type="submit" className="tp-btn-pri" disabled={busy}>
                    Update Password
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* CLASSES */}
          {section === 'classes' && (
            <>
              <form className="tp-card" onSubmit={async (e) => { e.preventDefault(); await api.post('/teacher/classes', classForm); setClassForm({ name: '', section: 'A', subject: '', room: '' }); showToast('Class created.'); loadData(); }}>
                <h3 className="tp-card-title">Add Assigned Class</h3>
                <div className="tp-grid">
                  <div className="tp-field"><label>Class Name *</label><input value={classForm.name} onChange={(e) => setClassForm((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. Grade 10" required /></div>
                  <div className="tp-field"><label>Section</label><input value={classForm.section} onChange={(e) => setClassForm((p) => ({ ...p, section: e.target.value }))} /></div>
                  <div className="tp-field"><label>Subject *</label><input value={classForm.subject} onChange={(e) => setClassForm((p) => ({ ...p, subject: e.target.value }))} placeholder="Mathematics" required /></div>
                  <div className="tp-field"><label>Room</label><input value={classForm.room} onChange={(e) => setClassForm((p) => ({ ...p, room: e.target.value }))} /></div>
                </div>
                <button type="submit" className="tp-btn-pri"><Plus size={15} /> Create Class</button>
              </form>

              {classes.length === 0 ? (
                <div className="tp-card">
                  <div className="tp-empty">No assigned classes yet. Create one above or ask your Organization Admin to assign classes.</div>
                </div>
              ) : (
                <div className="tp-grid-3">
                  {classes.map((c) => (
                    <article key={c._id} className="tp-card tp-class-card">
                      <div className="tp-class-head">
                        <h3>{c.name} - {c.section}</h3>
                        <span className="tp-pill">{c.studentCount || 0} students</span>
                      </div>
                      <div className="tp-status-row">
                        <span className={`tp-pill ${c.isClassTeacher ? 'PRESENT' : ''}`}>
                          {c.isClassTeacher ? 'Class Teacher' : 'Subject Teacher'}
                        </span>
                        {(c.mySubjects || []).length > 0 && c.mySubjects.map((sub) => (
                          <span key={sub} className="tp-pill">{sub}</span>
                        ))}
                      </div>
                      <div className="tp-muted-text">
                        Class Teacher: <strong>{c.classTeacherId?.name || (c.isClassTeacher ? 'You' : '—')}</strong> • Room: {c.room || '—'}
                      </div>
                      <div className="tp-status-row">
                        <span className="tp-pill PRESENT">
                          {c.attendanceSummary?.rate ?? 0}% Attendance
                        </span>
                        <span className="tp-pill">
                          {c.announcementCount || 0} announcements
                        </span>
                      </div>
                      <div className="tp-card-actions">
                        <button type="button" className="tp-btn-sec" onClick={() => openClassDetail(c._id)}>
                          <Eye size={13} /> View Details
                        </button>
                        <button
                          type="button"
                          className="tp-btn-sec tp-btn-danger"
                          onClick={async () => {
                            await api.delete(`/teacher/classes/${c._id}`);
                            showToast('Class deleted.');
                            loadData();
                          }}
                        >
                          <Trash2 size={13} /> Delete
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}

              {classes.length > 0 && (
                <form className="tp-card" onSubmit={async (e) => { e.preventDefault(); await api.post(`/teacher/classes/${annForm.classId || classes[0]._id}/announcements`, annForm); setAnnForm({ classId: '', title: '', message: '' }); showToast('Class announcement posted.'); loadData(); }}>
                  <h3 className="tp-card-title"><Megaphone size={16} /> Post Class Announcement</h3>
                  <div className="tp-grid">
                    <div className="tp-field"><label>Class</label><select value={annForm.classId} onChange={(e) => setAnnForm((p) => ({ ...p, classId: e.target.value }))}>{classes.map((c) => <option key={c._id} value={c._id}>{c.name}-{c.section}</option>)}</select></div>
                    <div className="tp-field"><label>Title</label><input value={annForm.title} onChange={(e) => setAnnForm((p) => ({ ...p, title: e.target.value }))} required /></div>
                    <div className="tp-field span-2"><label>Message</label><textarea rows={2} value={annForm.message} onChange={(e) => setAnnForm((p) => ({ ...p, message: e.target.value }))} required /></div>
                  </div>
                  <button type="submit" className="tp-btn-pri"><Send size={14} /> Post Announcement</button>
                </form>
              )}

              {classDetail && (
                <div className="tp-modal-backdrop" onClick={() => setClassDetail(null)}>
                  <div className="tp-modal" onClick={(e) => e.stopPropagation()}>
                    <div className="tp-modal-head">
                      <div>
                        <h2>{classDetail.classRoom.name} - {classDetail.classRoom.section}</h2>
                        <p className="tp-muted-text">
                          Subject: <strong>{classDetail.classRoom.subject}</strong> • Room: {classDetail.classRoom.room || '—'} • Year: {classDetail.classRoom.academicYear}
                        </p>
                      </div>
                      <button type="button" className="tp-icon-close" onClick={() => setClassDetail(null)} aria-label="Close modal">
                        <X size={18} />
                      </button>
                    </div>

                    <div className="tp-mini-kpis">
                      <div className="tp-mini-kpi"><span>Active Strength</span><strong>{classDetail.strength}</strong></div>
                      <div className="tp-mini-kpi"><span>Attendance Rate</span><strong>{classDetail.attendanceSummary.rate}%</strong></div>
                      <div className="tp-mini-kpi"><span>Present</span><strong>{classDetail.attendanceSummary.present}</strong></div>
                      <div className="tp-mini-kpi"><span>Absent</span><strong>{classDetail.attendanceSummary.absent}</strong></div>
                    </div>

                    <div className="tp-modal-section">
                      <h4><Users size={14} /> Enrolled Students ({classDetail.students.length})</h4>
                      {classDetail.students.length ? (
                        <div className="tp-table-wrap">
                          <table className="tp-table">
                            <thead><tr><th>Roll</th><th>Name</th><th>Guardian</th><th>Status</th></tr></thead>
                            <tbody>
                              {classDetail.students.map((s) => (
                                <tr key={s._id}>
                                  <td><strong>{s.rollNumber}</strong></td>
                                  <td>{s.name}</td>
                                  <td>{s.guardianName || '—'} {s.guardianPhone ? `(${s.guardianPhone})` : ''}</td>
                                  <td><span className={`tp-pill ${s.status}`}>{s.status}</span></td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="tp-empty">No students enrolled in this class yet.</div>
                      )}
                    </div>

                    <div className="tp-modal-section">
                      <h4><CalendarClock size={14} /> Class Schedule</h4>
                      {classDetail.schedule.length ? (
                        <div className="tp-status-row">
                          {classDetail.schedule.map((slot) => (
                            <span key={slot._id} className="tp-pill">
                              {slot.dayOfWeek} {slot.startTime}–{slot.endTime} • {slot.subject} ({slot.period})
                            </span>
                          ))}
                        </div>
                      ) : (
                        <div className="tp-muted-text">No timetable slots assigned to this class yet.</div>
                      )}
                    </div>

                    <div className="tp-modal-section">
                      <h4><Megaphone size={14} /> Announcements ({classDetail.classRoom.announcements?.length || 0})</h4>
                      {(classDetail.classRoom.announcements || []).length ? (
                        <div className="tp-ann-list">
                          {classDetail.classRoom.announcements.map((ann, idx) => (
                            <div key={ann._id || idx} className="tp-ann-item">
                              <strong>{ann.title}</strong>
                              <p>{ann.message}</p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="tp-muted-text">No announcements posted for this class yet.</div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* SUBJECTS */}
          {section === 'subjects' && (
            <div className="tp-card">
              <h3 style={{ margin: 0 }}>Assigned Subjects</h3>
              <div className="tp-status-row">
                {[...new Set([...(profileData?.profile?.assignedSubjects || []), ...classes.map((c) => c.subject)])].filter(Boolean).map((sub) => (
                  <span key={sub} className="tp-pill">{sub}</span>
                ))}
              </div>
              {classes.length === 0 && <div className="tp-empty">Add classes or update profile subjects to view them here.</div>}
            </div>
          )}

          {/* STUDENTS */}
          {section === 'students' && (
            <>
              <form
                className="tp-card"
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBusy(true);
                  try {
                    const { data } = await api.post('/teacher/students', studentForm);
                    setStudentForm({
                      classId: data?.data?.classId || studentForm.classId,
                      rollNumber: '',
                      name: '',
                      email: '',
                      guardianName: '',
                      guardianPhone: '',
                    });
                    showToast(data?.message || 'Student added.');
                    loadData();
                  } catch (err) {
                    showToast(err.response?.data?.message || 'Could not add student.', 'error');
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <h3 className="tp-card-title">Add Student to Class</h3>
                <div className="tp-grid">
                  <div className="tp-field">
                    <label>Select Class *</label>
                    <select
                      value={studentForm.classId}
                      onChange={(e) => setStudentForm((p) => ({ ...p, classId: e.target.value }))}
                      required
                    >
                      <option value="">-- Select Class --</option>
                      {classes.length > 0 && (
                        <optgroup label="Your Assigned Classes">
                          {classes.map((c) => (
                            <option key={c._id} value={c._id}>
                              {c.name} - Section {c.section}
                              {c.isClassTeacher ? ' [Class Teacher]' : ''}
                              {c.subject && c.subject !== 'General' ? ` (${c.subject})` : ''}
                            </option>
                          ))}
                        </optgroup>
                      )}
                      <optgroup label="School Classes (LKG–12)">
                        {SCHOOL_GRADES.filter((g) => !classes.some((c) => c.name === g)).map((g) => (
                          <option key={g} value={`grade:${g}`}>
                            {g} (Section A)
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </div>
                  <div className="tp-field"><label>Roll Number *</label><input value={studentForm.rollNumber} onChange={(e) => setStudentForm((p) => ({ ...p, rollNumber: e.target.value }))} placeholder="e.g. 01" required /></div>
                  <div className="tp-field"><label>Student Name *</label><input value={studentForm.name} onChange={(e) => setStudentForm((p) => ({ ...p, name: e.target.value }))} placeholder="Full Name" required /></div>
                  <div className="tp-field"><label>Student Email</label><input type="email" value={studentForm.email} onChange={(e) => setStudentForm((p) => ({ ...p, email: e.target.value }))} /></div>
                  <div className="tp-field"><label>Guardian Name</label><input value={studentForm.guardianName} onChange={(e) => setStudentForm((p) => ({ ...p, guardianName: e.target.value }))} /></div>
                  <div className="tp-field"><label>Guardian Phone</label><input value={studentForm.guardianPhone} onChange={(e) => setStudentForm((p) => ({ ...p, guardianPhone: e.target.value }))} /></div>
                </div>
                <button type="submit" className="tp-btn-pri" disabled={busy}>
                  <Plus size={15} /> {busy ? 'Adding...' : 'Add Student'}
                </button>
              </form>

              <div className="tp-card">
                <div className="tp-filter-row">
                  <input
                    className="tp-filter-input"
                    placeholder="Search name, roll, email, or guardian..."
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                  />
                  <select className="tp-filter-input" value={studentClassFilter} onChange={(e) => setStudentClassFilter(e.target.value)}>
                    <option value="">All Assigned Classes</option>
                    {classes.map((c) => <option key={c._id} value={c._id}>{c.name}-{c.section}</option>)}
                  </select>
                  <select className="tp-filter-input" value={studentSectionFilter} onChange={(e) => setStudentSectionFilter(e.target.value)}>
                    <option value="">All Sections</option>
                    {availableSections.map((sec) => <option key={sec} value={sec}>Section {sec}</option>)}
                  </select>
                  <select className="tp-filter-input" value={studentStatusFilter} onChange={(e) => setStudentStatusFilter(e.target.value)}>
                    <option value="">All Status</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
                {students.length === 0 ? <div className="tp-empty">No students found in your assigned classes.</div> : (
                  <div className="tp-table-wrap">
                    <table className="tp-table">
                      <thead><tr><th>Roll</th><th>Student</th><th>Class</th><th>Guardian</th><th>Parent Login</th><th>Status</th><th>Action</th></tr></thead>
                      <tbody>
                        {students.map((s) => (
                          <tr key={s._id}>
                            <td><strong>{s.rollNumber}</strong></td>
                            <td>{s.name}<div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>{s.email}</div></td>
                            <td>{s.classId?.name}-{s.classId?.section}</td>
                            <td>{s.guardianName || '—'} {s.guardianPhone ? `(${s.guardianPhone})` : ''}</td>
                            <td>
                              {s.parentAccount ? (
                                <div style={{ fontSize: '0.74rem' }}>
                                  <span className="tp-pill active" style={{ marginBottom: 2, display: 'inline-block' }}>Linked</span>
                                  <div><strong>{s.parentAccount.email}</strong></div>
                                  <div style={{ color: 'var(--text-muted)' }}>{s.parentAccount.phone || '—'}</div>
                                </div>
                              ) : (
                                <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>No login yet</span>
                              )}
                            </td>
                            <td><span className={`tp-pill ${s.status}`}>{s.status}</span></td>
                            <td>
                              <div className="tp-status-row">
                                <button
                                  type="button"
                                  className="tp-btn-pri"
                                  style={{ padding: '6px 10px', fontSize: '0.74rem' }}
                                  onClick={() => openParentLoginModal(s)}
                                >
                                  <KeyRound size={13} /> {s.parentAccount ? 'Reset Parent' : 'Parent Login'}
                                </button>
                                <button type="button" className="tp-btn-sec" disabled={modalLoading} onClick={() => openStudentDetail(s._id)}>
                                  <Eye size={13} /> Profile
                                </button>
                                <button
                                  type="button"
                                  className="tp-btn-sec tp-btn-danger"
                                  title="Delete student"
                                  onClick={async () => {
                                    if (!window.confirm(`Delete student "${s.name}" (#${s.rollNumber}) and their attendance records?`)) return;
                                    try {
                                      await api.delete(`/teacher/students/${s._id}`);
                                      showToast('Student deleted successfully.');
                                      loadData();
                                    } catch (err) {
                                      showToast(err.response?.data?.message || 'Failed to delete student.', 'error');
                                    }
                                  }}
                                >
                                  <Trash2 size={13} /> Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {parentModalStudent && (
                <div className="tp-modal-backdrop" style={{ zIndex: 120 }} onClick={() => setParentModalStudent(null)}>
                  <div className="tp-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
                    <div className="tp-modal-head">
                      <div>
                        <h2>{parentCreds ? 'Parent Login Ready!' : `Parent Login — ${parentModalStudent.name}`}</h2>
                        <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {parentModalStudent.classId?.name}-{parentModalStudent.classId?.section} &bull; Roll #{parentModalStudent.rollNumber}
                        </p>
                      </div>
                      <button type="button" className="tp-btn-sec" onClick={() => setParentModalStudent(null)} aria-label="Close">
                        <X size={16} />
                      </button>
                    </div>

                    {parentCreds ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div className="tp-detail-box">
                          <div>Student: <strong>{parentCreds.studentName}</strong></div>
                          <div>Email ID: <strong>{parentCreds.email}</strong></div>
                          <div>Mobile: <strong>{parentCreds.phone || '—'}</strong></div>
                          <div>Password: <strong style={{ fontFamily: 'monospace', color: '#2563eb' }}>{parentCreds.password}</strong></div>
                        </div>
                        <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          Parent <strong>/login</strong> par <strong>&ldquo;Parent&rdquo;</strong> tab select karke Email ya Mobile Number + Password se login kar sakte hain aur apne bache ki sabhi details dekh sakte hain.
                        </p>
                        <div className="tp-status-row">
                          <button type="button" className="tp-btn-pri" onClick={handleCopyParentCreds}>
                            <Copy size={14} /> {parentCopied ? 'Copied!' : 'Copy Details'}
                          </button>
                          <button type="button" className="tp-btn-sec" onClick={() => setParentModalStudent(null)}>
                            Done
                          </button>
                        </div>
                      </div>
                    ) : (
                      <form onSubmit={handleTeacherProvisionParent} style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                        <div className="tp-field">
                          <label>Parent Full Name *</label>
                          <input value={parentForm.name} onChange={(e) => setParentForm((p) => ({ ...p, name: e.target.value }))} required />
                        </div>
                        <div className="tp-field">
                          <label>Parent Email ID *</label>
                          <input type="email" value={parentForm.email} onChange={(e) => setParentForm((p) => ({ ...p, email: e.target.value }))} required />
                        </div>
                        <div className="tp-field">
                          <label>Registered Mobile Number *</label>
                          <input value={parentForm.phone} onChange={(e) => setParentForm((p) => ({ ...p, phone: e.target.value }))} required />
                        </div>
                        <div className="tp-field">
                          <label>Relationship</label>
                          <select value={parentForm.relationship} onChange={(e) => setParentForm((p) => ({ ...p, relationship: e.target.value }))}>
                            <option value="father">Father</option>
                            <option value="mother">Mother</option>
                            <option value="guardian">Guardian</option>
                            <option value="other">Other</option>
                          </select>
                        </div>
                        <div className="tp-field">
                          <label>Password (leave blank to auto-generate)</label>
                          <input
                            type="text"
                            value={parentForm.password}
                            onChange={(e) => setParentForm((p) => ({ ...p, password: e.target.value }))}
                            placeholder="e.g. Parent@123"
                          />
                        </div>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.79rem', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={parentForm.resetPassword}
                            onChange={(e) => setParentForm((p) => ({ ...p, resetPassword: e.target.checked }))}
                          />
                          <span>Reset password if this parent email already exists</span>
                        </label>
                        <div className="tp-status-row">
                          <button type="submit" className="tp-btn-pri" disabled={busy}>
                            <KeyRound size={14} /> {busy ? 'Saving...' : 'Create / Save Parent Login'}
                          </button>
                          <button type="button" className="tp-btn-sec" onClick={() => setParentModalStudent(null)}>
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              )}

              {studentDetail && (
                <div className="tp-modal-backdrop" onClick={() => setStudentDetail(null)}>
                  <div className="tp-modal" onClick={(e) => e.stopPropagation()}>
                    <div className="tp-modal-head">
                      <div>
                        <h2>{studentDetail.student.name}</h2>
                        <p className="tp-muted-text">
                          Roll: <strong>{studentDetail.student.rollNumber}</strong> • Class:{' '}
                          <strong>{studentDetail.student.classId?.name}-{studentDetail.student.classId?.section}</strong> •{' '}
                          {studentDetail.student.classId?.subject} ({studentDetail.student.classId?.academicYear})
                        </p>
                      </div>
                      <button type="button" className="tp-icon-close" onClick={() => setStudentDetail(null)} aria-label="Close modal">
                        <X size={18} />
                      </button>
                    </div>

                    <div className="tp-grid">
                      <div className="tp-detail-box">
                        <div className="tp-mini-label">Academic &amp; Contact</div>
                        <div>Email: <strong>{studentDetail.student.email || '—'}</strong></div>
                        <div>Phone: <strong>{studentDetail.student.phone || '—'}</strong></div>
                        <div>Gender: <strong style={{ textTransform: 'capitalize' }}>{studentDetail.student.gender || '—'}</strong></div>
                        <div>Status: <span className={`tp-pill ${studentDetail.student.status}`}>{studentDetail.student.status}</span></div>
                      </div>
                      <div className="tp-detail-box">
                        <div className="tp-mini-label">Authorized Parent / Guardian</div>
                        <div>Name: <strong>{studentDetail.student.guardianName || '—'}</strong></div>
                        <div>Contact: <strong>{studentDetail.student.guardianPhone || '—'}</strong></div>
                        <div style={{ marginTop: 6 }}>
                          Portal Login:{' '}
                          <strong>
                            {studentDetail.student.parentAccount?.email || 'Not created yet'}
                          </strong>
                        </div>
                        <button
                          type="button"
                          className="tp-btn-pri"
                          style={{ marginTop: 8, padding: '6px 10px', fontSize: '0.74rem' }}
                          onClick={() => openParentLoginModal(studentDetail.student)}
                        >
                          <KeyRound size={13} /> {studentDetail.student.parentAccount ? 'Reset Parent Password' : 'Create Parent Login'}
                        </button>
                      </div>
                    </div>

                    <div className="tp-mini-kpis">
                      <div className="tp-mini-kpi"><span>Attendance %</span><strong>{studentDetail.attendanceSummary.percentage}%</strong></div>
                      <div className="tp-mini-kpi"><span>Present</span><strong>{studentDetail.attendanceSummary.present}</strong></div>
                      <div className="tp-mini-kpi"><span>Late</span><strong>{studentDetail.attendanceSummary.late}</strong></div>
                      <div className="tp-mini-kpi"><span>Absent</span><strong>{studentDetail.attendanceSummary.absent}</strong></div>
                    </div>

                    <div className="tp-modal-section">
                      <h4>Academic Results</h4>
                      {studentDetail.academicResults.length ? (
                        <div className="tp-table-wrap">
                          <table className="tp-table">
                            <thead><tr><th>Exam</th><th>Subject</th><th>Marks</th><th>Grade</th></tr></thead>
                            <tbody>
                              {studentDetail.academicResults.map((res) => (
                                <tr key={res._id}>
                                  <td><strong>{res.examName}</strong></td>
                                  <td>{res.subject}</td>
                                  <td>{res.obtainedMarks} / {res.maxMarks}</td>
                                  <td><span className="tp-pill">{res.grade}</span></td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="tp-muted-text">No exam marks recorded for this student yet.</div>
                      )}
                    </div>

                    <div className="tp-modal-section">
                      <h4>Recent Attendance History</h4>
                      {studentDetail.attendanceHistory.length ? (
                        <div className="tp-table-wrap">
                          <table className="tp-table">
                            <thead><tr><th>Date</th><th>Period</th><th>Subject</th><th>Status</th><th>Remarks</th></tr></thead>
                            <tbody>
                              {studentDetail.attendanceHistory.map((att) => (
                                <tr key={att._id}>
                                  <td>{new Date(att.date).toLocaleDateString('en-IN')}</td>
                                  <td>{att.period}</td>
                                  <td>{att.subject}</td>
                                  <td><span className={`tp-pill ${att.status}`}>{att.status}</span></td>
                                  <td>{att.remarks || '—'}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="tp-muted-text">No attendance records yet for this student.</div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* MARK STUDENT ATTENDANCE */}
          {section === 'attendance' && (() => {
            const presentCount = students.filter((s) => attEntries[s._id]?.status === 'PRESENT').length;
            const absentCount = students.filter((s) => attEntries[s._id]?.status === 'ABSENT').length;
            const otherCount = students.filter((s) => {
              const st = attEntries[s._id]?.status;
              return st && st !== 'PRESENT' && st !== 'ABSENT';
            }).length;
            const unmarkedCount = students.filter((s) => !attEntries[s._id]?.status).length;

            return (
              <div className="tp-card">
                <div className="tp-grid">
                  <div className="tp-field">
                    <label>Class / Section</label>
                    <select
                      value={attClassId}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        setAttClassId(nextId);
                        setAttSummary(null);
                        const matched = classes.find((c) => c._id === nextId);
                        if (matched?.subject) setAttSubject(matched.subject);
                      }}
                    >
                      <option value="">Select class</option>
                      {classes.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.name}-{c.section}
                          {c.isClassTeacher ? ' [Class Teacher]' : ''}
                          {(c.mySubjects || []).length ? ` (${c.mySubjects.join(', ')})` : c.subject ? ` (${c.subject})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="tp-field">
                    <label>Attendance Date</label>
                    <input
                      type="date"
                      max={new Date().toISOString().slice(0, 10)}
                      value={attDate}
                      onChange={(e) => {
                        setAttDate(e.target.value);
                        setAttSummary(null);
                      }}
                    />
                  </div>
                  <div className="tp-field">
                    <label>Period</label>
                    <select
                      value={attPeriod}
                      onChange={(e) => {
                        setAttPeriod(e.target.value);
                        setAttSummary(null);
                      }}
                    >
                      {PERIOD_OPTIONS.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                  <div className="tp-field">
                    <label>Subject</label>
                    <input value={attSubject} onChange={(e) => setAttSubject(e.target.value)} placeholder="Subject name" />
                  </div>
                </div>

                {attSummary && (
                  <div className="tp-att-summary-card" role="status">
                    <div className="tp-att-summary-head">
                      <div>
                        <h3>Attendance Submitted Summary</h3>
                        <p>
                          {attSummary.className ? `${attSummary.className}-${attSummary.section} • ` : ''}
                          {attSummary.date} • {attSummary.period} • {attSummary.subject}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="tp-icon-close"
                        onClick={() => setAttSummary(null)}
                        aria-label="Dismiss summary"
                      >
                        ×
                      </button>
                    </div>
                    <div className="tp-att-summary-kpis">
                      <div className="tp-att-sum-box">
                        <span>Total Students</span>
                        <strong>{attSummary.saved}</strong>
                      </div>
                      <div className="tp-att-sum-box present">
                        <span>Present</span>
                        <strong>{attSummary.presentCount}</strong>
                      </div>
                      <div className="tp-att-sum-box absent">
                        <span>Absent</span>
                        <strong>{attSummary.absentCount}</strong>
                      </div>
                      <div className="tp-att-sum-box rate">
                        <span>Attendance %</span>
                        <strong>{attSummary.attendanceRate}%</strong>
                      </div>
                    </div>
                    {attSummary.absentStudents?.length > 0 ? (
                      <div className="tp-att-absent-list">
                        <strong>Absent Students ({attSummary.absentStudents.length}):</strong>
                        {attSummary.absentStudents.map((st) => (
                          <span key={st._id} className="tp-pill ABSENT">
                            {st.name} (#{st.rollNumber})
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="tp-att-absent-list">
                        <span className="tp-pill PRESENT">All students marked Present!</span>
                      </div>
                    )}
                    {(attSummary.lateCount > 0 || attSummary.otherCount > 0) && (
                      <div className="tp-att-absent-list">
                        {attSummary.lateCount > 0 && (
                          <span className="tp-pill LATE">Late: {attSummary.lateCount}</span>
                        )}
                        {attSummary.otherCount > 0 && (
                          <span className="tp-pill">Other: {attSummary.otherCount}</span>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {attExistingCount > 0 && (
                  <div className="tp-info-bar">
                    Loaded <strong>{attExistingCount}</strong> already saved record(s) for this class, date &amp; period. Changes will be saved to the correction audit history.
                  </div>
                )}

                {students.length === 0 ? (
                  <div className="tp-empty">Select a class with students to mark attendance.</div>
                ) : (
                  <>
                    <div className="tp-att-toolbar">
                      <div className="tp-status-row">
                        <button type="button" className="tp-btn-sec" onClick={() => applyBulkStatus('PRESENT')}>
                          Tick All Present
                        </button>
                        <button type="button" className="tp-btn-sec" onClick={() => applyBulkStatus('ABSENT')}>
                          Tick All Absent
                        </button>
                        <button type="button" className="tp-btn-sec" onClick={() => applyBulkStatus('')}>
                          Clear All
                        </button>
                      </div>
                      <div className="tp-status-row">
                        <span className="tp-pill">Total: {students.length}</span>
                        <span className="tp-pill PRESENT">Present: {presentCount}</span>
                        <span className="tp-pill ABSENT">Absent: {absentCount}</span>
                        {otherCount > 0 && <span className="tp-pill LATE">Other: {otherCount}</span>}
                        {unmarkedCount > 0 && (
                          <span className="tp-pill UNMARKED">Unmarked: {unmarkedCount}</span>
                        )}
                      </div>
                    </div>

                    <div className="tp-table-wrap">
                      <table className="tp-table">
                        <thead>
                          <tr>
                            <th>Roll</th>
                            <th>Student Name</th>
                            <th style={{ textAlign: 'center' }}>Present</th>
                            <th style={{ textAlign: 'center' }}>Absent</th>
                            <th>Remarks</th>
                          </tr>
                        </thead>
                        <tbody>
                          {students.map((s) => {
                            const cur = attEntries[s._id] || {
                              status: '',
                              remarks: '',
                              corrections: 0,
                              saved: false,
                            };
                            const isPresent = cur.status === 'PRESENT';
                            const isAbsent = cur.status === 'ABSENT';
                            const isOther = Boolean(cur.status && !isPresent && !isAbsent);
                            const rowClass = isPresent
                              ? 'tp-att-row-present'
                              : isAbsent
                              ? 'tp-att-row-absent'
                              : !cur.status
                              ? 'tp-att-row-unmarked'
                              : '';

                            return (
                              <tr key={s._id} className={rowClass}>
                                <td><strong>{s.rollNumber}</strong></td>
                                <td>
                                  <strong>{s.name}</strong>
                                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 2, fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                                    {cur.saved && (
                                      <span>
                                        Saved{cur.corrections > 0 ? ` • ${cur.corrections} edit(s)` : ''}
                                      </span>
                                    )}
                                    {!cur.status && (
                                      <span style={{ color: 'var(--color-warning)', fontWeight: 600 }}>
                                        Not marked yet
                                      </span>
                                    )}
                                    {isOther && (
                                      <span className={`tp-pill ${cur.status}`}>
                                        {cur.status.replace('_', ' ')}
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="tp-att-check-cell">
                                  <label className={`tp-att-checkbox present ${isPresent ? 'checked' : ''}`}>
                                    <input
                                      type="checkbox"
                                      checked={isPresent}
                                      onChange={() => toggleStudentCheck(s._id, 'PRESENT')}
                                      aria-label={`Mark ${s.name} Present`}
                                    />
                                    <span>Present</span>
                                  </label>
                                </td>
                                <td className="tp-att-check-cell">
                                  <label className={`tp-att-checkbox absent ${isAbsent ? 'checked' : ''}`}>
                                    <input
                                      type="checkbox"
                                      checked={isAbsent}
                                      onChange={() => toggleStudentCheck(s._id, 'ABSENT')}
                                      aria-label={`Mark ${s.name} Absent`}
                                    />
                                    <span>Absent</span>
                                  </label>
                                </td>
                                <td>
                                  <input
                                    className="tp-filter-input"
                                    value={cur.remarks}
                                    placeholder="Optional remark"
                                    onChange={(e) =>
                                      setAttEntries((p) => ({
                                        ...p,
                                        [s._id]: { ...cur, remarks: e.target.value },
                                      }))
                                    }
                                  />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    <div className="tp-att-footer">
                      <div className="tp-att-footer-stats">
                        <span>Total: <strong>{students.length}</strong></span>
                        <span>•</span>
                        <span style={{ color: '#16a34a' }}>Present: <strong>{presentCount}</strong></span>
                        <span>•</span>
                        <span style={{ color: '#dc2626' }}>Absent: <strong>{absentCount}</strong></span>
                        {unmarkedCount > 0 && (
                          <>
                            <span>•</span>
                            <span style={{ color: 'var(--color-warning)' }}>
                              Remaining: <strong>{unmarkedCount}</strong>
                            </span>
                          </>
                        )}
                      </div>
                      <button type="button" className="tp-btn-pri" disabled={busy} onClick={handleSubmitAttendance}>
                        {busy
                          ? 'Saving...'
                          : attExistingCount > 0
                          ? 'Update Attendance'
                          : 'Submit Attendance'}
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })()}

          {/* ATTENDANCE HISTORY & REPORTS */}
          {(section === 'attendance-history' || section === 'reports') && (
            <div className="tp-profile-stack">
              <div className="tp-card">
                <div className="tp-att-toolbar">
                  <div className="tp-status-row">
                    <button type="button" className="tp-st-btn" onClick={() => applyHistoryPreset('all')}>All Time</button>
                    <button type="button" className="tp-st-btn" onClick={() => applyHistoryPreset('daily')}>Daily</button>
                    <button type="button" className="tp-st-btn" onClick={() => applyHistoryPreset('weekly')}>Weekly</button>
                    <button type="button" className="tp-st-btn" onClick={() => applyHistoryPreset('monthly')}>Monthly</button>
                  </div>
                  {section === 'reports' && (
                    <div className="tp-status-row">
                      <button type="button" className={`tp-st-btn ${reportTab === 'attendance' ? 'active' : ''}`} onClick={() => setReportTab('attendance')}>Attendance Analytics</button>
                      <button type="button" className={`tp-st-btn ${reportTab === 'performance' ? 'active' : ''}`} onClick={() => setReportTab('performance')}>Performance Reports</button>
                    </div>
                  )}
                </div>

                {/* Quick Class Tabs so Teacher can jump straight into any assigned / homeroom class */}
                {classes.length > 0 && (
                  <div className="tp-class-pills" role="tablist" aria-label="Filter attendance history by class">
                    <button
                      type="button"
                      className={`tp-class-pill ${!histFilters.classId ? 'active' : ''}`}
                      onClick={() => {
                        setHistFilters((p) => ({ ...p, classId: '', studentId: '' }));
                        setStuPickerQuery('');
                      }}
                    >
                      <School size={13} /> All My Classes
                    </button>
                    {classes.map((c) => (
                      <button
                        key={c._id}
                        type="button"
                        className={`tp-class-pill ${histFilters.classId === c._id ? 'active' : ''}`}
                        onClick={() => {
                          setHistFilters((p) => ({ ...p, classId: c._id, studentId: '' }));
                          setStuPickerQuery('');
                        }}
                      >
                        {c.name}-{c.section}
                        {c.isClassTeacher && <span className="tp-ct-dot">Class Teacher</span>}
                      </button>
                    ))}
                  </div>
                )}

                {/* Search Student Bar with Search Icon & Quick Report / Download Actions */}
                {(() => {
                  const q = stuPickerQuery.trim().toLowerCase();
                  const matchedStudents = (
                    q
                      ? students.filter(
                          (st) =>
                            String(st.name || '').toLowerCase().includes(q) ||
                            String(st.rollNumber || '').toLowerCase().includes(q) ||
                            String(st.classId?.name || '').toLowerCase().includes(q)
                        )
                      : students
                  ).slice(0, 12);
                  const selectedStudentObj = histFilters.studentId
                    ? students.find((s) => s._id === histFilters.studentId)
                    : null;

                  return (
                    <div className="tp-stu-search-box" ref={stuPickerRef}>
                      <div className="tp-search-input-wrap">
                        <Search size={17} className="tp-search-icon" aria-hidden="true" />
                        <input
                          type="text"
                          className="tp-search-input"
                          value={stuPickerQuery}
                          onFocus={() => setStuPickerOpen(true)}
                          onChange={(e) => {
                            setStuPickerQuery(e.target.value);
                            setStuPickerOpen(true);
                            if (histFilters.studentId) {
                              setHistFilters((p) => ({ ...p, studentId: '' }));
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && matchedStudents.length > 0) {
                              e.preventDefault();
                              const pick = matchedStudents[0];
                              setHistFilters((p) => ({ ...p, studentId: pick._id }));
                              setStuPickerQuery(`${pick.name} (#${pick.rollNumber})`);
                              setStuPickerOpen(false);
                              openStudentReport(pick._id, histFilters.month);
                            } else if (e.key === 'Escape') {
                              setStuPickerOpen(false);
                            }
                          }}
                          placeholder="Search student by name or roll number to view & download report..."
                          aria-label="Search student for attendance report"
                        />
                        {(stuPickerQuery || histFilters.studentId) && (
                          <button
                            type="button"
                            className="tp-search-clear"
                            title="Clear selected student"
                            aria-label="Clear student search"
                            onClick={() => {
                              setStuPickerQuery('');
                              setHistFilters((p) => ({ ...p, studentId: '' }));
                              setStuPickerOpen(false);
                            }}
                          >
                            <X size={15} />
                          </button>
                        )}
                      </div>

                      {stuPickerOpen && (
                        <div className="tp-stu-dropdown" role="listbox" aria-label="Matching students">
                          {matchedStudents.length === 0 ? (
                            <div className="tp-stu-drop-empty">
                              No student found for "{stuPickerQuery}".
                            </div>
                          ) : (
                            matchedStudents.map((st) => {
                              const clsLabel = st.classId
                                ? `${st.classId.name}-${st.classId.section}`
                                : '';
                              return (
                                <div key={st._id} className="tp-stu-drop-item" role="option" aria-selected={histFilters.studentId === st._id}>
                                  <button
                                    type="button"
                                    className="tp-stu-drop-main"
                                    onClick={() => {
                                      setHistFilters((p) => ({ ...p, studentId: st._id }));
                                      setStuPickerQuery(`${st.name} (#${st.rollNumber})`);
                                      setStuPickerOpen(false);
                                      openStudentReport(st._id, histFilters.month);
                                    }}
                                  >
                                    <span className="tp-stu-drop-name">{st.name}</span>
                                    <span className="tp-stu-drop-meta">
                                      Roll #{st.rollNumber}
                                      {clsLabel ? ` • ${clsLabel}` : ''}
                                    </span>
                                  </button>
                                  <div className="tp-stu-drop-actions">
                                    <button
                                      type="button"
                                      className="tp-st-btn active"
                                      title="View Report Card"
                                      onClick={() => {
                                        setHistFilters((p) => ({ ...p, studentId: st._id }));
                                        setStuPickerQuery(`${st.name} (#${st.rollNumber})`);
                                        setStuPickerOpen(false);
                                        openStudentReport(st._id, histFilters.month);
                                      }}
                                    >
                                      <Eye size={12} /> Report
                                    </button>
                                    <button
                                      type="button"
                                      className="tp-st-btn"
                                      title="Download PDF"
                                      onClick={() =>
                                        handleExportReport('pdf', {
                                          studentId: st._id,
                                          month: histFilters.month,
                                          fileLabel: st.name,
                                        })
                                      }
                                    >
                                      <FileDown size={12} /> PDF
                                    </button>
                                    <button
                                      type="button"
                                      className="tp-st-btn"
                                      title="Download Excel"
                                      onClick={() =>
                                        handleExportReport('excel', {
                                          studentId: st._id,
                                          month: histFilters.month,
                                          fileLabel: st.name,
                                        })
                                      }
                                    >
                                      <FileSpreadsheet size={12} />
                                    </button>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      )}

                      {selectedStudentObj && !stuPickerOpen && (
                        <div className="tp-info-bar" style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                          <span>
                            Selected Student: <strong>{selectedStudentObj.name}</strong> (Roll #{selectedStudentObj.rollNumber})
                          </span>
                          <div className="tp-status-row">
                            <button
                              type="button"
                              className="tp-btn-pri"
                              style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                              onClick={() => openStudentReport(selectedStudentObj._id, histFilters.month)}
                            >
                              <Eye size={14} /> Open Report Card
                            </button>
                            <button
                              type="button"
                              className="tp-btn-sec"
                              onClick={() =>
                                handleExportReport('pdf', {
                                  studentId: selectedStudentObj._id,
                                  month: histFilters.month,
                                  fileLabel: selectedStudentObj.name,
                                })
                              }
                            >
                              <FileDown size={14} /> PDF
                            </button>
                            <button
                              type="button"
                              className="tp-btn-sec"
                              onClick={() =>
                                handleExportReport('excel', {
                                  studentId: selectedStudentObj._id,
                                  month: histFilters.month,
                                  fileLabel: selectedStudentObj.name,
                                })
                              }
                            >
                              <FileSpreadsheet size={14} /> Excel
                            </button>
                            <button
                              type="button"
                              className="tp-btn-sec"
                              onClick={() =>
                                handleExportReport('csv', {
                                  studentId: selectedStudentObj._id,
                                  month: histFilters.month,
                                  fileLabel: selectedStudentObj.name,
                                })
                              }
                            >
                              <FileDown size={14} /> CSV
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                <div className="tp-filter-row tp-hist-filters">
                  <select className="tp-filter-input" value={histFilters.classId} onChange={(e) => { setHistFilters((p) => ({ ...p, classId: e.target.value, studentId: '' })); setStuPickerQuery(''); }}>
                    <option value="">All Assigned Classes</option>
                    {classes.map((c) => <option key={c._id} value={c._id}>{c.name}-{c.section}{c.isClassTeacher ? ' [Class Teacher]' : ''}</option>)}
                  </select>
                  <input
                    type="month"
                    className="tp-filter-input"
                    value={histFilters.month}
                    onChange={(e) => setHistFilters((p) => ({ ...p, month: e.target.value, from: '', to: '' }))}
                    aria-label="Select Month"
                    title="Filter by Month"
                  />
                  <select className="tp-filter-input" value={histFilters.status} onChange={(e) => setHistFilters((p) => ({ ...p, status: e.target.value }))}>
                    <option value="">All Statuses</option>
                    {ATT_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                  </select>
                  <input
                    type="date"
                    className="tp-filter-input"
                    value={histFilters.from}
                    onChange={(e) => setHistFilters((p) => ({ ...p, from: e.target.value, month: '' }))}
                    aria-label="From date"
                  />
                  <input
                    type="date"
                    className="tp-filter-input"
                    value={histFilters.to}
                    onChange={(e) => setHistFilters((p) => ({ ...p, to: e.target.value, month: '' }))}
                    aria-label="To date"
                  />
                </div>

                {histSummary && (section === 'attendance-history' || reportTab === 'attendance') && (() => {
                  const presentTotal = (histSummary.present || 0) + (histSummary.halfDay || 0) + (histSummary.late || 0);
                  const presentPct = histSummary.presentPercent ?? histSummary.rate ?? 0;
                  const absentPct = histSummary.absentPercent ?? 0;
                  return (
                    <div className="tp-hist-kpis">
                      <div className="tp-hist-kpi">
                        <span>Students Tracked</span>
                        <strong>{histSummary.uniqueStudents ?? 0}</strong>
                        <small>{histSummary.uniqueDays ?? 0} day(s) recorded</small>
                      </div>
                      <div className="tp-hist-kpi present">
                        <span>Total Present</span>
                        <strong>{presentTotal}</strong>
                        <small>{presentPct}% Present</small>
                      </div>
                      <div className="tp-hist-kpi absent">
                        <span>Total Absent</span>
                        <strong>{histSummary.absent ?? 0}</strong>
                        <small>{absentPct}% Absent</small>
                      </div>
                      <div className="tp-hist-kpi rate">
                        <span>Attendance Accuracy</span>
                        <strong>{presentPct}%</strong>
                        <div className="tp-acc-bar">
                          <div className="tp-acc-fill" style={{ width: `${Math.min(100, Math.max(0, presentPct))}%` }} />
                        </div>
                      </div>
                      <div className="tp-hist-kpi">
                        <span>Total Entries</span>
                        <strong>{histSummary.total ?? 0}</strong>
                        <small>Leave: {histSummary.leave ?? 0}</small>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {section === 'reports' && reportTab === 'performance' && perfData ? (
                <div className="tp-card">
                  <h3 className="tp-card-title">Assignment Completion &amp; Exam Performance</h3>
                  <div className="tp-mini-kpis">
                    <div className="tp-mini-kpi"><span>Total Assignments</span><strong>{perfData.assignments.total}</strong></div>
                    <div className="tp-mini-kpi"><span>Completion Rate</span><strong>{perfData.assignments.completionRate}%</strong></div>
                    <div className="tp-mini-kpi"><span>Exam Avg Score</span><strong>{perfData.exams.averagePercent}%</strong></div>
                    <div className="tp-mini-kpi"><span>Exam Pass Rate</span><strong>{perfData.exams.passRate}%</strong></div>
                  </div>
                  {perfData.exams.subjectWise.length ? (
                    <div className="tp-table-wrap">
                      <table className="tp-table">
                        <thead><tr><th>Subject</th><th>Entries</th><th>Avg %</th><th>Highest %</th><th>Lowest %</th><th>Pass Rate</th></tr></thead>
                        <tbody>
                          {perfData.exams.subjectWise.map((row) => (
                            <tr key={row.subject}>
                              <td><strong>{row.subject}</strong></td>
                              <td>{row.count}</td>
                              <td>{row.avgPercent}%</td>
                              <td>{row.highest}%</td>
                              <td>{row.lowest}%</td>
                              <td><span className={`tp-pill ${row.passRate >= 60 ? 'PRESENT' : 'LATE'}`}>{row.passRate}%</span></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="tp-empty">Add exam marks in Marks &amp; Results to view subject-wise performance.</div>
                  )}
                </div>
              ) : (
                <>
                  {section === 'reports' && reportData && (
                    <div className="tp-grid">
                      <div className="tp-card">
                        <h3 className="tp-card-title">Class-wise Attendance</h3>
                        {reportData.classWise.length ? (
                          <div className="tp-table-wrap">
                            <table className="tp-table">
                              <thead><tr><th>Class</th><th>Present</th><th>Absent</th><th>Rate</th></tr></thead>
                              <tbody>
                                {reportData.classWise.map((c) => (
                                  <tr key={c.key}>
                                    <td><strong>{c.label}</strong></td>
                                    <td>{c.present + c.late}</td>
                                    <td>{c.absent}</td>
                                    <td><span className="tp-pill PRESENT">{c.rate}%</span></td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : <div className="tp-muted-text">No data yet.</div>}
                      </div>

                      <div className="tp-card">
                        <h3 className="tp-card-title">Subject-wise Attendance</h3>
                        {reportData.subjectWise.length ? (
                          <div className="tp-table-wrap">
                            <table className="tp-table">
                              <thead><tr><th>Subject</th><th>Present</th><th>Absent</th><th>Rate</th></tr></thead>
                              <tbody>
                                {reportData.subjectWise.map((s) => (
                                  <tr key={s.key}>
                                    <td><strong>{s.label}</strong></td>
                                    <td>{s.present + s.late}</td>
                                    <td>{s.absent}</td>
                                    <td><span className="tp-pill PRESENT">{s.rate}%</span></td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : <div className="tp-muted-text">No data yet.</div>}
                      </div>
                    </div>
                  )}

                  {/* MONTH-WISE SUMMARY (Shows which month had how many Present/Absent) */}
                  {reportData?.monthWise?.length > 0 && (
                    <div className="tp-card">
                      <div className="tp-att-toolbar">
                        <h3 className="tp-card-title">Month-wise Attendance Overview</h3>
                        {histFilters.month && (
                          <button
                            type="button"
                            className="tp-btn-sec"
                            onClick={() => setHistFilters((p) => ({ ...p, month: '' }))}
                          >
                            Show All Months
                          </button>
                        )}
                      </div>
                      <div className="tp-table-wrap">
                        <table className="tp-table">
                          <thead>
                            <tr>
                              <th>Month</th>
                              <th>Students</th>
                              <th>Days</th>
                              <th>Present</th>
                              <th>Absent</th>
                              <th>Present % (Accuracy)</th>
                              <th>Absent %</th>
                              <th>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {reportData.monthWise.map((m) => {
                              const presentTot = (m.present || 0) + (m.halfDay || 0) + (m.late || 0);
                              const isActiveMonth = histFilters.month === m.monthKey;
                              return (
                                <tr key={m.monthKey} className={isActiveMonth ? 'tp-att-row-present' : ''}>
                                  <td><strong>{m.label}</strong></td>
                                  <td>{m.uniqueStudents}</td>
                                  <td>{m.uniqueDays}</td>
                                  <td><span className="tp-pill PRESENT">{presentTot}</span></td>
                                  <td><span className="tp-pill ABSENT">{m.absent}</span></td>
                                  <td>
                                    <div className="tp-acc-inline">
                                      <div className="tp-acc-bar">
                                        <div
                                          className={`tp-acc-fill ${m.presentPercent >= 75 ? 'high' : m.presentPercent >= 50 ? 'mid' : 'low'}`}
                                          style={{ width: `${Math.min(100, Math.max(0, m.presentPercent))}%` }}
                                        />
                                      </div>
                                      <strong>{m.presentPercent}%</strong>
                                    </div>
                                  </td>
                                  <td><span className="tp-pct-bad">{m.absentPercent}%</span></td>
                                  <td>
                                    <button
                                      type="button"
                                      className={`tp-st-btn ${isActiveMonth ? 'active' : ''}`}
                                      onClick={() =>
                                        setHistFilters((p) => ({
                                          ...p,
                                          month: isActiveMonth ? '' : m.monthKey,
                                          from: '',
                                          to: '',
                                        }))
                                      }
                                    >
                                      {isActiveMonth ? 'Selected' : 'View Month'}
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* STUDENT-WISE MONTHLY BREAKDOWN & ACCURACY */}
                  {reportData?.studentWise?.length > 0 && (() => {
                    const q = histStudentSearch.trim().toLowerCase();
                    const filteredStudents = q
                      ? reportData.studentWise.filter(
                          (s) =>
                            String(s.studentName || s.label).toLowerCase().includes(q) ||
                            String(s.rollNumber || '').toLowerCase().includes(q) ||
                            String(s.className || '').toLowerCase().includes(q)
                        )
                      : reportData.studentWise;
                    const monthTitle = histFilters.month
                      ? new Date(`${histFilters.month}-01T00:00:00`).toLocaleDateString('en-US', {
                          month: 'long',
                          year: 'numeric',
                        })
                      : 'All Months';

                    return (
                      <div className="tp-card">
                        <div className="tp-att-toolbar">
                          <h3 className="tp-card-title">
                            Student-wise Attendance &amp; Accuracy ({monthTitle})
                          </h3>
                          <input
                            type="text"
                            className="tp-filter-input"
                            style={{ minWidth: 220 }}
                            placeholder="Search student name or roll..."
                            value={histStudentSearch}
                            onChange={(e) => setHistStudentSearch(e.target.value)}
                          />
                        </div>
                        {filteredStudents.length === 0 ? (
                          <div className="tp-empty">No student matches "{histStudentSearch}".</div>
                        ) : (
                          <div className="tp-table-wrap">
                            <table className="tp-table">
                              <thead>
                                <tr>
                                  <th>Roll</th>
                                  <th>Student Name</th>
                                  <th>Class</th>
                                  <th>Total Days</th>
                                  <th>Present Days</th>
                                  <th>Absent Days</th>
                                  <th>Present % (Accuracy)</th>
                                  <th>Absent %</th>
                                  <th>Report</th>
                                </tr>
                              </thead>
                              <tbody>
                                {filteredStudents.map((s) => {
                                  const pPct = s.presentPercent ?? s.rate ?? 0;
                                  const aPct = s.absentPercent ?? 0;
                                  const pctTone = pPct >= 75 ? 'high' : pPct >= 50 ? 'mid' : 'low';
                                  return (
                                    <tr key={s.key}>
                                      <td><strong>{s.rollNumber || '—'}</strong></td>
                                      <td>
                                        <button
                                          type="button"
                                          className="tp-link-btn"
                                          onClick={() => openStudentReport(s.key, histFilters.month)}
                                        >
                                          {s.studentName || s.label}
                                        </button>
                                      </td>
                                      <td>{s.className || '—'}</td>
                                      <td>{s.totalDays ?? s.total}</td>
                                      <td>
                                        <span className="tp-pill PRESENT">
                                          {s.presentDays ?? s.present} day(s)
                                        </span>
                                      </td>
                                      <td>
                                        <span className="tp-pill ABSENT">
                                          {s.absentDays ?? s.absent} day(s)
                                        </span>
                                      </td>
                                      <td>
                                        <div className="tp-acc-inline">
                                          <div className="tp-acc-bar">
                                            <div
                                              className={`tp-acc-fill ${pctTone}`}
                                              style={{ width: `${Math.min(100, Math.max(0, pPct))}%` }}
                                            />
                                          </div>
                                          <strong className={`tp-pct-${pctTone}`}>{pPct}%</strong>
                                        </div>
                                      </td>
                                      <td>
                                        <span className="tp-pct-bad">{aPct}%</span>
                                      </td>
                                      <td>
                                        <div className="tp-status-row">
                                          <button
                                            type="button"
                                            className="tp-btn-sec"
                                            style={{ padding: '5px 9px', fontSize: '0.75rem' }}
                                            onClick={() => openStudentReport(s.key, histFilters.month)}
                                          >
                                            <Eye size={13} /> View
                                          </button>
                                          <button
                                            type="button"
                                            className="tp-btn-sec"
                                            style={{ padding: '5px 8px', fontSize: '0.75rem' }}
                                            title="Download Student PDF"
                                            onClick={() =>
                                              handleExportReport('pdf', {
                                                studentId: s.key,
                                                month: histFilters.month,
                                                fileLabel: s.studentName || s.label,
                                              })
                                            }
                                          >
                                            <FileDown size={13} />
                                          </button>
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  <div className="tp-card">
                    <h3 className="tp-card-title">Attendance Records</h3>
                    {history.length === 0 ? (
                      <div className="tp-empty">No attendance records match the selected filters.</div>
                    ) : (
                      <div className="tp-table-wrap">
                        <table className="tp-table">
                          <thead><tr><th>Date</th><th>Class</th><th>Student</th><th>Period</th><th>Status</th><th>Corrections</th><th>Action</th></tr></thead>
                          <tbody>
                            {history.map((r) => (
                              <tr key={r._id}>
                                <td>{new Date(r.date).toLocaleDateString('en-IN')}</td>
                                <td>{r.classId?.name}-{r.classId?.section}</td>
                                <td>{r.studentId?.name} ({r.studentId?.rollNumber})</td>
                                <td>{r.period}</td>
                                <td><span className={`tp-pill ${r.status}`}>{r.status}</span></td>
                                <td>{r.correctionHistory?.length || 0}</td>
                                <td>
                                  <div className="tp-status-row">
                                    <button type="button" className="tp-btn-sec" onClick={() => setEditAtt({ _id: r._id, studentName: r.studentId?.name, date: r.date, period: r.period, status: r.status, remarks: r.remarks || '' })}>
                                      <Pencil size={13} /> Edit
                                    </button>
                                    <button
                                      type="button"
                                      className="tp-btn-sec tp-btn-danger"
                                      title="Delete attendance record"
                                      onClick={async () => {
                                        if (!window.confirm('Delete this attendance record?')) return;
                                        try {
                                          await api.delete(`/teacher/attendance/${r._id}`);
                                          showToast('Attendance record deleted.');
                                          loadData();
                                        } catch (err) {
                                          showToast(err.response?.data?.message || 'Delete failed.', 'error');
                                        }
                                      }}
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </>
              )}

              {editAtt && (
                <div className="tp-modal-backdrop" onClick={() => setEditAtt(null)}>
                  <form className="tp-modal" style={{ width: 'min(480px, 100%)' }} onClick={(e) => e.stopPropagation()} onSubmit={handleSaveAttendanceCorrection}>
                    <div className="tp-modal-head">
                      <div>
                        <h2>Correct Attendance</h2>
                        <p className="tp-muted-text">{editAtt.studentName} • {new Date(editAtt.date).toLocaleDateString('en-IN')} • {editAtt.period}</p>
                      </div>
                      <button type="button" className="tp-icon-close" onClick={() => setEditAtt(null)}><X size={18} /></button>
                    </div>
                    <div className="tp-field">
                      <label>Status</label>
                      <select value={editAtt.status} onChange={(e) => setEditAtt((p) => ({ ...p, status: e.target.value }))}>
                        {ATT_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                      </select>
                    </div>
                    <div className="tp-field">
                      <label>Remarks (Audit note)</label>
                      <textarea rows={2} value={editAtt.remarks} onChange={(e) => setEditAtt((p) => ({ ...p, remarks: e.target.value }))} placeholder="Reason for correction..." />
                    </div>
                    <button type="submit" className="tp-btn-pri" disabled={busy}><Save size={15} /> Save Correction</button>
                  </form>
                </div>
              )}

              {/* SPECIFIC STUDENT ATTENDANCE REPORT & DOWNLOAD MODAL */}
              {(stuReportModal || stuReportLoading) && (
                <div className="tp-modal-backdrop" onClick={() => setStuReportModal(null)}>
                  <div className="tp-modal" onClick={(e) => e.stopPropagation()}>
                    <div className="tp-modal-head">
                      <div>
                        <h2>{stuReportModal?.data?.studentInfo?.name || 'Student Attendance Report'}</h2>
                        <p className="tp-muted-text">
                          Roll #{stuReportModal?.data?.studentInfo?.rollNumber || '—'} •{' '}
                          {stuReportModal?.data?.studentInfo?.className || 'Class'} •{' '}
                          {stuReportMonth
                            ? new Date(`${stuReportMonth}-01T00:00:00`).toLocaleDateString('en-US', {
                                month: 'long',
                                year: 'numeric',
                              })
                            : 'All Months'}
                        </p>
                      </div>
                      <button type="button" className="tp-icon-close" onClick={() => setStuReportModal(null)}>
                        <X size={18} />
                      </button>
                    </div>

                    {stuReportLoading ? (
                      <div className="tp-empty">Loading student attendance report...</div>
                    ) : (() => {
                      const d = stuReportModal?.data;
                      const info = d?.studentInfo;
                      const stuRow = d?.studentWise?.[0];
                      const sum = d?.summary || {};
                      const totalDays = stuRow?.totalDays ?? sum.uniqueDays ?? 0;
                      const presentDays = stuRow?.presentDays ?? 0;
                      const absentDays = stuRow?.absentDays ?? 0;
                      const pPct = sum.presentPercent ?? sum.rate ?? 0;
                      const aPct = sum.absentPercent ?? 0;
                      const fileLabel = info?.name || 'student';

                      return (
                        <>
                          <div className="tp-att-toolbar">
                            <div className="tp-status-row" style={{ alignItems: 'center' }}>
                              <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Month:</label>
                              <input
                                type="month"
                                className="tp-filter-input"
                                value={stuReportMonth}
                                onChange={(e) => openStudentReport(stuReportModal.studentId, e.target.value)}
                              />
                              {stuReportMonth && (
                                <button
                                  type="button"
                                  className="tp-st-btn"
                                  onClick={() => openStudentReport(stuReportModal.studentId, '')}
                                >
                                  All Months
                                </button>
                              )}
                            </div>
                            <div className="tp-status-row">
                              <button
                                type="button"
                                className="tp-btn-pri"
                                style={{ padding: '7px 12px', fontSize: '0.8rem' }}
                                onClick={() =>
                                  handleExportReport('pdf', {
                                    studentId: stuReportModal.studentId,
                                    month: stuReportMonth,
                                    fileLabel,
                                  })
                                }
                              >
                                <FileDown size={14} /> PDF
                              </button>
                              <button
                                type="button"
                                className="tp-btn-sec"
                                onClick={() =>
                                  handleExportReport('excel', {
                                    studentId: stuReportModal.studentId,
                                    month: stuReportMonth,
                                    fileLabel,
                                  })
                                }
                              >
                                <FileSpreadsheet size={14} /> Excel
                              </button>
                              <button
                                type="button"
                                className="tp-btn-sec"
                                onClick={() =>
                                  handleExportReport('csv', {
                                    studentId: stuReportModal.studentId,
                                    month: stuReportMonth,
                                    fileLabel,
                                  })
                                }
                              >
                                <FileDown size={14} /> CSV
                              </button>
                            </div>
                          </div>

                          <div className="tp-hist-kpis">
                            <div className="tp-hist-kpi">
                              <span>Total Days</span>
                              <strong>{totalDays}</strong>
                              <small>{sum.total ?? 0} entries</small>
                            </div>
                            <div className="tp-hist-kpi present">
                              <span>Present Days</span>
                              <strong>{presentDays}</strong>
                              <small>Attended days</small>
                            </div>
                            <div className="tp-hist-kpi absent">
                              <span>Absent Days</span>
                              <strong>{absentDays}</strong>
                              <small>Missed days</small>
                            </div>
                            <div className="tp-hist-kpi rate">
                              <span>Present %</span>
                              <strong>{pPct}%</strong>
                              <div className="tp-acc-bar">
                                <div
                                  className={`tp-acc-fill ${pPct >= 75 ? 'high' : pPct >= 50 ? 'mid' : 'low'}`}
                                  style={{ width: `${Math.min(100, Math.max(0, pPct))}%` }}
                                />
                              </div>
                            </div>
                            <div className="tp-hist-kpi absent">
                              <span>Absent %</span>
                              <strong>{aPct}%</strong>
                              <small>Out of total</small>
                            </div>
                          </div>

                          {d?.monthWise?.length > 0 && (
                            <div className="tp-modal-section">
                              <h4>Month-wise Breakdown</h4>
                              <div className="tp-table-wrap">
                                <table className="tp-table">
                                  <thead>
                                    <tr>
                                      <th>Month</th>
                                      <th>Days</th>
                                      <th>Present</th>
                                      <th>Absent</th>
                                      <th>Present %</th>
                                      <th>Absent %</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {d.monthWise.map((m) => (
                                      <tr key={m.monthKey}>
                                        <td><strong>{m.label}</strong></td>
                                        <td>{m.uniqueDays}</td>
                                        <td><span className="tp-pill PRESENT">{(m.present || 0) + (m.halfDay || 0) + (m.late || 0)}</span></td>
                                        <td><span className="tp-pill ABSENT">{m.absent}</span></td>
                                        <td><strong className={m.presentPercent >= 75 ? 'tp-pct-high' : m.presentPercent >= 50 ? 'tp-pct-mid' : 'tp-pct-low'}>{m.presentPercent}%</strong></td>
                                        <td><span className="tp-pct-bad">{m.absentPercent}%</span></td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )}

                          <div className="tp-modal-section">
                            <h4>Day-by-Day Attendance History ({d?.records?.length || 0})</h4>
                            {!d?.records?.length ? (
                              <div className="tp-empty">No attendance records found for this student in the selected period.</div>
                            ) : (
                              <div className="tp-table-wrap">
                                <table className="tp-table">
                                  <thead>
                                    <tr>
                                      <th>Date</th>
                                      <th>Period</th>
                                      <th>Subject</th>
                                      <th>Status</th>
                                      <th>Remarks</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {d.records.map((rec) => (
                                      <tr key={rec._id}>
                                        <td>{new Date(rec.date).toLocaleDateString('en-IN')}</td>
                                        <td>{rec.period}</td>
                                        <td>{rec.subject}</td>
                                        <td><span className={`tp-pill ${rec.status}`}>{rec.status}</span></td>
                                        <td>{rec.remarks || '—'}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TIMETABLE (Read-only Official Schedule Created by School Admin) */}
          {section === 'timetable' && (() => {
            const periodsList = ttMeta.periods?.length ? ttMeta.periods : PERIOD_OPTIONS.slice(0, 8);
            const daysList = ttMeta.days?.length ? ttMeta.days : WEEKDAYS;
            const dailySlots = timetable.filter((t) => t.dayOfWeek === ttDay);
            const freeToday = ttMeta.freePeriods?.[ttDay] || periodsList.filter((p) => !dailySlots.some((s) => s.period === p && s.isMine));
            const uniqueTeachers = [...new Set(timetable.map((t) => t.teacherName).filter(Boolean))];
            const assignedLoad = ttMeta.assignedLoad || [];

            // Group slots by day+period as arrays so multiple classes never overwrite each other
            const slotLookup = new Map();
            timetable.forEach((t) => {
              const k = `${t.dayOfWeek}__${t.period}`;
              if (!slotLookup.has(k)) slotLookup.set(k, []);
              slotLookup.get(k).push(t);
            });

            return (
              <div className="tp-profile-stack">
                <div className="tp-info-bar">
                  <strong>Class Timetable (Read-Only):</strong> See which <strong>Teacher</strong> teaches which <strong>Subject</strong> and at what <strong>Time</strong> in your assigned class(es). Your own periods are highlighted with a <strong>&ldquo;YOU&rdquo;</strong> badge.
                </div>

                {assignedLoad.length > 0 && (
                  <div className="tp-card">
                    <h3 className="tp-card-title"><BookOpen size={16} /> My Assigned Classes &amp; Subjects in Timetable</h3>
                    <div className="tp-status-row">
                      {assignedLoad.map((item) => (
                        <span key={`${item.classLabel}-${item.subject}`} className="tp-pill active">
                          {item.classLabel} &bull; {item.subject} ({item.periodsPerWeek}/wk)
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="tp-card">
                  <div className="tp-mini-kpis">
                    <div className="tp-mini-kpi"><span>Total Slots Shown</span><strong>{timetable.length}</strong></div>
                    <div className="tp-mini-kpi"><span>My Periods / Week</span><strong>{ttMeta.myPeriodsCount ?? timetable.filter((t) => t.isMine).length}</strong></div>
                    <div className="tp-mini-kpi"><span>Teachers in Schedule</span><strong>{uniqueTeachers.length}</strong></div>
                    <div className="tp-mini-kpi"><span>Free ({ttDay.slice(0, 3)})</span><strong>{freeToday.length}</strong></div>
                  </div>

                  <div className="tp-att-toolbar">
                    <div className="tp-status-row">
                      <button type="button" className={`tp-st-btn ${ttScope === 'class' ? 'active' : ''}`} onClick={() => setTtScope('class')}>
                        Full Class Timetable
                      </button>
                      <button type="button" className={`tp-st-btn ${ttScope === 'mine' ? 'active' : ''}`} onClick={() => setTtScope('mine')}>
                        My Periods Only
                      </button>
                      <button type="button" className={`tp-st-btn ${ttView === 'weekly' ? 'active' : ''}`} onClick={() => setTtView('weekly')}>Weekly Matrix</button>
                      <button type="button" className={`tp-st-btn ${ttView === 'daily' ? 'active' : ''}`} onClick={() => setTtView('daily')}>Daily View</button>
                    </div>
                    <div className="tp-status-row">
                      <select className="tp-filter-input" value={ttClassFilter} onChange={(e) => setTtClassFilter(e.target.value)}>
                        <option value="">All My Assigned Classes</option>
                        {classes.map((c) => (
                          <option key={c._id} value={c._id}>
                            {c.name}-{c.section}{c.isClassTeacher ? ' [Class Teacher]' : ''}
                          </option>
                        ))}
                      </select>
                      <input
                        className="tp-filter-input"
                        placeholder="Filter by subject..."
                        value={ttSubjectFilter}
                        onChange={(e) => setTtSubjectFilter(e.target.value)}
                      />
                    </div>
                  </div>

                  {ttView === 'daily' && (
                    <div className="tp-status-row">
                      {daysList.map((d) => (
                        <button key={d} type="button" className={`tp-st-btn ${ttDay === d ? 'active' : ''}`} onClick={() => setTtDay(d)}>
                          {d.slice(0, 3)}
                        </button>
                      ))}
                    </div>
                  )}

                  {timetable.length === 0 ? (
                    <div className="tp-empty">
                      No timetable periods assigned yet. Once your School Admin creates the class timetable and assigns teachers &amp; subjects, the full schedule with timings will appear here automatically.
                    </div>
                  ) : ttView === 'weekly' ? (
                    <div className="tp-table-wrap">
                      <table className="tp-table tp-tt-matrix">
                        <thead>
                          <tr>
                            <th>Period</th>
                            {daysList.map((d) => (
                              <th key={d}>{d.slice(0, 3)}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {periodsList.map((period) => (
                            <tr key={period}>
                              <td><strong>{period}</strong></td>
                              {daysList.map((d) => {
                                const cellSlots = slotLookup.get(`${d}__${period}`) || [];
                                return (
                                  <td key={d}>
                                    {cellSlots.length > 0 ? (
                                      <div className="tp-tt-stack">
                                        {cellSlots.map((slot) => (
                                          <div
                                            key={slot._id}
                                            className={`tp-tt-cell ${slot.isMine ? 'mine' : ''}`}
                                          >
                                            <div className="tp-tt-top">
                                              <strong>{slot.subject}</strong>
                                              {slot.isMine && <span className="tp-tt-you">YOU</span>}
                                            </div>
                                            <span className="tp-tt-teacher">
                                              Teacher: <b>{slot.teacherName || '—'}</b>
                                            </span>
                                            <span>{slot.classId?.name}-{slot.classId?.section} • Rm {slot.room || '—'}</span>
                                            <span className="tp-tt-time">{slot.startTime} – {slot.endTime}</span>
                                          </div>
                                        ))}
                                      </div>
                                    ) : (
                                      <div className="tp-tt-free">Free</div>
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="tp-table-wrap">
                      <table className="tp-table">
                        <thead>
                          <tr>
                            <th>Period</th>
                            <th>Time</th>
                            <th>Subject</th>
                            <th>Teacher</th>
                            <th>Class</th>
                            <th>Room</th>
                          </tr>
                        </thead>
                        <tbody>
                          {periodsList.flatMap((period) => {
                            const cellSlots = slotLookup.get(`${ttDay}__${period}`) || [];
                            if (!cellSlots.length) {
                              return [
                                <tr key={`${period}-free`}>
                                  <td><strong>{period}</strong></td>
                                  <td>—</td>
                                  <td><span className="tp-pill">Free Period</span></td>
                                  <td>—</td>
                                  <td>—</td>
                                  <td>—</td>
                                </tr>,
                              ];
                            }
                            return cellSlots.map((slot) => (
                              <tr key={slot._id} className={slot.isMine ? 'tp-att-row-present' : ''}>
                                <td><strong>{period}</strong></td>
                                <td style={{ whiteSpace: 'nowrap' }}><strong>{slot.startTime} – {slot.endTime}</strong></td>
                                <td><strong>{slot.subject}</strong></td>
                                <td>
                                  <strong>{slot.teacherName || '—'}</strong>{' '}
                                  {slot.isMine && <span className="tp-tt-you">YOU</span>}
                                </td>
                                <td>{slot.classId?.name}-{slot.classId?.section}</td>
                                <td>{slot.room || '—'}</td>
                              </tr>
                            ));
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* ASSIGNMENTS & HOMEWORK */}
          {(section === 'assignments' || section === 'homework') && (() => {
            const label = section === 'homework' ? 'Homework' : 'Assignment';
            const openCnt = assignments.filter((a) => a.status === 'open').length;
            const closedCnt = assignments.filter((a) => a.status === 'closed').length;
            const reviewedCnt = assignments.reduce(
              (sum, a) => sum + (a.submissions || []).filter((s) => s.status === 'reviewed').length,
              0
            );
            return (
              <div className="tp-profile-stack">
                <form className="tp-card" onSubmit={handleSaveAssignment}>
                  <div className="tp-class-head">
                    <h3 className="tp-card-title">{asgEditId ? `Edit ${label}` : `Create ${label}`}</h3>
                    {asgEditId && (
                      <button
                        type="button"
                        className="tp-btn-sec"
                        onClick={() => {
                          setAsgEditId('');
                          setAsgFile(null);
                          setAsgForm({ classId: '', title: '', subject: '', dueDate: new Date().toISOString().slice(0, 10), maxMarks: 20, description: '' });
                        }}
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>
                  <div className="tp-grid">
                    <div className="tp-field"><label>Class *</label><select value={asgForm.classId} onChange={(e) => setAsgForm((p) => ({ ...p, classId: e.target.value }))} required><option value="">Select class</option>{classes.map((c) => <option key={c._id} value={c._id}>{c.name}-{c.section}</option>)}</select></div>
                    <div className="tp-field"><label>Title *</label><input value={asgForm.title} onChange={(e) => setAsgForm((p) => ({ ...p, title: e.target.value }))} required /></div>
                    <div className="tp-field"><label>Subject</label><input value={asgForm.subject} onChange={(e) => setAsgForm((p) => ({ ...p, subject: e.target.value }))} placeholder="Mathematics" /></div>
                    <div className="tp-field"><label>Due Date *</label><input type="date" value={asgForm.dueDate} onChange={(e) => setAsgForm((p) => ({ ...p, dueDate: e.target.value }))} required /></div>
                    <div className="tp-field"><label>Max Marks</label><input type="number" min={0} value={asgForm.maxMarks} onChange={(e) => setAsgForm((p) => ({ ...p, maxMarks: e.target.value }))} /></div>
                    <div className="tp-field">
                      <label>Attachment (PDF, DOC, Image — optional)</label>
                      <input type="file" accept=".pdf,.doc,.docx,.txt,image/png,image/jpeg,image/webp" onChange={(e) => setAsgFile(e.target.files?.[0] || null)} />
                    </div>
                    <div className="tp-field span-2"><label>Description / Instructions</label><textarea rows={2} value={asgForm.description} onChange={(e) => setAsgForm((p) => ({ ...p, description: e.target.value }))} /></div>
                  </div>
                  <button type="submit" className="tp-btn-pri" disabled={busy}>
                    {asgEditId ? <><Save size={15} /> Update {label}</> : <><Plus size={15} /> Create {label}</>}
                  </button>
                </form>

                <div className="tp-card">
                  <div className="tp-mini-kpis">
                    <div className="tp-mini-kpi"><span>Total {label}s</span><strong>{assignments.length}</strong></div>
                    <div className="tp-mini-kpi"><span>Open / Pending</span><strong>{openCnt}</strong></div>
                    <div className="tp-mini-kpi"><span>Completed / Closed</span><strong>{closedCnt}</strong></div>
                    <div className="tp-mini-kpi"><span>Reviewed Submissions</span><strong>{reviewedCnt}</strong></div>
                  </div>

                  <div className="tp-grid">
                    <select className="tp-filter-input" value={asgFilter.classId} onChange={(e) => setAsgFilter((p) => ({ ...p, classId: e.target.value }))}>
                      <option value="">All Classes</option>
                      {classes.map((c) => <option key={c._id} value={c._id}>{c.name}-{c.section}</option>)}
                    </select>
                    <select className="tp-filter-input" value={asgFilter.status} onChange={(e) => setAsgFilter((p) => ({ ...p, status: e.target.value }))}>
                      <option value="">All Status</option>
                      <option value="open">Open / Pending</option>
                      <option value="closed">Closed / Completed</option>
                    </select>
                  </div>

                  {assignments.length === 0 ? <div className="tp-empty">Nothing posted yet.</div> : (
                    <div className="tp-table-wrap">
                      <table className="tp-table">
                        <thead><tr><th>Title</th><th>Class</th><th>Subject</th><th>Due Date</th><th>Status</th><th>Submissions</th><th>Actions</th></tr></thead>
                        <tbody>
                          {assignments.map((a) => (
                            <tr key={a._id}>
                              <td>
                                <strong>{a.title}</strong>
                                {a.attachmentUrl && (
                                  <div>
                                    <a href={a.attachmentUrl} target="_blank" rel="noreferrer" style={{ fontSize: '0.73rem', color: 'var(--color-primary)' }}>
                                      Download: {a.attachmentName || 'Attachment'}
                                    </a>
                                  </div>
                                )}
                              </td>
                              <td>{a.classId?.name}-{a.classId?.section}</td>
                              <td>{a.subject}</td>
                              <td>{new Date(a.dueDate).toLocaleDateString('en-IN')}</td>
                              <td>
                                <button
                                  type="button"
                                  className={`tp-pill ${a.status === 'closed' ? 'PRESENT' : 'pending'}`}
                                  style={{ border: 'none', cursor: 'pointer' }}
                                  onClick={async () => {
                                    await api.put(`/teacher/assignments/${a._id}`, {
                                      status: a.status === 'open' ? 'closed' : 'open',
                                    });
                                    showToast('Status updated.');
                                    loadData();
                                  }}
                                >
                                  {a.status}
                                </button>
                              </td>
                              <td>{(a.submissions || []).length}</td>
                              <td>
                                <div className="tp-status-row">
                                  <button
                                    type="button"
                                    className="tp-btn-sec"
                                    onClick={() => openReviewModal(a)}
                                  >
                                    Review
                                  </button>
                                  <button
                                    type="button"
                                    className="tp-btn-sec"
                                    onClick={() => {
                                      setAsgEditId(a._id);
                                      setAsgForm({
                                        classId: a.classId?._id || a.classId || '',
                                        title: a.title || '',
                                        subject: a.subject || '',
                                        dueDate: a.dueDate ? new Date(a.dueDate).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
                                        maxMarks: a.maxMarks ?? 20,
                                        description: a.description || '',
                                      });
                                      window.scrollTo({ top: 0, behavior: 'smooth' });
                                    }}
                                  >
                                    <Pencil size={13} />
                                  </button>
                                  <button type="button" className="tp-btn-sec tp-btn-danger" onClick={async () => { await api.delete(`/teacher/assignments/${a._id}`); showToast('Deleted.'); loadData(); }}>
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {reviewModal && (
                  <div className="tp-modal-backdrop" onClick={() => setReviewModal(null)}>
                    <div className="tp-modal" onClick={(e) => e.stopPropagation()}>
                      <div className="tp-modal-head">
                        <div>
                          <h2>Submissions &amp; Feedback: {reviewModal.title}</h2>
                          <p className="tp-muted-text">Max Marks: {reviewModal.maxMarks} • {reviewModal.classId?.name}-{reviewModal.classId?.section}</p>
                        </div>
                        <button type="button" className="tp-icon-close" onClick={() => setReviewModal(null)}><X size={18} /></button>
                      </div>

                      <form
                        className="tp-subform"
                        onSubmit={async (e) => {
                          e.preventDefault();
                          try {
                            const { data } = await api.post(`/teacher/assignments/${reviewModal._id}/submissions`, reviewForm);
                            setReviewModal(data.data);
                            setReviewForm({ studentId: '', status: 'reviewed', marks: '', feedback: '' });
                            showToast('Submission feedback saved.');
                            loadData();
                          } catch (err) {
                            showToast(err.response?.data?.message || 'Failed to save feedback.', 'error');
                          }
                        }}
                      >
                        <div className="tp-grid">
                          <div className="tp-field">
                            <label>Student *</label>
                            <select value={reviewForm.studentId} onChange={(e) => setReviewForm((p) => ({ ...p, studentId: e.target.value }))} required>
                              <option value="">Select student</option>
                              {reviewStudents.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.rollNumber})</option>)}
                            </select>
                          </div>
                          <div className="tp-field">
                            <label>Status</label>
                            <select value={reviewForm.status} onChange={(e) => setReviewForm((p) => ({ ...p, status: e.target.value }))}>
                              <option value="reviewed">Reviewed</option>
                              <option value="submitted">Submitted</option>
                            </select>
                          </div>
                          <div className="tp-field">
                            <label>Marks (out of {reviewModal.maxMarks})</label>
                            <input type="number" min={0} max={reviewModal.maxMarks} value={reviewForm.marks} onChange={(e) => setReviewForm((p) => ({ ...p, marks: e.target.value }))} />
                          </div>
                          <div className="tp-field">
                            <label>Feedback</label>
                            <input value={reviewForm.feedback} onChange={(e) => setReviewForm((p) => ({ ...p, feedback: e.target.value }))} placeholder="Well done / needs revision..." />
                          </div>
                        </div>
                        <button type="submit" className="tp-btn-pri"><Save size={14} /> Save Review</button>
                      </form>

                      <div className="tp-modal-section">
                        <h4>Recorded Submissions ({reviewModal.submissions?.length || 0})</h4>
                        {(reviewModal.submissions || []).length ? (
                          <div className="tp-table-wrap">
                            <table className="tp-table">
                              <thead><tr><th>Student</th><th>Status</th><th>Marks</th><th>Feedback</th></tr></thead>
                              <tbody>
                                {reviewModal.submissions.map((sub, i) => (
                                  <tr key={sub.studentId?._id || i}>
                                    <td><strong>{sub.studentId?.name || 'Student'}</strong> ({sub.studentId?.rollNumber || '—'})</td>
                                    <td><span className={`tp-pill ${sub.status === 'reviewed' ? 'PRESENT' : 'pending'}`}>{sub.status}</span></td>
                                    <td>{sub.marks !== null && sub.marks !== undefined ? `${sub.marks} / ${reviewModal.maxMarks}` : '—'}</td>
                                    <td>{sub.feedback || '—'}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <div className="tp-muted-text">No submissions reviewed yet.</div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* EXAMS & MARKS */}
          {(section === 'exams' || section === 'marks') && (() => {
            const isMarks = section === 'marks';
            const classStudents = examForm.classId
              ? students.filter((s) => (s.classId?._id || s.classId) === examForm.classId)
              : students;
            const draftCnt = exams.filter((e) => (e.approvalStatus || 'draft') === 'draft').length;
            const submittedCnt = exams.filter((e) => e.approvalStatus === 'submitted').length;
            const approvedCnt = exams.filter((e) => e.approvalStatus === 'approved').length;

            return (
              <div className="tp-profile-stack">
                <form
                  className="tp-card"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      if (isMarks) {
                        await api.post('/teacher/marks', { ...examForm, recordType: 'result' });
                        showToast('Student marks saved as draft.');
                      } else {
                        await api.post('/teacher/exams', { ...examForm, recordType: 'exam' });
                        showToast('Examination scheduled & notification sent.');
                      }
                      setExamForm((p) => ({ ...p, studentId: '', obtainedMarks: '', remarks: '', instructions: '' }));
                      loadData();
                    } catch (err) {
                      showToast(err.response?.data?.message || 'Save failed.', 'error');
                    }
                  }}
                >
                  <h3 className="tp-card-title">{isMarks ? 'Enter Student Marks' : 'Schedule Examination'}</h3>
                  <div className="tp-grid">
                    <div className="tp-field">
                      <label>Class *</label>
                      <select value={examForm.classId} onChange={(e) => setExamForm((p) => ({ ...p, classId: e.target.value, studentId: '' }))} required>
                        <option value="">Select class</option>
                        {classes.map((c) => <option key={c._id} value={c._id}>{c.name}-{c.section}</option>)}
                      </select>
                    </div>
                    {isMarks && (
                      <div className="tp-field">
                        <label>Student *</label>
                        <select value={examForm.studentId} onChange={(e) => setExamForm((p) => ({ ...p, studentId: e.target.value }))} required>
                          <option value="">Select student</option>
                          {classStudents.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.rollNumber})</option>)}
                        </select>
                      </div>
                    )}
                    <div className="tp-field"><label>Exam Name *</label><input value={examForm.examName} onChange={(e) => setExamForm((p) => ({ ...p, examName: e.target.value }))} placeholder="Mid-Term" required /></div>
                    <div className="tp-field"><label>Subject *</label><input value={examForm.subject} onChange={(e) => setExamForm((p) => ({ ...p, subject: e.target.value }))} placeholder="Mathematics" required /></div>
                    <div className="tp-field"><label>Exam Date</label><input type="date" value={examForm.examDate} onChange={(e) => setExamForm((p) => ({ ...p, examDate: e.target.value }))} /></div>
                    <div className="tp-field"><label>Max Marks</label><input type="number" min={1} value={examForm.maxMarks} onChange={(e) => setExamForm((p) => ({ ...p, maxMarks: e.target.value }))} /></div>
                    {isMarks ? (
                      <>
                        <div className="tp-field"><label>Obtained Marks *</label><input type="number" min={0} max={examForm.maxMarks} value={examForm.obtainedMarks} onChange={(e) => setExamForm((p) => ({ ...p, obtainedMarks: e.target.value }))} required /></div>
                        <div className="tp-field"><label>Remarks</label><input value={examForm.remarks} onChange={(e) => setExamForm((p) => ({ ...p, remarks: e.target.value }))} placeholder="Optional note" /></div>
                      </>
                    ) : (
                      <div className="tp-field span-2"><label>Exam Instructions</label><textarea rows={2} value={examForm.instructions} onChange={(e) => setExamForm((p) => ({ ...p, instructions: e.target.value }))} placeholder="Reporting time, allowed materials, syllabus notes..." /></div>
                    )}
                  </div>
                  <button type="submit" className="tp-btn-pri"><Save size={15} /> {isMarks ? 'Save Marks' : 'Schedule Exam'}</button>
                </form>

                <div className="tp-card">
                  {isMarks && (
                    <div className="tp-mini-kpis">
                      <div className="tp-mini-kpi"><span>Total Entries</span><strong>{exams.length}</strong></div>
                      <div className="tp-mini-kpi"><span>Draft</span><strong>{draftCnt}</strong></div>
                      <div className="tp-mini-kpi"><span>Submitted</span><strong>{submittedCnt}</strong></div>
                      <div className="tp-mini-kpi"><span>Approved</span><strong>{approvedCnt}</strong></div>
                    </div>
                  )}

                  {exams.length === 0 ? (
                    <div className="tp-empty">{isMarks ? 'No student marks entered yet.' : 'No examinations scheduled yet.'}</div>
                  ) : (
                    <div className="tp-table-wrap">
                      <table className="tp-table">
                        <thead>
                          <tr>
                            <th>Exam</th>
                            <th>Date</th>
                            <th>Class</th>
                            {isMarks && <th>Student</th>}
                            <th>Subject</th>
                            <th>Marks</th>
                            {isMarks && <th>Grade</th>}
                            {isMarks && <th>Approval</th>}
                            {!isMarks && <th>Instructions</th>}
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {exams.map((ex) => (
                            <tr key={ex._id}>
                              <td><strong>{ex.examName}</strong></td>
                              <td>{ex.examDate ? new Date(ex.examDate).toLocaleDateString('en-IN') : '—'}</td>
                              <td>{ex.classId?.name}-{ex.classId?.section}</td>
                              {isMarks && <td>{ex.studentId?.name || '—'}</td>}
                              <td>{ex.subject}</td>
                              <td>{ex.obtainedMarks !== null ? `${ex.obtainedMarks} / ${ex.maxMarks}` : ex.maxMarks}</td>
                              {isMarks && <td><span className="tp-pill">{ex.grade}</span></td>}
                              {isMarks && (
                                <td>
                                  <span className={`tp-pill ${ex.approvalStatus === 'approved' ? 'PRESENT' : ex.approvalStatus === 'submitted' ? 'pending' : ''}`}>
                                    {ex.approvalStatus || 'draft'}
                                  </span>
                                </td>
                              )}
                              {!isMarks && <td style={{ maxWidth: 260, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{ex.instructions || '—'}</td>}
                              {!isMarks && (
                                <td>
                                  <button
                                    type="button"
                                    className="tp-btn-sec tp-btn-danger"
                                    title="Delete exam"
                                    onClick={async () => {
                                      if (!window.confirm(`Delete exam "${ex.examName}"?`)) return;
                                      try {
                                        await api.delete(`/teacher/exams/${ex._id}`);
                                        showToast('Exam deleted.');
                                        loadData();
                                      } catch (err) {
                                        showToast(err.response?.data?.message || 'Delete failed.', 'error');
                                      }
                                    }}
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </td>
                              )}
                              {isMarks && (
                                <td>
                                  {ex.approvalStatus !== 'approved' && (
                                    <div className="tp-status-row">
                                      <button
                                        type="button"
                                        className="tp-btn-sec"
                                        onClick={() => setEditMarkModal({ _id: ex._id, label: `${ex.studentId?.name || 'Student'} • ${ex.examName}`, maxMarks: ex.maxMarks, obtainedMarks: ex.obtainedMarks, remarks: ex.remarks || '', approvalStatus: ex.approvalStatus || 'draft' })}
                                      >
                                        <Pencil size={13} />
                                      </button>
                                      {(ex.approvalStatus || 'draft') === 'draft' && (
                                        <button
                                          type="button"
                                          className="tp-btn-sec"
                                          onClick={async () => {
                                            try {
                                              await api.put(`/teacher/marks/${ex._id}`, { approvalStatus: 'submitted' });
                                              showToast('Marks submitted for admin approval.');
                                              loadData();
                                            } catch (err) {
                                              showToast(err.response?.data?.message || 'Submission failed.', 'error');
                                            }
                                          }}
                                        >
                                          Submit
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        className="tp-btn-sec tp-btn-danger"
                                        title="Delete marks"
                                        onClick={async () => {
                                          if (!window.confirm('Delete this marks entry?')) return;
                                          try {
                                            await api.delete(`/teacher/marks/${ex._id}`);
                                            showToast('Marks entry deleted.');
                                            loadData();
                                          } catch (err) {
                                            showToast(err.response?.data?.message || 'Delete failed.', 'error');
                                          }
                                        }}
                                      >
                                        <Trash2 size={13} />
                                      </button>
                                    </div>
                                  )}
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {editMarkModal && (
                  <div className="tp-modal-backdrop" onClick={() => setEditMarkModal(null)}>
                    <form
                      className="tp-modal"
                      style={{ width: 'min(480px, 100%)' }}
                      onClick={(e) => e.stopPropagation()}
                      onSubmit={async (e) => {
                        e.preventDefault();
                        try {
                          await api.put(`/teacher/marks/${editMarkModal._id}`, {
                            obtainedMarks: editMarkModal.obtainedMarks,
                            remarks: editMarkModal.remarks,
                            approvalStatus: editMarkModal.approvalStatus,
                          });
                          showToast('Marks updated with audit log.');
                          setEditMarkModal(null);
                          loadData();
                        } catch (err) {
                          showToast(err.response?.data?.message || 'Update failed.', 'error');
                        }
                      }}
                    >
                      <div className="tp-modal-head">
                        <div>
                          <h2>Edit Marks</h2>
                          <p className="tp-muted-text">{editMarkModal.label}</p>
                        </div>
                        <button type="button" className="tp-icon-close" onClick={() => setEditMarkModal(null)}><X size={18} /></button>
                      </div>
                      <div className="tp-field">
                        <label>Obtained Marks (out of {editMarkModal.maxMarks})</label>
                        <input type="number" min={0} max={editMarkModal.maxMarks} value={editMarkModal.obtainedMarks} onChange={(e) => setEditMarkModal((p) => ({ ...p, obtainedMarks: e.target.value }))} required />
                      </div>
                      <div className="tp-field">
                        <label>Approval Status</label>
                        <select value={editMarkModal.approvalStatus} onChange={(e) => setEditMarkModal((p) => ({ ...p, approvalStatus: e.target.value }))}>
                          <option value="draft">Draft</option>
                          <option value="submitted">Submit for Admin Approval</option>
                        </select>
                      </div>
                      <div className="tp-field">
                        <label>Remarks</label>
                        <input value={editMarkModal.remarks} onChange={(e) => setEditMarkModal((p) => ({ ...p, remarks: e.target.value }))} />
                      </div>
                      <button type="submit" className="tp-btn-pri"><Save size={14} /> Save Changes</button>
                    </form>
                  </div>
                )}
              </div>
            );
          })()}

          {/* LEAVES */}
          {section === 'leaves' && (() => {
            const pendingCnt = leaves.filter((l) => l.status === 'pending').length;
            const approvedCnt = leaves.filter((l) => l.status === 'approved').length;
            const rejectedCnt = leaves.filter((l) => l.status === 'rejected').length;
            const filteredLeaves = leaveStatusFilter
              ? leaves.filter((l) => l.status === leaveStatusFilter)
              : leaves;

            return (
              <div className="tp-profile-stack">
                <div className="tp-info-bar">
                  Leave approval is handled by your authorized Organization Admin or HR. You can track pending, approved, and rejected requests below.
                </div>

                <form
                  className="tp-card"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (leaveForm.endDate < leaveForm.startDate) {
                      showToast('End date must be on or after start date.', 'error');
                      return;
                    }
                    setBusy(true);
                    try {
                      const fd = new FormData();
                      fd.append('leaveType', leaveForm.leaveType);
                      fd.append('startDate', leaveForm.startDate);
                      fd.append('endDate', leaveForm.endDate);
                      fd.append('reason', leaveForm.reason);
                      if (leaveDoc) fd.append('document', leaveDoc);
                      await api.post('/teacher/leave', fd, {
                        headers: { 'Content-Type': 'multipart/form-data' },
                      });
                      showToast('Leave request submitted for admin approval.');
                      setLeaveForm((p) => ({ ...p, reason: '' }));
                      setLeaveDoc(null);
                      loadData();
                    } catch (err) {
                      showToast(err.response?.data?.message || 'Leave submission failed.', 'error');
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  <h3 className="tp-card-title">Apply for Leave</h3>
                  <div className="tp-grid">
                    <div className="tp-field"><label>Leave Type</label><select value={leaveForm.leaveType} onChange={(e) => setLeaveForm((p) => ({ ...p, leaveType: e.target.value }))}><option value="casual">Casual Leave</option><option value="sick">Sick Leave</option><option value="earned">Earned Leave</option><option value="paid">Paid Leave</option><option value="unpaid">Unpaid Leave</option></select></div>
                    <div className="tp-field"><label>Supporting Document (optional)</label><input type="file" accept=".pdf,.doc,.docx,.txt,image/png,image/jpeg,image/webp" onChange={(e) => setLeaveDoc(e.target.files?.[0] || null)} /></div>
                    <div className="tp-field"><label>Start Date *</label><input type="date" value={leaveForm.startDate} onChange={(e) => setLeaveForm((p) => ({ ...p, startDate: e.target.value }))} required /></div>
                    <div className="tp-field"><label>End Date *</label><input type="date" min={leaveForm.startDate} value={leaveForm.endDate} onChange={(e) => setLeaveForm((p) => ({ ...p, endDate: e.target.value }))} required /></div>
                    <div className="tp-field span-2"><label>Reason *</label><textarea rows={2} value={leaveForm.reason} onChange={(e) => setLeaveForm((p) => ({ ...p, reason: e.target.value }))} placeholder="Briefly explain the reason for leave..." required /></div>
                  </div>
                  <button type="submit" className="tp-btn-pri" disabled={busy}>{busy ? 'Submitting...' : 'Apply Leave'}</button>
                </form>

                <div className="tp-card">
                  <div className="tp-mini-kpis">
                    <div className="tp-mini-kpi"><span>Total Requests</span><strong>{leaves.length}</strong></div>
                    <div className="tp-mini-kpi"><span>Pending</span><strong>{pendingCnt}</strong></div>
                    <div className="tp-mini-kpi"><span>Approved</span><strong>{approvedCnt}</strong></div>
                    <div className="tp-mini-kpi"><span>Rejected</span><strong>{rejectedCnt}</strong></div>
                  </div>

                  <div className="tp-status-row">
                    {['', 'pending', 'approved', 'rejected'].map((st) => (
                      <button
                        key={st || 'all'}
                        type="button"
                        className={`tp-st-btn ${leaveStatusFilter === st ? 'active' : ''}`}
                        onClick={() => setLeaveStatusFilter(st)}
                      >
                        {st ? st.toUpperCase() : 'ALL'}
                      </button>
                    ))}
                  </div>

                  {filteredLeaves.length === 0 ? (
                    <div className="tp-empty">No leave requests found.</div>
                  ) : (
                    <div className="tp-table-wrap">
                      <table className="tp-table">
                        <thead><tr><th>Type</th><th>Dates</th><th>Days</th><th>Reason</th><th>Document</th><th>Status</th><th>Action</th></tr></thead>
                        <tbody>
                          {filteredLeaves.map((l) => (
                            <tr key={l._id}>
                              <td><strong style={{ textTransform: 'capitalize' }}>{l.leaveType}</strong></td>
                              <td>{new Date(l.startDate).toLocaleDateString('en-IN')} – {new Date(l.endDate).toLocaleDateString('en-IN')}</td>
                              <td>{l.totalDays}d</td>
                              <td>{l.reason}</td>
                              <td>
                                {l.documentUrl ? (
                                  <a href={l.documentUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--color-primary)', fontSize: '0.8rem' }}>
                                    {l.documentName || 'View File'}
                                  </a>
                                ) : '—'}
                              </td>
                              <td><span className={`tp-pill ${l.status}`}>{l.status}</span></td>
                              <td>
                                {l.status === 'pending' ? (
                                  <button
                                    type="button"
                                    className="tp-btn-sec tp-btn-danger"
                                    title="Delete leave request"
                                    onClick={async () => {
                                      if (!window.confirm('Delete this pending leave request?')) return;
                                      try {
                                        await api.delete(`/teacher/leave/${l._id}`);
                                        showToast('Leave request deleted.');
                                        loadData();
                                      } catch (err) {
                                        showToast(err.response?.data?.message || 'Delete failed.', 'error');
                                      }
                                    }}
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                ) : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* NOTIFICATIONS */}
          {section === 'notifications' && (() => {
            const types = [...new Set(notifications.map((n) => n.type).filter(Boolean))];
            const shown = notifFilter
              ? notifications.filter((n) => n.type === notifFilter)
              : notifications;
            return (
              <div className="tp-card">
                <div className="tp-att-toolbar">
                  <div className="tp-status-row">
                    <button type="button" className={`tp-st-btn ${notifFilter === '' ? 'active' : ''}`} onClick={() => setNotifFilter('')}>All ({notifications.length})</button>
                    {types.map((t) => (
                      <button key={t} type="button" className={`tp-st-btn ${notifFilter === t ? 'active' : ''}`} onClick={() => setNotifFilter(t)}>
                        {t}
                      </button>
                    ))}
                  </div>
                  <button type="button" className="tp-btn-sec" onClick={loadData}>Refresh</button>
                </div>

                {shown.length === 0 ? (
                  <div className="tp-empty">No notifications right now.</div>
                ) : (
                  shown.map((n) => (
                    <div key={n._id} className="tp-ann-item">
                      <div className="tp-class-head">
                        <strong>{n.title}</strong>
                        <div className="tp-status-row">
                          <span className="tp-pill active">
                            {n.senderRole === 'ORG_ADMIN' ? 'From School Admin' : 'From Super Admin'}
                          </span>
                          <span className="tp-pill">{n.type || 'info'}</span>
                        </div>
                      </div>
                      <p>{n.message}</p>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
                        {n.createdAt ? new Date(n.createdAt).toLocaleString('en-IN') : ''}
                      </div>
                    </div>
                  ))
                )}
              </div>
            );
          })()}

          {/* MESSAGES */}
          {section === 'messages' && (() => {
            const shownMsgs = messages.filter((m) => {
              if (msgFilter && m.recipientGroup !== msgFilter) return false;
              if (msgSearch.trim()) {
                const q = msgSearch.toLowerCase();
                return (
                  String(m.subject || '').toLowerCase().includes(q) ||
                  String(m.body || '').toLowerCase().includes(q)
                );
              }
              return true;
            });
            return (
              <div className="tp-profile-stack">
                <form
                  className="tp-card"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setBusy(true);
                    try {
                      await api.post('/teacher/messages', msgForm);
                      setMsgForm((p) => ({ ...p, subject: '', body: '' }));
                      showToast('Message sent successfully.');
                      loadData();
                    } catch (err) {
                      showToast(err.response?.data?.message || 'Failed to send message.', 'error');
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  <h3 className="tp-card-title"><Send size={16} /> Send Message</h3>
                  <div className="tp-grid">
                    <div className="tp-field"><label>Class (optional)</label><select value={msgForm.classId} onChange={(e) => setMsgForm((p) => ({ ...p, classId: e.target.value }))}><option value="">All Assigned Classes</option>{classes.map((c) => <option key={c._id} value={c._id}>{c.name}-{c.section}</option>)}</select></div>
                    <div className="tp-field"><label>Recipient Group</label><select value={msgForm.recipientGroup} onChange={(e) => setMsgForm((p) => ({ ...p, recipientGroup: e.target.value }))}><option value="class_students">Assigned Students</option><option value="parents">Parents / Guardians</option><option value="admin">Organization Admin</option></select></div>
                    <div className="tp-field span-2"><label>Subject *</label><input value={msgForm.subject} onChange={(e) => setMsgForm((p) => ({ ...p, subject: e.target.value }))} placeholder="Important class update..." required /></div>
                    <div className="tp-field span-2"><label>Message *</label><textarea rows={3} value={msgForm.body} onChange={(e) => setMsgForm((p) => ({ ...p, body: e.target.value }))} placeholder="Write your message here..." required /></div>
                  </div>
                  <button type="submit" className="tp-btn-pri" disabled={busy}><Send size={14} /> {busy ? 'Sending...' : 'Send Message'}</button>
                </form>

                <div className="tp-card">
                  <div className="tp-grid">
                    <input className="tp-filter-input" placeholder="Search sent messages..." value={msgSearch} onChange={(e) => setMsgSearch(e.target.value)} />
                    <select className="tp-filter-input" value={msgFilter} onChange={(e) => setMsgFilter(e.target.value)}>
                      <option value="">All Recipients</option>
                      <option value="class_students">Students</option>
                      <option value="parents">Parents</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  {shownMsgs.length === 0 ? (
                    <div className="tp-empty">No messages found.</div>
                  ) : (
                    shownMsgs.map((m) => (
                      <div key={m._id} className="tp-ann-item">
                        <div className="tp-class-head">
                          <strong>{m.subject}</strong>
                          <div className="tp-status-row">
                            <span className="tp-pill">{m.recipientGroup.replace('_', ' ')}</span>
                            <button
                              type="button"
                              className="tp-btn-sec tp-btn-danger"
                              style={{ padding: '4px 7px' }}
                              title="Delete message"
                              onClick={async () => {
                                if (!window.confirm('Delete this message?')) return;
                                try {
                                  await api.delete(`/teacher/messages/${m._id}`);
                                  showToast('Message deleted.');
                                  loadData();
                                } catch (err) {
                                  showToast(err.response?.data?.message || 'Delete failed.', 'error');
                                }
                              }}
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                        <p>{m.body}</p>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
                          {m.classId ? `${m.classId.name}-${m.classId.section} • ` : 'All Classes • '}
                          {m.createdAt ? new Date(m.createdAt).toLocaleString('en-IN') : ''}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })()}

          {/* SETTINGS */}
          {section === 'settings' && (
            <div className="tp-profile-stack">
              <div className="tp-grid">
                <form
                  className="tp-card"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setBusy(true);
                    try {
                      await api.put('/teacher/settings', prefsForm);
                      showToast('Preferences saved successfully.');
                    } catch (err) {
                      showToast(err.response?.data?.message || 'Failed to save preferences.', 'error');
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  <h3 className="tp-card-title">Notification, Language &amp; Theme</h3>
                  <div className="tp-field">
                    <label>Preferred Language</label>
                    <select value={prefsForm.language} onChange={(e) => setPrefsForm((p) => ({ ...p, language: e.target.value }))}>
                      <option value="en">English</option>
                      <option value="hi">Hindi (हिन्दी)</option>
                    </select>
                  </div>
                  <div className="tp-field">
                    <label>Appearance Theme</label>
                    <button type="button" className="tp-btn-sec" onClick={toggleTheme}>
                      Current: {theme === 'dark' ? 'Dark Mode' : 'Light Mode'} — Click to switch
                    </button>
                  </div>
                  <label className="tp-check-row">
                    <input type="checkbox" checked={prefsForm.emailNotifications} onChange={(e) => setPrefsForm((p) => ({ ...p, emailNotifications: e.target.checked }))} />
                    <span>Email Notifications</span>
                  </label>
                  <label className="tp-check-row">
                    <input type="checkbox" checked={prefsForm.attendanceReminders} onChange={(e) => setPrefsForm((p) => ({ ...p, attendanceReminders: e.target.checked }))} />
                    <span>Attendance Marking Reminders</span>
                  </label>
                  <label className="tp-check-row">
                    <input type="checkbox" checked={prefsForm.timetableAlerts} onChange={(e) => setPrefsForm((p) => ({ ...p, timetableAlerts: e.target.checked }))} />
                    <span>Timetable Schedule Change Alerts</span>
                  </label>
                  <label className="tp-check-row">
                    <input type="checkbox" checked={prefsForm.examUpdates} onChange={(e) => setPrefsForm((p) => ({ ...p, examUpdates: e.target.checked }))} />
                    <span>Examination &amp; Marks Updates</span>
                  </label>
                  <button type="submit" className="tp-btn-pri" disabled={busy}><Save size={14} /> Save Preferences</button>
                </form>

                <form className="tp-card" onSubmit={handleChangePasswordSubmit}>
                  <h3 className="tp-card-title"><ShieldCheck size={16} /> Change Password</h3>
                  <div className="tp-field"><label>Current Password</label><input type="password" value={pwdForm.currentPassword} onChange={(e) => setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))} required /></div>
                  <div className="tp-field"><label>New Password</label><input type="password" value={pwdForm.newPassword} onChange={(e) => setPwdForm((p) => ({ ...p, newPassword: e.target.value }))} required /></div>
                  <div className="tp-field"><label>Confirm Password</label><input type="password" value={pwdForm.confirmPassword} onChange={(e) => setPwdForm((p) => ({ ...p, confirmPassword: e.target.value }))} required /></div>
                  <div className="tp-status-row">
                    <button type="submit" className="tp-btn-pri" disabled={busy}>Update Password</button>
                    <button type="button" className="tp-btn-sec tp-btn-danger" onClick={logout}>Logout</button>
                  </div>
                </form>
              </div>

              {settingsData && (
                <div className="tp-card">
                  <div className="tp-class-head">
                    <h3 className="tp-card-title">Assigned Role &amp; Permissions</h3>
                    <span className="tp-pill active">{settingsData.role}</span>
                  </div>
                  <div className="tp-status-row">
                    {(settingsData.permissions || []).map((perm) => (
                      <span key={perm} className="tp-pill">{perm}</span>
                    ))}
                  </div>
                  <p className="tp-muted-text">
                    Multi-tenant isolation is strictly enforced server-side. Cross-organization and unassigned class requests are automatically rejected with HTTP 403.
                  </p>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default TeacherPortal;
