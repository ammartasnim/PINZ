import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import indexingService from '../assets/Indexing Service.png';
import information from '../assets/Information.png';
import myComputer from '../assets/My Computer.png';
import heartsImg from '../assets/Internet Hearts.png';
import oeInbox from '../assets/OE Inbox.png';
import cartImg from '../assets/cart.png';
import windowsJournal from '../assets/Windows Journal.png';

const SidebarIcons = () => {
  const { user } = useAuth();
  const icons = [
    { src: information, label: 'About', to: '/about' },
    { src: oeInbox, label: 'Contact', to: '/contact' },
    { src: indexingService, label: 'Catalog', to: '/catalog' },
    { src: cartImg, label: 'Cart', to: '/cart' },
    ...(user
      ? [
          { src: myComputer, label: 'Profile', to: '/profile' },
          { src: heartsImg, label: 'Wishlist', to: '/favorites' },
          { src: windowsJournal, label: 'Orders', to: '/orders' },
        ]
      : []),
  ];

  return (
    <div className="fixed left-5 top-8 z-0 flex flex-col items-start gap-5">
      {icons.map((icon) => (
        <Link key={icon.to} to={icon.to} className="flex flex-col items-center gap-1">
          <img src={icon.src} alt={icon.label} className="w-12 h-12" />
          <span className="text-white" style={{ fontFamily: "Tahoma, 'Segoe UI', sans-serif" }}>
            {icon.label}
          </span>
        </Link>
      ))}
    </div>
  );
};

export default SidebarIcons;
