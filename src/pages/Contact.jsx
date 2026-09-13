import { useState } from 'react';
import * as contactApi from '../api/contactApi';
import contactIcon from '../assets/OE Inbox.png';
import { useNavigate } from 'react-router-dom';
import { goBackSafe } from '../utils/navigation';
import XPToast from '../components/XPToast';

const Contact = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setToast(null);
    setSubmitting(true);
    try {
      await contactApi.submitContact(form);
      setForm({ name: '', email: '', subject: '', message: '' });
      setToast({ title: 'Message Sent', message: "We'll get back to you soon." });
    } catch (err) {
      setToast({ title: 'Error', message: err.response?.data?.message || 'Failed to send message.', variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    // overflow-hidden on the outer container stops the page from growing a
    // scrollbar due to the scaled element's visual overflow outside the
    // original layout footprint. The fixed height + flex centering keeps
    // the window perfectly centered without any margin hacks. The height
    // subtracts the layout chrome (main's p-4 padding + the layout's pb-16)
    // so the page itself never scrolls.
    <div
      className="xp-scope"
      style={{
        height: 'calc(100dvh - 6rem)',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          transform: 'scale(1.5)',
          transformOrigin: 'center center',
        }}
      >
        <div className="window" style={{ width: '36rem' }}>
          <div className="title-bar">
            <div className="title-bar-text flex items-center gap-1">
              <img src={contactIcon} alt="Contact" className="h-4 w-4" />
              Contact
            </div>
            <div className="title-bar-controls">
              <button aria-label="Minimize" onClick={() => goBackSafe(navigate)} />
              <button aria-label="Maximize" />
              <button aria-label="Close" data-window-close onClick={() => goBackSafe(navigate)} />
            </div>
          </div>

          <div className="window-body">
            <form onSubmit={handleSubmit} className="space-y-3">
              {/* field-row-stacked normally stacks label then input with a gap.
                  We override just the label font-size and collapse the gap
                  between label and input using a negative margin on the input. */}
              <style>{`
                .contact-form .field-row-stacked label {
                  font-size: 12px;
                  margin-bottom: 1px;
                  margin-left: 1px;
                }
                .contact-form .field-row-stacked input,
                .contact-form .field-row-stacked textarea {
                  margin-top: 1px;
                }
              `}</style>

              <div className="contact-form space-y-3">
                <div className="field-row-stacked">
                  <label htmlFor="name">Name</label>
                  <input id="name" name="name" type="text" value={form.name} onChange={handleChange} required className="w-full" />
                </div>

                <div className="field-row-stacked">
                  <label htmlFor="email">Email</label>
                  <input id="email" name="email" type="email" value={form.email} onChange={handleChange} required className="w-full" />
                </div>

                <div className="field-row-stacked">
                  <label htmlFor="subject">Subject</label>
                  <input id="subject" name="subject" type="text" value={form.subject} onChange={handleChange} required className="w-full" />
                </div>

                <div className="field-row-stacked">
                  <label htmlFor="message">Message</label>
                  <textarea id="message" name="message" rows={5} value={form.message} onChange={handleChange} required className="w-full resize-y" />
                </div>
              </div>

              <div className="flex justify-center gap-2 pt-2">
                <button type="submit" disabled={submitting}>
                  {submitting ? 'Sending...' : 'Submit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {toast && (
        <XPToast
          title={toast.title}
          message={toast.message}
          variant={toast.variant}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
};

export default Contact;