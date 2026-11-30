import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useAudio } from '../context/AudioContext';

export const XPToast = ({ title = "Notification", message, onClose, duration = 4000, variant = 'success' }) => {
  const isError = variant === 'error';
  const { play } = useAudio();

  useEffect(() => {
    play('notify');
  }, [play]);

  // Keep the latest onClose in a ref: parents pass a fresh inline arrow every
  // render, and if that identity went into the effect deps the timer would be
  // torn down + rescheduled on EVERY parent render, so the toast could never
  // auto-close. The ref keeps the timer independent of re-renders — refreshes
  // after the effect (not during render, per the react-hooks rules).
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (duration) {
      const timer = setTimeout(() => {
        onCloseRef.current();
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [duration]);

  return createPortal(
    <div className="xp-scope fixed bottom-10 right-2 z-50">
      <div
        className={`relative w-80 rounded-sm p-3 shadow-md text-black ${
          isError
            ? 'bg-[#fff1f0] border border-[#c00]'
            : 'bg-[#ffffe1] border border-black'
        }`}
        style={{ fontFamily: 'Tahoma, sans-serif' }}
      >
        <div className="title-bar-controls absolute top-1.5 right-1.5">
          <button
            aria-label="Close"
            onClick={onClose}
            style={{ minWidth: '14px', minHeight: '14px', width: '14px', height: '14px' }}
          />
        </div>

        <div className="flex items-center gap-2 mb-1 pr-5">
          <span className="text-sm shrink-0">{isError ? '❌' : '💡'}</span>
          <h4 className={`text-xs font-bold m-0 leading-tight ${isError ? 'text-red-700' : 'text-black'}`}>
            {title}
          </h4>
        </div>

        <p className="text-xs text-gray-800 m-0 pl-6 pr-2 leading-normal break-words">
          {message}
        </p>

        <div
          className={`absolute -bottom-2 right-6 w-0 h-0 border-l-[8px] border-l-transparent border-r-[8px] border-r-transparent border-t-[8px] ${
            isError ? 'border-t-[#c00]' : 'border-t-black'
          }`}
        />
        <div
          className={`absolute -bottom-[6px] right-6 w-0 h-0 border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-t-[7px] ${
            isError ? 'border-t-[#fff1f0]' : 'border-t-[#ffffe1]'
          }`}
        />
      </div>
    </div>,
    document.body
  );
};

export default XPToast;
