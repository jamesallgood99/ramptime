import React, { useState } from 'react';
import { Dialog } from './ui.jsx';
import { MODELS } from '../lib/anthropic.js';

export function SettingsDialog({ settings, onSave, onClose }) {
  const [s, setS] = useState(settings);
  const set = (k) => (e) => setS({ ...s, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  return (
    <Dialog
      title="Settings"
      onClose={onClose}
      footer={<>
        {settings.apiKey && <button className="btn" onClick={() => onSave({ ...s, apiKey: '' })}>Remove key, use demo</button>}
        <button className="btn primary" onClick={() => onSave({ ...s, apiKey: s.apiKey.trim() })}>Save</button>
      </>}
    >
      <label className="field">
        Claude API key
        <small>Get one at console.anthropic.com. The key stays in this browser and is sent only to api.anthropic.com. Runs bill to your account.</small>
        <input type="password" autoComplete="off" value={s.apiKey} onChange={set('apiKey')} placeholder="sk-ant-…" />
      </label>
      <label className="row" style={{ fontSize: 13 }}>
        <input type="checkbox" checked={s.rememberKey} onChange={set('rememberKey')} />
        Remember the key on this device (otherwise it's cleared when you close the tab)
      </label>
      <label className="field">
        Model
        <select value={s.model} onChange={set('model')}>
          {MODELS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
        </select>
      </label>
      <p className="note">An answer in Ask is one API call. Each buyer reply in Practice is one, and grading is one. A launch review is one call over the whole curriculum.</p>
    </Dialog>
  );
}

export function LaunchDialog({ live, onSave, onClose }) {
  const [l, setL] = useState({ name: '', date: new Date().toISOString().slice(0, 10), kind: 'Product', notes: '' });
  const set = (k) => (e) => setL({ ...l, [k]: e.target.value });
  return (
    <Dialog
      title="Log a launch"
      onClose={onClose}
      footer={<button className="btn primary" disabled={!l.name.trim() || !l.notes.trim()} onClick={() => onSave(l)}>{live ? 'Log it and review the curriculum' : 'Log it (add an API key to review)'}</button>}
    >
      <p className="note">In production, launches arrive from Hivemind on their own. Logging one here shows the review step.</p>
      <label className="field">Launch name<input type="text" value={l.name} onChange={set('name')} placeholder="Vendor portal 2.0" /></label>
      <div className="row">
        <label className="field" style={{ flex: 1 }}>Date<input type="text" value={l.date} onChange={set('date')} /></label>
        <label className="field" style={{ flex: 1 }}>Type
          <select value={l.kind} onChange={set('kind')}>{['Product', 'Pricing', 'Positioning', 'Persona', 'Partner'].map((k) => <option key={k}>{k}</option>)}</select>
        </label>
      </div>
      <label className="field">What changed<small>The release brief, pricing change or messaging update, in a few sentences.</small>
        <textarea rows={6} value={l.notes} onChange={set('notes')} placeholder="Paystream customers can now be migrated in 10 days with the new importer. Messaging: lead with 'switch in two weeks' against Paystream." />
      </label>
    </Dialog>
  );
}
