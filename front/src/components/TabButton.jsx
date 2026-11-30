import { Link } from 'react-router-dom';

const TabButton = ({ to, onClick, children, badge, badgeColor = 'bg-red-700', active, icon, onClose, closeKey }) => {
  const linkTo = onClick ? '#' : to;

  const handleClick = (e) => {
    if (onClick) {
      e.preventDefault();
      onClick(e);
    }
  };

  return (
    <>
      <style>{`
        .xp-tab-btn {
          font-family: Tahoma, sans-serif;
          height: 28px;
          min-width: 160px;
          max-width: 220px;
          padding: 0 10px;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          text-decoration: none;
          border-radius: 3px;
          box-sizing: border-box;
          color: #ffffff;
        }

        /* Tabs whose close button overlays the right edge reserve space for it */
        .xp-tab-btn-has-close {
          padding-right: 36px;
        }

        /* INACTIVE TAB - Bright Blue Gradient */
        .xp-tab-btn-inactive {
          background: linear-gradient(to bottom, #5296f8 0%, #206bf1 100%);
          border: 1px solid #1049b2bf;
          box-shadow: inset 0 1px 0 #8cbaff5e;
        }

        .xp-tab-btn-inactive:hover {
          background: linear-gradient(to bottom, #6fa8ff 0%, #3b7dfa 100%);
        }

        /* ACTIVE TAB - Flat Inset Blue */
        .xp-tab-btn-active {
          background: linear-gradient(to bottom, #1d50bd 0%, #2968e7 100%);
          border: 1px solid #0d3385b1;
          box-shadow: inset 1px 1px 1px rgba(0, 0, 0, 0.4);
        }
      `}</style>

      {/* Wrapper is positioned so the close button can overlay the link.
          The × deliberately lives OUTSIDE the <a>: anchors are natively
          draggable, and a 1-2px mouse wiggle during press starts a link
          drag that swallows the click event entirely — the #1 cause of
          "the × doesn't work". A sibling button is immune. */}
      <div className="relative inline-flex">
        <Link
          to={linkTo}
          onClick={handleClick}
          draggable={false}
          className={`xp-tab-btn select-none ${onClose ? 'xp-tab-btn-has-close' : ''} ${active ? 'xp-tab-btn-active' : 'xp-tab-btn-inactive'}`}
        >
          {icon && <img src={icon} alt="" className="h-4 w-4 shrink-0 object-contain" draggable={false} />}

          <span className="truncate text-[12px] font-normal leading-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.6)]">
            {children}
          </span>

          {badge > 0 && (
            <span className={`ml-auto flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 ${badgeColor} text-[10px] font-bold text-white shadow-sm`}>
              {badge > 9 ? '9+' : badge}
            </span>
          )}
        </Link>

        {onClose && (
          <button
            type="button"
            data-tab-close={closeKey}
            className="absolute right-[3px] top-1/2 z-10 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[3px] text-[14px] leading-none text-white/70 hover:bg-white/30 hover:text-white"
            title="Close"
          >
            ×
          </button>
        )}
      </div>
    </>
  );
};

export default TabButton;