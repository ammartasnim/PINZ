import { useState } from 'react';
import * as contactApi from '../api/contactApi';

const Contact = () => {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      await contactApi.submitContact(form);
      setSuccess('Message sent! We\'ll get back to you soon.');
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto text-white">
      <h1 className="text-2xl font-bold mb-6">Contact Us</h1>
      {success && <div className="mb-4 rounded border border-green-500/30 bg-green-500/10 px-3 py-2 text-sm text-green-400">{success}</div>}
      {error && <div className="mb-4 rounded border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-400">{error}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm text-zinc-400 mb-1">Name</label>
          <input type="text" name="name" value={form.name} onChange={handleChange} required
            className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500" />
        </div>
        <div>
          <label className="block text-sm text-zinc-400 mb-1">Email</label>
          <input type="email" name="email" value={form.email} onChange={handleChange} required
            className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500" />
        </div>
        <div>
          <label className="block text-sm text-zinc-400 mb-1">Subject</label>
          <input type="text" name="subject" value={form.subject} onChange={handleChange} required
            className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500" />
        </div>
        <div>
          <label className="block text-sm text-zinc-400 mb-1">Message</label>
          <textarea name="message" value={form.message} onChange={handleChange} required rows={5}
            className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-white outline-none focus:border-pink-500 resize-y" />
        </div>
        <button type="submit" disabled={submitting}
          className="rounded bg-pink-600 px-6 py-2 font-medium text-white hover:bg-pink-500 disabled:opacity-50">
          {submitting ? 'Sending...' : 'Send Message'}
        </button>
      </form>
    </div>
  );
};

export default Contact;
