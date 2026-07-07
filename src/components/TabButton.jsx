import { Link } from 'react-router-dom';
import tabImg from '../assets/tab.png';
import tabPressedImg from '../assets/tab pressed.png';

const TabButton = ({ to, onClick, children, badge, badgeColor = 'bg-pink-600', active }) => {
  const cls = "relative inline-block select-none";

  const linkTo = onClick ? '#' : to;

  const handleClick = (e) => {
    if (onClick) {
      e.preventDefault();
      onClick(e);
    }
  };

  return (
    <Link to={linkTo} onClick={handleClick} className={cls}>
      <img 
        src={active ? tabPressedImg : tabImg} 
        alt="tab background" 
        className="w-full h-auto block" 
      />
      <span className="absolute inset-0 flex items-center justify-center text-white text-xs font-medium px-4 pb-0.5">
        {children}
      </span>
      {badge > 0 && (
        <span className={`absolute -top-1.5 -right-2 flex h-5 w-5 items-center justify-center rounded-full ${badgeColor} text-[10px] font-bold text-white z-10 shadow-sm`}>
          {badge > 9 ? '9+' : badge}
        </span>
      )}
    </Link>
  );
};

export default TabButton;
