import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import dashboardIcon from '../../assets/Administrative Tools.png';
import ordersIcon from '../../assets/Windows Journal.png';
import newOrderIcon from '../../assets/Add New Programs.png';
import pinsIcon from '../../assets/pin icon.png';
import packsIcon from '../../assets/Folder View.png';
import clientsIcon from '../../assets/User Accounts.png';
import supportIcon from '../../assets/OE Inbox.png';

const navItems = [
  { to: '/admin', label: 'Dashboard', img: dashboardIcon },
  { to: '/admin/orders', label: 'Orders', img: ordersIcon },
  { to: '/admin/orders/create', label: 'New Order', img: newOrderIcon },
  { to: '/admin/pins', label: 'Pins', img: pinsIcon },
  { to: '/admin/comments', label: 'Comments', icon: '💬' },
  { to: '/admin/packs', label: 'Packs', img: packsIcon },
  { to: '/admin/tags', label: 'Tags', icon: '🏷️' },
  { to: '/admin/clients', label: 'Clients', img: clientsIcon },
  { to: '/admin/payments', label: 'Payments', icon: '💳' },
  { to: '/admin/contacts', label: 'Support', img: supportIcon },
];

const AdminLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const matches = navItems.filter((item) =>
    item.to === '/admin'
      ? location.pathname === '/admin'
      : location.pathname === item.to || location.pathname.startsWith(item.to)
  );
  const active = [...matches].sort((a, b) => b.to.length - a.to.length)[0] || navItems[0];

  const backTo = location.pathname.match(/^\/admin\/orders\/\d+/) ? '/admin/orders' : '/home';

  const isActive = (item) =>
    item.to === '/admin'
      ? location.pathname === '/admin'
      : location.pathname === item.to || location.pathname.startsWith(item.to);

  return (
    <div
      className="xp-scope"
      style={{
        height: 'calc(100dvh - 6rem)',
        marginTop: '1rem',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: "Tahoma, 'Segoe UI', sans-serif",
      }}
    >
      <style>{`
        /* ── Title Bar (matches the rest of the site) ── */
        .title-bar {
          display: flex;
          align-items: center;
          padding: 3px 6px;
        }
        .title-bar-controls {
          display: flex;
          align-items: center;
          gap: 2px;
        }
        .title-bar-controls button {
          margin: 1px 0;
        }

        /* ── XP Sunken Viewport ── */
        .xp-viewport {
          background-color: #ffffff;
          border: 2px solid;
          border-color: #7f9db9 #ffffff #ffffff #7f9db9;
          box-shadow: inset 1px 1px 0px #000000;
        }

        /* ── XP Section Group ── */
        .xp-section {
          background: #f5f5f5;
          border: 1px solid #d4d0c8;
          padding: 6px;
          border-radius: 2px;
          margin-bottom: 8px;
        }
        .xp-section-title {
          font-size: 11px;
          font-weight: bold;
          color: #000000;
          margin-bottom: 6px;
        }

        /* ── Nav menu items (Admin Panel window) ── */
        .xp-menu-item {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 3px 6px;
          margin: 0;
          font-size: 11px;
          font-family: Tahoma, 'Segoe UI', sans-serif;
          color: #000000;
          text-decoration: none;
          white-space: nowrap;
        }
        .xp-menu-item:hover {
          background: #316ac5;
          color: #ffffff;
        }
        .xp-menu-item-active,
        .xp-menu-item-active:hover {
          background: #316ac5;
          color: #ffffff;
          font-weight: bold;
        }

        /* ── XP Buttons (works on both <button> and <a>) ── */
        .xp-btn-sm {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-family: Tahoma, 'Segoe UI', sans-serif !important;
          font-size: 10px !important;
          font-weight: normal !important;
          color: #000000 !important;
          background: linear-gradient(180deg, #ffffff, #ecebe5 86%, #d8d0c4);
          border: 1px solid #003c74;
          border-radius: 0;
          padding: 1px 6px !important;
          min-width: unset !important;
          min-height: unset !important;
          cursor: pointer;
          text-decoration: none;
          box-shadow: none;
        }
        .xp-btn-sm:hover:not(:disabled) {
          box-shadow: inset -1px 1px #fff0cf, inset 1px 2px #fdd889, inset -2px 2px #fbc761, inset 2px -2px #e5a01a;
        }
        .xp-btn-sm:disabled {
          color: #808080 !important;
          cursor: default;
        }
        .xp-btn {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-family: Tahoma, 'Segoe UI', sans-serif !important;
          font-size: 11px !important;
          font-weight: normal !important;
          color: #000000 !important;
          background: linear-gradient(180deg, #ffffff, #ecebe5 86%, #d8d0c4);
          border: 1px solid #003c74;
          border-radius: 0;
          padding: 2px 10px !important;
          min-width: unset !important;
          min-height: unset !important;
          cursor: pointer;
          text-decoration: none;
          box-shadow: none;
        }
        .xp-btn:hover:not(:disabled) {
          box-shadow: inset -1px 1px #fff0cf, inset 1px 2px #fdd889, inset -2px 2px #fbc761, inset 2px -2px #e5a01a;
        }
        .xp-btn:disabled {
          color: #808080 !important;
          cursor: default;
        }

        /* ── XP Inputs / Selects / Textareas ── */
        .xp-scope input[type='text'],
        .xp-scope input[type='number'],
        .xp-scope input[type='email'],
        .xp-scope input[type='password'],
        .xp-scope textarea,
        .xp-scope select,
        .xp-input {
          font-family: Tahoma, 'Segoe UI', sans-serif;
          font-size: 11px;
          color: #000000;
          background-color: #ffffff;
          border: 2px solid;
          border-color: #7f9db9 #ffffff #ffffff #7f9db9;
          box-shadow: inset 1px 1px 0px #000000;
          padding: 2px 4px;
          outline: none;
          border-radius: 0;
        }
        .xp-scope select {
          border: 1px solid #7f9db9;
          box-shadow: inset 1px 1px 0px #000000;
          height: 21px;
          padding-top: 1px;
          padding-bottom: 1px;
          padding-left: 3px;
          padding-right: 12px;
          min-width: 104px;
        }
        .xp-scope textarea {
          resize: vertical;
          line-height: 14px;
        }

        /* ── Field rows (labels above controls) ── */
        .xp-scope .field-row-stacked label {
          font-size: 12px;
          margin-bottom: 1px;
          margin-left: 1px;
        }
        .xp-scope .field-row-stacked input,
        .xp-scope .field-row-stacked select,
        .xp-scope .field-row-stacked textarea {
          margin-top: 1px;
        }
        /* xp.css adds margin-top:6px to any sibling starting with field-row */
        .xp-scope .field-row-stacked + .field-row-stacked {
          margin-top: 0;
        }

        /* ── XP Table ── */
        .xp-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 11px;
          font-family: Tahoma, 'Segoe UI', sans-serif;
          color: #000000;
        }
        .xp-table th {
          background: #ece9d8;
          border: 1px solid #aca899;
          padding: 3px 6px;
          font-weight: bold;
          text-align: left;
          font-size: 11px;
          white-space: nowrap;
        }
        .xp-table td {
          border: 1px solid #d4d0c8;
          padding: 3px 6px;
          vertical-align: middle;
        }
        .xp-table tbody tr:hover td {
          background: #e1e8f5;
        }
        .xp-table a {
          color: #0000ee;
        }

        /* ── Status colors (light bg, plain bold text) ── */
        .st-pending { color: #b45309; }
        .st-confirmed { color: #0b5394; }
        .st-delivered { color: #3a8a00; }
        .st-cancelled { color: #cc0000; }
        .st-paid { color: #3a8a00; }
        .st-failed { color: #cc0000; }
        .st-unread { color: #cc0000; }
        .st-read { color: #0b5394; }
        .st-archived { color: #808080; }

        /* ── XP Card (pack cards / contact rows) ── */
        .xp-card {
          background: #f5f5f5;
          border: 1px solid #d4d0c8;
          padding: 6px;
          border-radius: 2px;
        }
        .xp-card:hover {
          background: #e1e8f5;
          border-color: #316ac5;
        }
        .xp-list-item {
          background: #f5f5f5;
          border: 1px solid #d4d0c8;
          padding: 4px 6px;
          border-radius: 2px;
        }
        .xp-list-item:hover {
          background: #e1e8f5;
          border-color: #316ac5;
        }
        .xp-chip {
          display: inline-flex;
          align-items: center;
          font-family: Tahoma, 'Segoe UI', sans-serif !important;
          font-size: 10px !important;
          font-weight: normal !important;
          color: #000000 !important;
          background: linear-gradient(180deg, #ffffff, #ecebe5 86%, #d8d0c4);
          border: 1px solid #003c74;
          border-radius: 0;
          padding: 1px 8px !important;
          min-width: unset !important;
          min-height: unset !important;
          cursor: pointer;
          box-shadow: none;
        }
        .xp-chip:hover {
          box-shadow: inset -1px 1px #fff0cf, inset 1px 2px #fdd889, inset -2px 2px #fbc761, inset 2px -2px #e5a01a;
        }
        .xp-chip-selected {
          background: #316ac5 !important;
          color: #ffffff !important;
          border-color: #0b5394;
          box-shadow: none;
        }

        /* ── XP Dialog overlay + window ── */
        .xp-dialog-overlay {
          position: fixed;
          inset: 0;
          z-index: 50;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(0, 0, 0, 0.4);
        }
        .xp-dialog {
          width: 24rem;
          max-width: calc(100% - 2rem);
          max-height: calc(100% - 2rem);
          display: flex;
          flex-direction: column;
          box-shadow: 4px 4px 0 rgba(0, 0, 0, 0.35);
        }
        .xp-dialog .window-body {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          padding: 6px;
        }

        /* ── LocationSelector (mirrors Checkout/Profile) ── */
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
          box-shadow: inset -1px -1px #fff, inset 1px 1px #0a0a0a, inset -2px -2px #dfdfdf, inset 2px 2px #808080;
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
          background: #ffffff;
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

        /* ── Loading text inside content window ── */
        .xp-loading {
          font-family: Tahoma, 'Segoe UI', sans-serif;
          font-size: 11px;
          color: #555;
          padding: 12px;
        }
      `}</style>

      <div
        style={{
          transform: 'scale(1.5)',
          transformOrigin: 'center center',
        }}
      >
        <div style={{ display: 'flex', gap: '0.5rem', width: '52rem', alignItems: 'flex-start' }}>
          {/* ══ ADMIN PANEL WINDOW ══ */}
          <div
            className="window"
            style={{
              width: '9.5rem',
              height: 'auto',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div className="title-bar">
              <div className="title-bar-text flex items-center gap-1">
                <img src={dashboardIcon} alt="" className="h-4 w-4" /> Panel
              </div>
              <div className="title-bar-controls">
                <button aria-label="Minimize" onClick={() => navigate('/home')} />
                <button aria-label="Maximize" />
                <button aria-label="Close" data-window-close onClick={() => navigate('/home')} />
              </div>
            </div>

            <div className="window-body" style={{ padding: '4px' }}>
              <nav>
                {navItems.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`xp-menu-item ${isActive(item) ? 'xp-menu-item-active' : ''}`}
                  >
                    {item.img ? <img src={item.img} alt="" className="h-4 w-4" /> : <span>{item.icon}</span>}
                    {item.label}
                  </Link>
                ))}
              </nav>
            </div>
          </div>

          {/* ══ CONTENT WINDOW ══ */}
          <div
            className="window"
            style={{
              flex: 1,
              minWidth: 0,
              height: 'calc((100dvh - 6rem) / 1.5)',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div className="title-bar">
              <div className="title-bar-text flex items-center gap-1">
                {active.img ? <img src={active.img} alt="" className="h-4 w-4" /> : <span>{active.icon}</span>} {active.label}
              </div>
              <div className="title-bar-controls">
                <button aria-label="Minimize" onClick={() => navigate(backTo)} />
                <button aria-label="Maximize" />
                <button aria-label="Close" data-window-close onClick={() => navigate(backTo)} />
              </div>
            </div>

            <div className="window-body" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', padding: '4px' }}>
              <Outlet />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminLayout;
