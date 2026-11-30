import { Link } from 'react-router-dom';
import cartImg from '../assets/cart.png';
import favoritesImg from '../assets/Favorites.png';
import heartsImg from '../assets/Hearts.png';
import pinIcon from '../assets/pin_icon.png';
import assetUrl from '../lib/assetUrl';

const PinCard = ({ pin, onLike, onFavorite, onAddToCart, isLiked, isFavorited }) => {
  return (
    <div 
      className="window-body text-black flex flex-col h-full"
      style={{
        fontFamily: "Tahoma, 'Segoe UI', sans-serif",
        fontSize: '11px',
        padding: '4px',
      }}
    >
      <div>
        {/* Thumbnail area with classic XP sunken inset border */}
        <Link to={`/pins/${pin.id}`} className="block">
          <div 
            className="w-full aspect-square flex items-center justify-center bg-white overflow-hidden"
            style={{
              border: '2px solid',
              borderColor: '#7f9db9 #ffffff #ffffff #7f9db9',
              boxShadow: 'inset 1px 1px 0px #000000',
            }}
          >
            {pin.thumbnail ? (
              <img 
                src={assetUrl(pin.thumbnail)} 
                alt={pin.label} 
                className="xp-pin-thumb w-full h-full object-cover" 
              />
            ) : (
              <img src={pinIcon} alt={pin.label} className="w-8 h-8" />
            )}
          </div>
        </Link>

        {/* Details section */}
        <div className="pt-2 px-1">
          <Link to={`/pins/${pin.id}`} className="no-underline text-black hover:underline">
            <h3 className="m-0 font-normal text-xs truncate text-black" title={pin.label}>
              {pin.label}
            </h3>
          </Link>
          <p className="m-0 mt-1 font-bold text-xs text-black">
            {Number(pin.price).toFixed(2)} TND
          </p>
        </div>
      </div>

      {/* Button action container */}
      <div className="flex-1  flex items-center justify-center gap-1">
        {onLike && (
          <button
            type="button"
            onClick={() => onLike(pin)}
            className="text-black font-normal cursor-pointer inline-flex items-center gap-0.5"
            style={{
              padding: '1px 4px',
              fontSize: '9px',
              fontFamily: "Tahoma, 'Segoe UI', sans-serif",
              minWidth: 'unset',
            }}
          >
            <img src={heartsImg} alt="" className="h-1.5 w-1.5" />
            {isLiked ? 'Liked' : 'Like'}
          </button>
        )}

        {onFavorite && (
          <button
            type="button"
            onClick={() => onFavorite(pin)}
            className="text-black font-normal cursor-pointer inline-flex items-center gap-0.5"
            style={{
              padding: '1px 4px',
              fontSize: '9px',
              fontFamily: "Tahoma, 'Segoe UI', sans-serif",
              minWidth: 'unset',
            }}
          >
            <img src={favoritesImg} alt="" className="h-1.5 w-1.5" />
            {isFavorited ? 'Saved' : 'Save'}
          </button>
        )}

        {onAddToCart && (
          <button
            type="button"
            onClick={() => onAddToCart(pin)}
            className="text-black font-normal cursor-pointer inline-flex items-center gap-0.5"
            style={{
              padding: '1px 4px',
              fontSize: '9px',
              fontFamily: "Tahoma, 'Segoe UI', sans-serif",
              minWidth: 'unset',
            }}
          >
            <img src={cartImg} alt="" className="h-1.5 w-1.5" />
            Add
          </button>
        )}
      </div>
    </div>
  );
};

export default PinCard;