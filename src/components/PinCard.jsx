import { Link } from 'react-router-dom';

const PinCard = ({ pin, onLike, onFavorite, onAddToCart, isLiked, isFavorited }) => {
  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-900 overflow-hidden">
      <Link to={`/pins/${pin.id}`}>
        <div className="aspect-square bg-zinc-800 flex items-center justify-center text-zinc-600">
          {pin.image_url ? (
            <img src={pin.image_url} alt={pin.label} className="w-full h-full object-cover" />
          ) : (
            <span className="text-4xl">📌</span>
          )}
        </div>
      </Link>
      <div className="p-3">
        <Link to={`/pins/${pin.id}`}>
          <h3 className="text-white font-medium truncate">{pin.label}</h3>
        </Link>
        <p className="text-pink-400 font-bold mt-1">${Number(pin.price).toFixed(2)}</p>
        {onLike && (
          <button
            onClick={() => onLike(pin.id)}
            className={`mt-2 text-sm px-2 py-1 rounded ${isLiked ? 'bg-pink-600 text-white' : 'bg-zinc-800 text-zinc-400'}`}
          >
            {isLiked ? '❤️ Liked' : '🤍 Like'}
          </button>
        )}
        {onFavorite && (
          <button
            onClick={() => onFavorite(pin.id)}
            className={`mt-2 ml-1 text-sm px-2 py-1 rounded ${isFavorited ? 'bg-amber-600 text-white' : 'bg-zinc-800 text-zinc-400'}`}
          >
            {isFavorited ? '⭐ Saved' : '☆ Save'}
          </button>
        )}
        {onAddToCart && (
          <button
            onClick={() => onAddToCart(pin.id)}
            className="mt-2 ml-1 text-sm px-2 py-1 rounded bg-pink-600 text-white hover:bg-pink-500"
          >
            🛒 Add to Cart
          </button>
        )}
      </div>
    </div>
  );
};

export default PinCard;
