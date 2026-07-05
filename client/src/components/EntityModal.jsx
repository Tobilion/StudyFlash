import React, { useState } from 'react';
import { Modal } from './Modal.jsx';

export function EntityModal({ title, fields, initial = {}, onSave, onClose }) {
  const [values, setValues] = useState(() =>
    Object.fromEntries(fields.map((f) => [f.key, initial[f.key] ?? ''])));
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    await onSave(values);
    onClose();
  };

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit}>
        {fields.map((f) => (
          <div key={f.key}>
            <label>{f.label}</label>
            {f.multiline
              ? <textarea value={values[f.key]} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} required={f.required} />
              : <input value={values[f.key]} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} required={f.required} autoFocus={f === fields[0]} />}
          </div>
        ))}
        <div className="row">
          <button type="button" className="secondary" onClick={onClose}>Cancel</button>
          <button type="submit" disabled={saving}>Save</button>
        </div>
      </form>
    </Modal>
  );
}
