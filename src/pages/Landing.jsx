import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAudio } from '../context/AudioContext';
import startupBg from '../assets/startup background.jpg';
import offBtn1 from '../assets/off_btn1.png';
import offBtn2 from '../assets/off btn 2.png';
import offBtn3 from '../assets/off btn 3.png';
import titleImg from '../assets/windowsxp title w line.png';
import startupPfp from '../assets/startup pfp.png';

const Landing = () => {
  const { user, loading, logout } = useAuth();
  const { play } = useAudio();
  const navigate = useNavigate();
  const [clicked, setClicked] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [shuttingDown, setShuttingDown] = useState(false);
  const [showShutdownContent, setShowShutdownContent] = useState(false);
  const [knownAccounts, setKnownAccounts] = useState(() => {
    return JSON.parse(localStorage.getItem('pinz_known_accounts') || '[]');
  });

  const shutdownTimersRef = useRef([]);

  const removeAccount = (account) => {
    const next = knownAccounts.filter((a) => a !== account);
    setKnownAccounts(next);
    localStorage.setItem('pinz_known_accounts', JSON.stringify(next));
  };

  useEffect(() => {
    // A restored session (page reload / direct visit while logged in) should
    // land straight on the desktop. Logged-out visitors stay on the boot
    // screen — logout() clears the session BEFORE navigating to '/', so the
    // shutdown flow itself is never bounced back to /home.
    if (!loading && user) {
      navigate('/home', { replace: true });
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    return () => {
      shutdownTimersRef.current.forEach((t) => clearTimeout(t));
      shutdownTimersRef.current = [];
    };
  }, []);

  if (loading || user) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-black">
        <div className="text-zinc-500 text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <div
      className="relative h-screen w-screen flex items-center justify-center bg-cover bg-center"
      style={{ backgroundImage: `url(${startupBg})` }}
    >
      <div
        className="absolute flex items-center gap-3"
        style={{ left: '13.4%', bottom: '4%' }}
      >
        <button
          title="Turn off"
          onClick={() => {
            if (!shuttingDown) {
              setClicked(true);
              setShuttingDown(true);
              setShowShutdownContent(true);
              play('shutdown');
              logout();
              shutdownTimersRef.current.push(setTimeout(() => setShowShutdownContent(false), 3000));
              shutdownTimersRef.current.push(setTimeout(() => {
                setShuttingDown(false);
                setClicked(false);
              }, 5000));
            }
          }}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
        >
          <img
            src={clicked ? offBtn3 : hovered ? offBtn2 : offBtn1}
            alt=""
          />
        </button>
        <span
          className="text-white text-lg font-bold"
          style={{ fontFamily: "'Trebuchet MS', Trebuchet, sans-serif" }}
        >
          Turn off computer
        </span>
      </div>

      <span
        className="absolute text-white text-sm"
        style={{ right: '15%', bottom: '4%', fontFamily: "'Trebuchet MS', Trebuchet, sans-serif", maxWidth: '360px', lineHeight: '1.5' }}
      >
        After you log in, you can add or change accounts.
        Just go to the start menu and click logout.
      </span>
      <div className="-translate-x-1/4 -translate-y-6 flex flex-col items-end">
        <img src={titleImg} alt="" />
        <span
          className="text-white text-base font-bold -translate-y-40 -translate-x-4/5"
          style={{ fontFamily: "'Trebuchet MS', Trebuchet, sans-serif" }}
        >
          To begin, click your user name
        </span>
      </div>

      <div className={`absolute inset-0 z-50 bg-black flex items-center justify-center transition-opacity duration-1000 ${shuttingDown ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
        <div className={`flex items-center gap-3 transition-opacity duration-500 ${showShutdownContent ? 'opacity-100' : 'opacity-0'}`}>
          <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
          <span
            className="text-white text-lg"
            style={{ fontFamily: "'Trebuchet MS', Trebuchet, sans-serif" }}
          >
            Shutting down...
          </span>
        </div>
      </div>

      <div className="-translate-x-60 -translate-y-6 flex flex-col gap-2">
        <button
          onClick={() => navigate('/home')}
          className="flex items-center gap-3 hover:bg-white/10 rounded p-2 transition-colors"
        >
          <div className="relative w-12 h-12">
            <img src={startupPfp} alt="" className="w-12 h-12" />
            <span
              className="absolute text-white text-3xl font-bold drop-shadow-lg"
              style={{ fontFamily: "'Trebuchet MS', Trebuchet, sans-serif", left: '50%', top: '50%', transform: 'translate(-50%, -50%)', lineHeight: 1.1 }}
            >
              G
            </span>
          </div>
          <span
            className="text-white text-base font-bold"
            style={{ fontFamily: "'Trebuchet MS', Trebuchet, sans-serif" }}
          >
            Guest
          </span>
        </button>

        {knownAccounts.map((account) => (
          <div
            key={account}
            onClick={() => navigate(`/login?username=${encodeURIComponent(account)}`)}
            className="group relative flex items-center gap-3 hover:bg-white/10 rounded p-2 transition-colors cursor-pointer"
          >
            <div className="relative w-12 h-12">
              <img src={startupPfp} alt="" className="w-12 h-12" />
              <span
                className="absolute text-white text-3xl font-bold drop-shadow-lg"
                style={{ fontFamily: "'Trebuchet MS', Trebuchet, sans-serif", left: '50%', top: '50%', transform: 'translate(-50%, -50%)', lineHeight: 1.1 }}
              >
                {account.charAt(0).toUpperCase()}
              </span>
            </div>
            <span
              className="text-white text-base font-bold"
              style={{ fontFamily: "'Trebuchet MS', Trebuchet, sans-serif" }}
            >
              {account}
            </span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                removeAccount(account);
              }}
              className="w-4 h-4 flex items-center justify-center text-white/70 hover:text-white hover:bg-white/20 rounded opacity-0 group-hover:opacity-100 transition-opacity"
              title={`Remove ${account} from the list`}
              aria-label={`Remove ${account} from the list`}
            >
              ✕
            </button>
          </div>
        ))}

        <button
          onClick={() => navigate('/register')}
          className="flex items-center gap-3 hover:bg-white/10 rounded p-2 transition-colors"
        >
          <div className="relative w-12 h-12">
            <img src={startupPfp} alt="" className="w-12 h-12" />
            <span
              className="absolute text-white text-3xl font-bold drop-shadow-lg"
              style={{ fontFamily: "'Trebuchet MS', Trebuchet, sans-serif", left: '50%', top: '50%', transform: 'translate(-50%, -50%)', lineHeight: 1.1 }}
            >
              U
            </span>
          </div>
          <span
            className="text-white text-base font-bold"
            style={{ fontFamily: "'Trebuchet MS', Trebuchet, sans-serif" }}
          >
            New User
          </span>
        </button>
      </div>
    </div>
  );
};

export default Landing;
