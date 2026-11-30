import { Link, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAudio } from '../context/AudioContext';

const NotFound = () => {
  const navigate = useNavigate();
  const { play } = useAudio();

  useEffect(() => {
    play('error');
  }, [play]);

  useEffect(() => {
    const handleKeyDown = () => navigate('/home');
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate]);

  return (
  <div className="flex flex-col min-h-screen select-none font-bsod" style={{ backgroundColor: '#001aff' }}>
    <div className="pt-12 px-14">
      <h1 
  // 1. Used inline-flex + items-center to help force vertical alignment
  // 2. Added 'leading-none' to kill the browser's uneven default line-height box
  // 3. Used manual micro-padding (pt-3 pb-1) to calibrate the pixel shift perfectly
  className="font-bsod bg-white inline-flex items-center px-3 pt-3 pb-1 text-5xl font-normal uppercase tracking-wide leading-none" 
  style={{ color: '#001aff' }}
>
  Error 404 - Page Not Found
</h1>
    </div>

    <div className="flex-1 flex items-start justify-center pt-18 px-14 pb-12">
      <div className="w-full text-left space-y-6">
        <p className="text-gray-200 text-xl leading-loose font-normal">
          A problem has been detected and this page has been shut down to prevent damage to your navigation flow.
          <br/>
          If this is the first time you've seen this Stop error screen, refresh your page. 
          <br/>
          If this screen appears again, follow these steps:
          <br/>
          1. Check that the URL typed in the address bar is valid.<br/>
          2. Scan for typos or accidental characters in the path.<br/>
          3. Press the link below to return safely back to the interface ledger.
        </p>

        <p className="text-gray-300 text-xl">
          Technical Information: *** STOP: 0x000000D1 (0x0000000C, 0x00000002, 0x00000000, 0xF73120AE)
        </p>

        <Link to="/home" className="text-white font-bold text-xl inline-block mt-10 hover:bg-white hover:text-[#001aff] px-2 transition-colors duration-150">
          Press any key or click here to return to Home _
        </Link>
      </div>
    </div>
  </div>
  );
};

export default NotFound;