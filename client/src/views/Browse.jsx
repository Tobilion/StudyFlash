import React, { useState, useEffect, useCallback } from 'react';
import { api, getOfflineSnapshot } from '../api.js';
import { Breadcrumb } from '../components/Breadcrumb.jsx';
import { ExportBar } from '../components/ExportBar.jsx';
import { EntityModal } from '../components/EntityModal.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { Skeleton } from '../components/Skeleton.jsx';
import { SpotlightCard } from '../components/SpotlightCard.jsx';
import { DonutRing } from '../components/DonutRing.jsx';

const LEVELS = {
  year: { child: 'semester', childLabel: 'Semester', fields: [{ key: 'label', label: 'Label (e.g. "Year 2")', required: true }] },
  semester: { child: 'course', childLabel: 'Course', fields: [{ key: 'label', label: 'Label (e.g. "Semester 1")', required: true }] },
  course: {
    child: 'topic', childLabel: 'Topic',
    fields: [{ key: 'name', label: 'Course name', required: true }, { key: 'code', label: 'Course code (optional)' }]
  },
  topic: { fields: [{ key: 'name', label: 'Topic name', required: true }, { key: 'notes_link', label: 'Notes link / reference (optional)' }] }
};

export function Browse({ path, go, online }) {
  const [items, setItems] = useState(null);
  const [modal, setModal] = useState(null); // {mode:'create'|'edit', item?}
  const [snapshot, setSnapshot] = useState(null);

  const level = path.course ? 'topic' : path.semester ? 'course' : path.year ? 'semester' : 'year';
  const conf = LEVELS[level];

  const load = useCallback(async () => {
    setItems(null);
    try {
      if (level === 'year') setItems(await api.years());
      else if (level === 'semester') setItems(await api.semesters(path.year.id));
      else if (level === 'course') setItems(await api.courses(path.semester.id));
      else setItems(await api.topics(path.course.id));
    } catch {
      const snap = await getOfflineSnapshot();
      if (!snap) return setItems([]);
      if (level === 'year') setItems(snap.years);
      else if (level === 'semester') setItems(snap.semesters.filter((s) => s.year_id === path.year.id));
      else if (level === 'course') setItems(snap.courses.filter((c) => c.semester_id === path.semester.id));
      else setItems(snap.topics.filter((t) => t.course_id === path.course.id));
    }
    
    // Always load snapshot to compute card counts and mastery rings
    const snap = await getOfflineSnapshot();
    setSnapshot(snap);
  }, [level, path]);

  useEffect(() => { load(); }, [load]);

  const save = async (values, item) => {
    if (level === 'year') item ? await api.updateYear(item.id, values.label) : await api.createYear(values.label);
    else if (level === 'semester') item ? await api.updateSemester(item.id, values.label) : await api.createSemester(path.year.id, values.label);
    else if (level === 'course') item ? await api.updateCourse(item.id, values) : await api.createCourse(path.semester.id, values.name, values.code);
    else item ? await api.updateTopic(item.id, values) : await api.createTopic(path.course.id, values.name, values.notes_link);
    await load();
  };

  const remove = async (item) => {
    const label = item.label || item.name;
    if (!confirm(`Delete "${label}" and everything inside it?`)) return;
    if (level === 'year') await api.deleteYear(item.id);
    else if (level === 'semester') await api.deleteSemester(item.id);
    else if (level === 'course') await api.deleteCourse(item.id);
    else await api.deleteTopic(item.id);
    await load();
  };

  const openItem = (item) => {
    if (level === 'year') go({ name: 'browse', path: { year: item } });
    else if (level === 'semester') go({ name: 'browse', path: { ...path, semester: item } });
    else if (level === 'course') go({ name: 'browse', path: { ...path, course: item } });
    else go({ name: 'topic', path, topic: item });
  };

  const getCardStats = (itemId) => {
    if (!snapshot) return { total: 0, mastered: 0 };
    const flashcards = snapshot.flashcards || [];
    const topics = snapshot.topics || [];
    const courses = snapshot.courses || [];
    const semesters = snapshot.semesters || [];

    let topicIds = new Set();
    if (level === 'topic') {
      topicIds.add(itemId);
    } else if (level === 'course') {
      topics.filter(t => t.course_id === itemId).forEach(t => topicIds.add(t.id));
    } else if (level === 'semester') {
      const courseIds = new Set(courses.filter(c => c.semester_id === itemId).map(c => c.id));
      topics.filter(t => courseIds.has(t.course_id)).forEach(t => topicIds.add(t.id));
    } else if (level === 'year') {
      const semIds = new Set(semesters.filter(s => s.year_id === itemId).map(s => s.id));
      const courseIds = new Set(courses.filter(c => semIds.has(c.semester_id)).map(c => c.id));
      topics.filter(t => courseIds.has(t.course_id)).forEach(t => topicIds.add(t.id));
    }

    const cards = flashcards.filter(f => topicIds.has(f.topic_id));
    const total = cards.length;
    const mastered = cards.filter(f => f.repetitions >= 3 && f.interval >= 21).length;
    return { total, mastered };
  };

  const reviewScope =
    level === 'semester' ? { year_id: path.year.id } :
    level === 'course' ? { semester_id: path.semester.id } :
    level === 'topic' ? { course_id: path.course.id } : {};
  const scopeLabel =
    level === 'semester' ? path.year.label :
    level === 'course' ? path.semester.label :
    level === 'topic' ? path.course.name : 'All';

  const title = { year: 'Years', semester: 'Semesters', course: 'Courses', topic: 'Topics' }[level];

  // Specific EmptyStates messages per level
  const emptyStateTitles = {
    year: 'No Years Setup',
    semester: 'No Semesters',
    course: 'No Courses',
    topic: 'No Topics'
  };
  const emptyStateMessages = {
    year: 'No years found in this database. Click the button above to add a year.',
    semester: 'No semesters in this year yet. Click the button above to add a semester.',
    course: 'No courses in this semester yet. Click the button above to add a course.',
    topic: 'No topics in this course yet. Click the button above to add a topic.'
  };

  return (
    <div className="fade-up-item">
      <Breadcrumb path={path} go={go} />
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <div>
          <span className="section-label">Decks Explorer</span>
          <h2 style={{ margin: 0 }}>{title}</h2>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {level !== 'year' && (
            <button className="secondary" onClick={() => go({ name: 'review', scope: reviewScope, label: scopeLabel })}>
              Review due in {scopeLabel}
            </button>
          )}
          {level !== 'year' && online && <ExportBar scope={reviewScope} />}
          <button onClick={() => setModal({ mode: 'create' })} disabled={!online}>
            + {level === 'topic' ? 'Topic' : title.slice(0, -1)}
          </button>
        </div>
      </div>

      {items === null && <Skeleton rows={3} height={72} />}
      {items && items.length === 0 && (
        <EmptyState 
          title={emptyStateTitles[level]}
          message={emptyStateMessages[level]}
          actionText={online ? `Add ${level}` : null}
          onAction={online ? () => setModal({ mode: 'create' }) : null}
        />
      )}
      <div className="grid">
        {items && items.map((item) => {
          const stats = getCardStats(item.id);
          return (
            <SpotlightCard 
              key={item.id} 
              onClick={() => openItem(item)}
              style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '120px' }}
            >
              <div>
                <h3 style={{ margin: '0 0 6px' }}>{item.label || item.name}</h3>
                {item.code && <div className="sub" style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{item.code}</div>}
                {level === 'topic' && item.notes_link && <div className="sub" style={{ fontSize: '0.8rem', color: 'var(--accent-2)' }}>📎 Reference notes available</div>}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px' }}>
                <span className="sub" style={{ color: 'var(--muted)', fontSize: '0.78rem' }}>
                  {stats.total} card{stats.total === 1 ? '' : 's'}
                  {stats.total > 0 && <div style={{ color: 'var(--green)', fontSize: '0.75rem', marginTop: '2px', fontWeight: 600 }}>{stats.mastered} mastered</div>}
                </span>
                {stats.total > 0 && <DonutRing value={stats.mastered} total={stats.total} size={36} stroke={4} />}
              </div>
              {online && (
                <div className="actions" onClick={(e) => e.stopPropagation()}>
                  <button className="secondary small" onClick={() => setModal({ mode: 'edit', item })}>Edit</button>
                  <button className="danger small" onClick={() => remove(item)}>Del</button>
                </div>
              )}
            </SpotlightCard>
          );
        })}
      </div>

      {modal && (
        <EntityModal
          title={`${modal.mode === 'edit' ? 'Edit' : 'New'} ${level}`}
          fields={conf.fields}
          initial={modal.item || {}}
          onSave={(v) => save(v, modal.item)}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}

