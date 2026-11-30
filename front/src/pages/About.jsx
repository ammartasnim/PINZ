import infoIcon from '../assets/Information.png';
import logoIcon from '../../public/favicon.png'
import { useNavigate } from 'react-router-dom';
import { goBackSafe } from '../utils/navigation';

const About = () => {
  const navigate = useNavigate();
  return (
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
        <div className="window" style={{ width: '40rem' }}>
          <div className="title-bar">
            <div className="title-bar-text flex items-center gap-1">
              <img src={infoIcon} alt="About" className="h-4 w-4" />
              About Funkypinzz
            </div>
            <div className="title-bar-controls">
              <button aria-label="Minimize" onClick={() => goBackSafe(navigate)} />
              <button aria-label="Maximize" />
              <button aria-label="Close" data-window-close onClick={() => goBackSafe(navigate)} />
            </div>
          </div>

          <div className="window-body p-2">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <img src={logoIcon} alt="Funkypinzz logo" className="w-20 h-20 shrink-0" />
              <h1 className="text-lg font-bold m-0" style={{ color: '#ec4899' }}>
                Funkypinzz
              </h1>
            </div>

            <div style={{ marginTop: '8px' }}>
              <p className="m-0 text-xs leading-relaxed" style={{ color: '#000000', fontFamily: "Tahoma, 'Segoe UI', sans-serif" }}>
                Funkypinzz is a website I've built as a solo web development student to showcase and
                sell my pins in a stylized Windows XP website, as I'm very fond of this style.
              </p>
              <p
                className="m-0 text-xs leading-relaxed"
                style={{ color: '#000000', fontFamily: "Tahoma, 'Segoe UI', sans-serif", marginTop: '8px' }}
              >
                Funkypinzz is originally an Instagram page that I started in December of 2025. As my
                small business grew, I decided to build this website in the summer of 2026.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default About;
