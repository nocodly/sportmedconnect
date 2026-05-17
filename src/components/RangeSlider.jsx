import React, { useState, useRef, useCallback, useEffect } from 'react';

const RangeSlider = ({ min = 0, max = 10000, step = 50, value = [0, 10000], onChange }) => {
  const trackRef = useRef(null);
  const [dragging, setDragging] = useState(null); // 'min' or 'max' or null

  const getValFromX = useCallback((clientX) => {
    if (!trackRef.current) return 0;
    const rect = trackRef.current.getBoundingClientRect();
    let percent = (clientX - rect.left) / rect.width;
    percent = Math.max(0, Math.min(1, percent));
    let val = min + percent * (max - min);
    return Math.round(val / step) * step;
  }, [min, max, step]);

  const handleTrackPointerDown = (e) => {
    e.preventDefault(); // prevent text selection
    const val = getValFromX(e.clientX);
    const distToMin = Math.abs(val - value[0]);
    const distToMax = Math.abs(val - value[1]);
    
    if (distToMin <= distToMax) {
      onChange([Math.min(val, value[1]), value[1]]);
      setDragging('min');
    } else {
      onChange([value[0], Math.max(val, value[0])]);
      setDragging('max');
    }
  };

  const handleHandlePointerDown = (e, type) => {
    e.stopPropagation();
    e.preventDefault(); // prevent text selection
    setDragging(type);
  };

  useEffect(() => {
    if (!dragging) return;

    const handlePointerMove = (e) => {
      // Prevent scrolling while dragging on touch devices
      if (e.cancelable) e.preventDefault(); 
      
      const val = getValFromX(e.clientX);
      
      if (dragging === 'min') {
        // Ensure min handle doesn't cross max handle
        onChange([Math.min(val, value[1]), value[1]]);
      } else {
        // Ensure max handle doesn't cross min handle
        onChange([value[0], Math.max(val, value[0])]);
      }
    };

    const handlePointerUp = () => setDragging(null);

    // Using pointer events for universal mouse/touch support
    window.addEventListener('pointermove', handlePointerMove, { passive: false });
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    // Visual feedback on body
    document.body.style.cursor = 'grabbing';
    document.body.style.userSelect = 'none';

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [dragging, getValFromX, onChange, value]);

  const minPercent = ((value[0] - min) / (max - min)) * 100;
  const maxPercent = ((value[1] - min) / (max - min)) * 100;

  return (
    <div className="w-full select-none touch-none py-6">
      <div 
        className="relative h-3 bg-slate-200 rounded-full cursor-pointer"
        ref={trackRef}
        onPointerDown={handleTrackPointerDown}
      >
        {/* Active Range Fill */}
        <div
          className="absolute top-0 bottom-0 bg-blue-600 rounded-full pointer-events-none transition-none"
          style={{ left: `${minPercent}%`, right: `${100 - maxPercent}%` }}
        />
        
        {/* Min Handle */}
        <div
          className={`absolute top-1/2 -mt-4 -ml-4 w-8 h-8 flex items-center justify-center z-10 
            ${dragging === 'min' ? 'cursor-grabbing scale-110' : 'cursor-grab hover:scale-110'}`}
          style={{ left: `${minPercent}%` }}
          onPointerDown={(e) => handleHandlePointerDown(e, 'min')}
        >
          <div className={`w-6 h-6 bg-white border-[3px] border-blue-600 rounded-full shadow-md transition-colors 
            ${dragging === 'min' ? 'bg-blue-50' : ''}`} 
          />
        </div>

        {/* Max Handle */}
        <div
          className={`absolute top-1/2 -mt-4 -ml-4 w-8 h-8 flex items-center justify-center z-20 
            ${dragging === 'max' ? 'cursor-grabbing scale-110' : 'cursor-grab hover:scale-110'}`}
          style={{ left: `${maxPercent}%` }}
          onPointerDown={(e) => handleHandlePointerDown(e, 'max')}
        >
          <div className={`w-6 h-6 bg-white border-[3px] border-blue-600 rounded-full shadow-md transition-colors 
            ${dragging === 'max' ? 'bg-blue-50' : ''}`} 
          />
        </div>
      </div>
    </div>
  );
};

export default RangeSlider;