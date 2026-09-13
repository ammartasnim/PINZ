import infoIcon from '../assets/Information.png';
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
        <div className="window" style={{ width: '36rem' }}>
          <div className="title-bar">
            <div className="title-bar-text flex items-center gap-1">
              <img src={infoIcon} alt="About" className="h-4 w-4" />
              About PINZ
            </div>
            <div className="title-bar-controls">
              <button aria-label="Minimize" onClick={() => goBackSafe(navigate)} />
              <button aria-label="Maximize" />
              <button aria-label="Close" data-window-close onClick={() => goBackSafe(navigate)} />
            </div>
          </div>

          <div className="window-body">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '4px',
                background: '#f5f5f5',
                border: '1px solid #d4d0c8',
                borderRadius: '2px',
              }}
            >
              <img src={infoIcon} alt="" className="w-12 h-12 shrink-0" />
              <div>
                <h1
                  className="text-sm font-bold m-0 mb-1"
                  style={{ color: '#000000' }}
                >
                  PINZ
                </h1>
                <p
                  className="m-0 text-xs leading-normal"
                  style={{ color: '#000000', fontFamily: "Tahoma, 'Segoe UI', sans-serif" }}
                >
                  PINZ is a store for collectible enamel pins — browse, save, and order
                  your favorites.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default About;
