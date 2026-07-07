import { useState, useRef, useEffect } from 'react';
import cities from '../assets/cities.json';

const governorates = cities.FR.Tunisie.governorates.map((g) => g.nom);

const getDelegations = (gov) => {
  const g = cities.FR.Tunisie.governorates.find((g) => g.nom === gov);
  return g ? g.delegations.map((d) => d.nom) : [];
};

const LocationSelector = ({ gouvernorat, delegation, onChange }) => {
  const [govSearch, setGovSearch] = useState('');
  const [delSearch, setDelSearch] = useState('');
  const [govOpen, setGovOpen] = useState(false);
  const [delOpen, setDelOpen] = useState(false);
  const govRef = useRef(null);
  const delRef = useRef(null);

  const filteredGovs = governorates.filter((g) =>
    !govSearch || g.toLowerCase().includes(govSearch.toLowerCase())
  );

  const delegations = gouvernorat ? getDelegations(gouvernorat) : [];
  const filteredDels = delegations.filter((d) =>
    !delSearch || d.toLowerCase().includes(delSearch.toLowerCase())
  );

  useEffect(() => {
    const handleClick = (e) => {
      if (govRef.current && !govRef.current.contains(e.target)) setGovOpen(false);
      if (delRef.current && !delRef.current.contains(e.target)) setDelOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <>
      <div ref={govRef} className="relative">
        <label className="block text-sm text-zinc-400 mb-1">Governorate</label>
        {govOpen ? (
          <>
            <input type="text" value={govSearch} onChange={(e) => setGovSearch(e.target.value)} autoFocus
              placeholder="Search governorates..." className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-pink-500" />
            <div className="absolute z-20 w-full mt-1 rounded border border-zinc-700 bg-zinc-950 max-h-40 overflow-y-auto">
              {filteredGovs.map((g) => (
                <button key={g} type="button" onClick={() => { onChange('gouvernorat', g); onChange('delegation', ''); setGovSearch(''); setGovOpen(false); }}
                  className={`w-full text-left px-3 py-2 text-sm hover:bg-zinc-800 ${gouvernorat === g ? 'text-pink-400' : 'text-white'}`}>
                  {g}
                </button>
              ))}
            </div>
          </>
        ) : gouvernorat ? (
          <button type="button" onClick={() => setGovOpen(true)}
            className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-left text-white hover:border-pink-500">
            {gouvernorat}
          </button>
        ) : (
          <input type="text" value={govSearch} onChange={(e) => { setGovSearch(e.target.value); setGovOpen(true); }}
            onFocus={() => setGovOpen(true)} placeholder="Search governorates..."
            className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-pink-500" />
        )}
      </div>

      <div ref={delRef} className="relative">
        <label className="block text-sm text-zinc-400 mb-1">Delegation</label>
        {!gouvernorat ? (
          <div className="w-full rounded border border-zinc-700 bg-zinc-800/50 px-3 py-2 text-sm text-zinc-600">
            Select a governorate first
          </div>
        ) : delOpen ? (
          <>
            <input type="text" value={delSearch} onChange={(e) => setDelSearch(e.target.value)} autoFocus
              placeholder="Search delegations..." className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-pink-500" />
            <div className="absolute z-20 w-full mt-1 rounded border border-zinc-700 bg-zinc-950 max-h-40 overflow-y-auto">
              {filteredDels.map((d) => (
                <button key={d} type="button" onClick={() => { onChange('delegation', d); setDelSearch(''); setDelOpen(false); }}
                  className={`w-full text-left px-3 py-2 text-sm hover:bg-zinc-800 ${delegation === d ? 'text-pink-400' : 'text-white'}`}>
                  {d}
                </button>
              ))}
            </div>
          </>
        ) : delegation ? (
          <button type="button" onClick={() => setDelOpen(true)}
            className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-left text-white hover:border-pink-500">
            {delegation}
          </button>
        ) : (
          <input type="text" value={delSearch} onChange={(e) => { setDelSearch(e.target.value); setDelOpen(true); }}
            onFocus={() => setDelOpen(true)} placeholder="Search delegations..."
            className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-pink-500" />
        )}
      </div>
    </>
  );
};

export default LocationSelector;