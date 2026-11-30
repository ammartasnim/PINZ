const Pagination = ({ page, totalPages, onPageChange }) => {
  if (totalPages <= 1) return null;

  const pages = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, page + 2);

  if (start > 1) {
    pages.push(1);
    if (start > 2) pages.push('...');
  }
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < totalPages) {
    if (end < totalPages - 1) pages.push('...');
    pages.push(totalPages);
  }

  return (
    <>
      <style>{`
        .xp-pg {
          font-family: Tahoma, 'Segoe UI', sans-serif !important;
          font-size: 8px !important;
          line-height: 10px !important;
          font-weight: normal !important;
          color: #000000 !important;
          background: #ece9d8;
          border: 1px solid #aca899;
          border-radius: 0;
          padding: 1px 5px;
          min-width: unset !important;
          min-height: unset !important;
          margin: 0;
          cursor: pointer;
        }
        .xp-pg:hover:not(:disabled) {
          background: #e1e8f5;
          border-color: #316ac5;
        }
        .xp-pg:disabled {
          color: #808080 !important;
          cursor: default;
        }
        .xp-pg-active,
        .xp-pg-active:hover {
          background: #316ac5 !important;
          border-color: #316ac5;
          color: #ffffff !important;
          font-weight: bold !important;
        }
      `}</style>
      <div className="flex items-center justify-center gap-0.5 mt-0.5">
        <button className="xp-pg" onClick={() => onPageChange(page - 1)} disabled={page <= 1}>
          « Prev
        </button>
        {pages.map((p, i) =>
          p === '...' ? (
            <span key={`ellipsis-${i}`} className="px-0.5 text-[8px]" style={{ color: '#444' }}>...</span>
          ) : (
            <button
              key={p}
              className={`xp-pg ${p === page ? 'xp-pg-active' : ''}`}
              onClick={() => onPageChange(p)}
            >
              {p}
            </button>
          )
        )}
        <button className="xp-pg" onClick={() => onPageChange(page + 1)} disabled={page >= totalPages}>
          Next »
        </button>
      </div>
    </>
  );
};

export default Pagination;
