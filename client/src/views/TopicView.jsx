import React, { useState, useEffect, useCallback } from 'react';
import { api, getOfflineSnapshot } from '../api.js';
import { Breadcrumb } from '../components/Breadcrumb.jsx';
import { ExportBar } from '../components/ExportBar.jsx';
import { EntityModal } from '../components/EntityModal.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { Skeleton } from '../components/Skeleton.jsx';
import { LEECH_THRESHOLD, failCountMap } from '../leech.js';

export function TopicView({ path, topic, go, online }) {
  const [cards, setCards] = useState(null);
  const [modal, setModal] = useState(null);
  const [leechFilter, setLeechFilter] = useState(false);

  const load = useCallback(async () => {
    setCards(null);
    try {
      setCards(await api.flashcards(topic.id));
    } catch {
      const snap = await getOfflineSnapshot();
      if (!snap) return setCards([]);
      const fails = failCountMap(snap.reviewLogs);
      const topicCards = snap.flashcards
        .filter((f) => f.topic_id === topic.id)
        .map((f) => ({ ...f, fail_count: fails.get(f.id) || 0 }));
      setCards(topicCards);
    }
  }, [topic.id]);

  useEffect(() => { load(); }, [load]);

  const save = async (v, item) => {
    item ? await api.updateFlashcard(item.id, v) : await api.createFlashcard(topic.id, v.question, v.answer);
    await load();
  };

  const remove = async (item) => {
    if (!confirm('Delete this flashcard?')) return;
    await api.deleteFlashcard(item.id);
    await load();
  };

  const dueCount = (cards || []).filter((c) => new Date(c.due_date.replace(' ', 'T')) <= new Date()).length;
  const leechCount = (cards || []).filter((c) => (c.fail_count || 0) >= LEECH_THRESHOLD).length;
  const visibleCards = leechFilter ? (cards || []).filter((c) => (c.fail_count || 0) >= LEECH_THRESHOLD) : cards;

  return (
    <div className="fade-up-item">
      <Breadcrumb path={path} go={go} topic={topic} />
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0 }}>{topic.name}</h2>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button className="secondary" onClick={() => go({ name: 'review', scope: { topic_id: topic.id }, label: topic.name })} disabled={dueCount === 0}>
            Review due ({dueCount})
          </button>
          {leechCount > 0 && (
            <button className="secondary" onClick={() => go({ name: 'review', scope: { topic_id: topic.id }, label: `${topic.name} leeches`, cram: true, leeches: true })}>
              🔥 Review {leechCount} leech{leechCount === 1 ? '' : 'es'}
            </button>
          )}
          {online && <ExportBar scope={{ topic_id: topic.id }} />}
          <button onClick={() => setModal({ mode: 'create' })} disabled={!online}>+ Flashcard</button>
        </div>
      </div>

      {topic.notes_link && (
        <p className="notes-link">
          📎 Notes: {/^https?:\/\//.test(topic.notes_link)
            ? <a href={topic.notes_link} target="_blank" rel="noreferrer">{topic.notes_link}</a>
            : topic.notes_link}
        </p>
      )}

      {leechCount > 0 && (
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '10px 0', width: 'auto' }}>
          <input type="checkbox" style={{ width: 'auto' }} checked={leechFilter} onChange={(e) => setLeechFilter(e.target.checked)} />
          <span className="sub" style={{ color: 'var(--muted)' }}>Show leeches only ({leechCount})</span>
        </label>
      )}

      {cards === null && <Skeleton rows={4} height={64} />}
      {cards && cards.length === 0 && <EmptyState message="No flashcards yet." />}
      {cards && visibleCards.length === 0 && cards.length > 0 && (
        <EmptyState message="No leeches here — nice work." />
      )}
      {visibleCards && visibleCards.map((c) => (
        <div key={c.id} className="list-item glass">
          <div className="qa">
            <div className="q">{(c.fail_count || 0) >= LEECH_THRESHOLD && '🔥 '}{c.question}</div>
            <div className="a">{c.answer}</div>
            <div className="a" style={{ fontSize: '0.75rem' }}>
              reps {c.repetitions} · ease {c.ease_factor} · due {c.due_date.slice(0, 10)}
              {(c.fail_count || 0) > 0 && ` · failed ${c.fail_count}×`}
            </div>
          </div>
          {online && (
            <div className="btns">
              <button className="secondary small" onClick={() => setModal({ mode: 'edit', item: c })}>Edit</button>
              <button className="danger small" onClick={() => remove(c)}>Del</button>
            </div>
          )}
        </div>
      ))}

      {modal && (
        <EntityModal
          title={modal.mode === 'edit' ? 'Edit flashcard' : 'New flashcard'}
          fields={[
            { key: 'question', label: 'Question', required: true, multiline: true },
            { key: 'answer', label: 'Answer', required: true, multiline: true }
          ]}
          initial={modal.item || {}}
          onSave={(v) => save(v, modal.item)}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
