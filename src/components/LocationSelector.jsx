// src/components/LocationSelector.jsx
import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import cities from '../assets/cities.json';
import { detectLocationFromAddress } from '../utils/cityLookup';

const governorates = cities.FR.Tunisie.governorates.map((g) => g.nom);

const getDelegations = (gov) => {
  const g = cities.FR.Tunisie.governorates.find((g) => g.nom === gov);
  return g ? g.delegations.map((d) => d.nom) : [];
};

// Props:
//   gouvernorat, delegation, onChange — same as before, unchanged
//   address — NEW: the address field value to watch for auto-detection
//   showAutoDetect — NEW: opt-out flag, defaults to true
//   onAutoDetect — NEW: callback fired when a location is auto-detected.
//     When provided, the inline banner is replaced by the caller (e.g. a toast).
const LocationSelector = ({ gouvernorat, delegation, onChange, address = '', showAutoDetect = true, onAutoDetect }) => {
  const [govSearch, setGovSearch] = useState('');
  const [delSearch, setDelSearch] = useState('');
  const [govOpen, setGovOpen] = useState(false);
  const [delOpen, setDelOpen] = useState(false);
  const [autoDetected, setAutoDetected] = useState(false);
  const [govPos, setGovPos] = useState(null);
  const [delPos, setDelPos] = useState(null);
  const govRef = useRef(null);
  const delRef = useRef(null);
  const govListRef = useRef(null);
  const delListRef = useRef(null);
  const debounceRef = useRef(null);
  const userInteractedRef = useRef(false);
  const lastHandledAddressRef = useRef('');

  // Latest-value refs for the props the debounce callback reads. Checkout etc.
  // pass inline arrows for onChange / onAutoDetect — a fresh identity every
  // parent render — so putting them in effect deps would tear down the pending
  // 400ms debounce on every re-render and the auto-detect would silently never
  // fire. Refs keep the callback current without rescheduling the timer.
  // Refreshed in an effect below (not during render, per the react-hooks rules).
  const onChangeRef = useRef(onChange);
  const onAutoDetectRef = useRef(onAutoDetect);
  const gouvernoratRef = useRef(gouvernorat);
  const delegationRef = useRef(delegation);
  useEffect(() => {
    onChangeRef.current = onChange;
    onAutoDetectRef.current = onAutoDetect;
    gouvernoratRef.current = gouvernorat;
    delegationRef.current = delegation;
  });

  const filteredGovs = governorates.filter((g) =>
    !govSearch || g.toLowerCase().includes(govSearch.toLowerCase())
  );

  const delegations = gouvernorat ? getDelegations(gouvernorat) : [];
  const filteredDels = delegations.filter((d) =>
    !delSearch || d.toLowerCase().includes(delSearch.toLowerCase())
  );

  // Click-outside handler — unchanged from your original
  useEffect(() => {
    const handleClick = (e) => {
      if (govListRef.current && govListRef.current.contains(e.target)) return;
      if (delListRef.current && delListRef.current.contains(e.target)) return;
      if (govRef.current && !govRef.current.contains(e.target)) setGovOpen(false);
      if (delRef.current && !delRef.current.contains(e.target)) setDelOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Measure the field position after paint (and after any focus-scroll), so
  // the fixed-position dropdown list lines up even near the bottom of the page.
  useEffect(() => {
    if (!govOpen) return;
    const id = requestAnimationFrame(() => {
      if (govRef.current) {
        const r = govRef.current.getBoundingClientRect();
        setGovPos({ top: r.bottom, left: r.left, width: r.width });
      }
    });
    return () => cancelAnimationFrame(id);
  }, [govOpen]);

  useEffect(() => {
    if (!delOpen) return;
    const id = requestAnimationFrame(() => {
      if (delRef.current) {
        const r = delRef.current.getBoundingClientRect();
        setDelPos({ top: r.bottom, left: r.left, width: r.width });
      }
    });
    return () => cancelAnimationFrame(id);
  }, [delOpen]);

  // Clear any stale delegation search when the governorate changes. Deferred one
  // microtask so the reset isn't a synchronous setState during the effect.
  useEffect(() => {
    const id = setTimeout(() => setDelSearch(''), 0);
    return () => clearTimeout(id);
  }, [gouvernorat]);

  // watch the address prop and auto-detect after 400ms debounce
  useEffect(() => {
    if (!showAutoDetect || !address) return;

    // Re-renders with the same address (a dropdown pick firing the parent's
    // onChange) are no-ops — never re-detect the same address, so any manual
    // selection the user made sticks instead of being undone.
    if (address === lastHandledAddressRef.current) return;
    lastHandledAddressRef.current = address;
    userInteractedRef.current = false;

    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      if (userInteractedRef.current) return;
      const detected = detectLocationFromAddress(address);
      if (
        detected &&
        (detected.gouvernorat !== gouvernoratRef.current || detected.delegation !== delegationRef.current)
      ) {
        onChangeRef.current('gouvernorat', detected.gouvernorat);
        onChangeRef.current('delegation', detected.delegation);
        setAutoDetected(true);
        if (onAutoDetectRef.current) onAutoDetectRef.current();
      }
    }, 400);

    return () => clearTimeout(debounceRef.current);
  }, [address, showAutoDetect]);



  return (
    <>
      {/* NEW: auto-detect hint banner — hidden when the caller handles it via onAutoDetect */}
      {autoDetected && !onAutoDetect && (
        <div className="flex items-center justify-between rounded border-[#0050ee]/30 bg-[#0050ee]/10 px-3 py-2 text-xs text-[#0050ee]">
          <span>📍 Location auto-detected from your address</span>
          <button
            type="button"
            onClick={() => {
              userInteractedRef.current = true;
              clearTimeout(debounceRef.current);
              onChange('gouvernorat', '');
              onChange('delegation', '');
              setAutoDetected(false);
            }}
            className="ml-2 underline hover:text-[#0050ee]"
          >
            Clear
          </button>
        </div>
      )}

      {/* Governorate dropdown — XP styled by the scoped xp.css rules */}
      <div ref={govRef} className="relative">
        <label className="block mb-1">
          Governorate
          {autoDetected && <span className="ml-1 text-[#0050ee]">✓</span>}
        </label>
        {govOpen ? (
          <input type="text" value={govSearch} onChange={(e) => setGovSearch(e.target.value)} autoFocus
            placeholder="Search governorates..." className="loc-field w-full" />
        ) : (
          <button type="button" onClick={() => setGovOpen(true)}
            className="loc-field w-full text-left">
            {gouvernorat || 'Select governorate...'}
          </button>
        )}
      </div>

      {govOpen && govPos && createPortal(
        <div ref={govListRef} className="xp-scope loc-menu" style={{
          position: 'fixed',
          top: govPos.top,
          left: govPos.left,
          width: govPos.width,
          zIndex: 1000,
          background: '#ece9d8',
        }}>
          <div className="max-h-40 overflow-y-auto">
            {filteredGovs.map((g) => (
              <button key={g} type="button" onClick={() => { userInteractedRef.current = true; clearTimeout(debounceRef.current); onChange('gouvernorat', g); onChange('delegation', ''); setGovSearch(''); setGovOpen(false); setAutoDetected(false); }}
                className={`loc-item w-full text-left ${gouvernorat === g ? 'loc-item-selected' : ''}`}>
                {g}
              </button>
            ))}
          </div>
        </div>,
        document.body
      )}

      {/* City dropdown — XP styled by the scoped xp.css rules */}
      <div ref={delRef} className="relative">
        <label className="block mb-1">
          City
          {autoDetected && <span className="ml-1 text-[#0050ee]">✓</span>}
        </label>
        {!gouvernorat ? (
          <div className="loc-field loc-disabled w-full">
            Select a governorate first
          </div>
        ) : delOpen ? (
          <input type="text" value={delSearch} onChange={(e) => setDelSearch(e.target.value)} autoFocus
            placeholder="Search cities..." className="loc-field w-full" />
        ) : (
          <button type="button" onClick={() => setDelOpen(true)}
            className="loc-field w-full text-left">
            {delegation || 'Select city...'}
          </button>
        )}
      </div>

      {delOpen && delPos && createPortal(
        <div ref={delListRef} className="xp-scope loc-menu" style={{
          position: 'fixed',
          top: delPos.top,
          left: delPos.left,
          width: delPos.width,
          zIndex: 1000,
          background: '#ece9d8',
        }}>
          <div className="max-h-40 overflow-y-auto">
            {filteredDels.map((d) => (
              <button key={d} type="button" onClick={() => { userInteractedRef.current = true; clearTimeout(debounceRef.current); onChange('delegation', d); setDelSearch(''); setDelOpen(false); setAutoDetected(false); }}
                className={`loc-item w-full text-left ${delegation === d ? 'loc-item-selected' : ''}`}>
                {d}
              </button>
            ))}
          </div>
        </div>,
        document.body
      )}
    </>
  );
};

export default LocationSelector;