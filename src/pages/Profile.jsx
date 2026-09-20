import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { updateMyInfo, changeMyPassword } from '../api/userApi';
import LocationSelector from '../components/LocationSelector';
import XPToast from '../components/XPToast';
import userIcon from '../assets/My_Computer.png';
import { useNavigate } from 'react-router-dom';
import { goBackSafe } from '../utils/navigation';

const Profile = () => {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    username: user?.username || '',
    email: user?.email || '',
    phone: user?.phone || '',
    secondary_phone: user?.secondary_phone || '',
    full_name: user?.full_name || '',
    address: user?.address || '',
    gouvernorat: user?.gouvernorat || '',
    delegation: user?.delegation || '',
  });

  const [passwordForm, setPasswordForm] = useState({ old_password: '', new_password: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  const handleChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  const handleLocationChange = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setToast(null);
    try {
      const payload = { ...form };
      Object.keys(payload).forEach((k) => { if (payload[k] === '') payload[k] = null; });
      await updateMyInfo(payload);
      await refreshUser();
      setToast({ title: 'Profile Updated', message: 'Profile updated successfully.' });
    } catch (err) {
      setToast({ title: 'Error', message: err.response?.data?.message || 'Failed to update profile.', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setSaving(true);
    setToast(null);
    try {
      await changeMyPassword(passwordForm.old_password, passwordForm.new_password);
      setPasswordForm({ old_password: '', new_password: '' });
      setToast({ title: 'Password Changed', message: 'Password changed successfully.' });
    } catch (err) {
      setToast({ title: 'Error', message: err.response?.data?.message || 'Failed to change password.', variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  return (
    <div
      className="xp-scope"
      style={{
        minHeight: 'calc(100dvh - 6rem)',
        overflow: 'hidden',
        padding: '24px 40px 0',
        position: 'relative',
      }}
    >
      <style>{`
        .profile-form .field-row-stacked {
          display: flex;
          flex-direction: column;
          gap: 0px;
          margin-bottom: 4px;
        }
        .profile-form .field-row-stacked label {
          font-size: 12px;
          margin-bottom: 0px;
          line-height: 1.2;
        }
        .profile-form .field-row-stacked input,
        .profile-form .field-row-stacked textarea {
          margin-top: 0px;
          width: 100%;
        }
        .phone-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
          align-items: end;
        }
        .phone-grid .field-row-stacked {
          margin-bottom: 0;
        }
        .xp-scope .loc-field {
          display: block;
          width: 100%;
          height: 21px;
          min-width: unset;
          padding: 3px 24px 3px 6px;
          margin: 0;
          font-size: 11px;
          line-height: 15px;
          text-align: left;
          color: #000;
          background: #fff;
          border: none;
          border-radius: 0;
          box-shadow: inset -1px -1px #fff, inset 1px 1px #0a0a0a, inset -2px -2px #dfdfdf, inset 2px 2px grey;
          position: relative;
          cursor: default;
        }
        .xp-scope .loc-field::after {
          content: '\\25be';
          position: absolute;
          right: 4px;
          top: 2px;
          font-size: 10px;
          color: #000;
        }
        .xp-scope .loc-field.loc-disabled {
          background: #ece9d8;
          color: #808080;
        }
        .xp-scope .loc-field.loc-disabled::after {
          content: none;
        }
        .xp-scope .loc-menu {
          border: 1px solid #0a0a0a;
          box-shadow: 1px 1px 0 #000;
          padding: 1px;
        }
        .xp-scope .loc-menu .loc-item {
          display: block;
          width: 100%;
          min-width: unset;
          padding: 2px 6px;
          margin: 0;
          font-size: 11px;
          text-align: left;
          color: #000;
          background: transparent;
          border: none;
          border-radius: 0;
          box-shadow: none;
          cursor: default;
        }
        .xp-scope .loc-menu .loc-item:hover,
        .xp-scope .loc-menu .loc-item-selected {
          background: #316ac5;
          color: #fff;
        }
        /* Let clicks pass through the Change Password window's dead space so
           the Personal Info form (esp. the delegation dropdown) stays usable */
        .pw-window {
          pointer-events: none;
        }
        .pw-window .title-bar-controls,
        .pw-window .window-body input,
        .pw-window .window-body textarea,
        .pw-window .window-body select,
        .pw-window .window-body button,
        .pw-window .window-body label {
          pointer-events: auto;
        }
      `}</style>

      {/* ── Personal Information Window — nudged left ── */}
      <div
        style={{
          transform: 'scale(1.5)',
          transformOrigin: 'top left',
          marginLeft: '4%',
          marginTop: '8px',
          display: 'inline-block',
        }}
      >
        <div className="window" style={{ width: '38rem' }}>
          <div className="title-bar">
            <div className="title-bar-text flex items-center gap-1">
              <img src={userIcon} alt="" className="h-4 w-4" />
              Personal Information
            </div>
            <div className="title-bar-controls">
              <button aria-label="Minimize" onClick={() => goBackSafe(navigate)} />
              <button aria-label="Maximize" />
              <button aria-label="Close" data-window-close onClick={() => goBackSafe(navigate)} />
            </div>
          </div>

          <div className="window-body">
            <form onSubmit={handleSave} className="profile-form space-y-2">
              <div className="field-row-stacked">
                <label htmlFor="full_name">Full Name</label>
                <input id="full_name" name="full_name" type="text" value={form.full_name} onChange={handleChange} />
              </div>

              <div className="field-row-stacked">
                <label htmlFor="username">Username</label>
                <input id="username" name="username" type="text" value={form.username} onChange={handleChange} required />
              </div>

              <div className="field-row-stacked">
                <label htmlFor="email">Email</label>
                <input id="email" name="email" type="email" value={form.email} onChange={handleChange} required />
              </div>

              <div className="phone-grid">
                <div className="field-row-stacked">
                  <label htmlFor="phone">Phone</label>
                  <input id="phone" name="phone" type="text" value={form.phone} onChange={handleChange} />
                </div>
                <div className="field-row-stacked">
                  <label htmlFor="secondary_phone">Secondary Phone</label>
                  <input id="secondary_phone" name="secondary_phone" type="text" value={form.secondary_phone} onChange={handleChange} />
                </div>
              </div>

              <div className="field-row-stacked">
                <label htmlFor="address">Address</label>
                <textarea id="address" name="address" rows={2} value={form.address} onChange={handleChange}
                  style={{ resize: 'vertical', width: '100%' }} />
              </div>

              <LocationSelector
                gouvernorat={form.gouvernorat}
                delegation={form.delegation}
                address={form.address}
                onChange={handleLocationChange}
                onAutoDetect={() => setToast({ title: 'Location Detected', message: 'Location auto-detected from your address.' })}
              />

              <div className="flex justify-center pt-2">
                <button type="submit" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* ── Change Password Window — smaller, dragged up to overlap the info window ── */}
      {user.auth_provider === 'LOCAL' && (
        <div
          style={{
            transform: 'scale(1.3)',
            transformOrigin: 'top right',
            marginRight: '4%',
            marginTop: '64px',
            marginBottom: '8px',
            display: 'flex',
            justifyContent: 'flex-end',
            position: 'relative',
            zIndex: 1,
            pointerEvents: 'none',
          }}
        >
          <div className="window pw-window" style={{ width: '26rem' }}>
            <div className="title-bar">
              <div className="title-bar-text flex items-center gap-1">
                <img src={userIcon} alt="" className="h-4 w-4" />
                Change Password
              </div>
              <div className="title-bar-controls">
                <button aria-label="Minimize" onClick={() => goBackSafe(navigate)} />
                <button aria-label="Maximize" />
                <button aria-label="Close" onClick={() => goBackSafe(navigate)} />
              </div>
            </div>

            <div className="window-body">
              <form onSubmit={handlePasswordChange} className="profile-form space-y-2">
                <div className="field-row-stacked">
                  <label htmlFor="old_password">Current Password</label>
                  <input id="old_password" name="old_password" type="password"
                    value={passwordForm.old_password}
                    onChange={(e) => setPasswordForm((p) => ({ ...p, old_password: e.target.value }))} />
                </div>

                <div className="field-row-stacked">
                  <label htmlFor="new_password">New Password</label>
                  <input id="new_password" name="new_password" type="password"
                    value={passwordForm.new_password}
                    onChange={(e) => setPasswordForm((p) => ({ ...p, new_password: e.target.value }))} />
                </div>

                <div className="flex justify-center pt-2">
                  <button
                    type="submit"
                    disabled={saving || !passwordForm.old_password || !passwordForm.new_password}
                  >
                    Change Password
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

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

export default Profile;