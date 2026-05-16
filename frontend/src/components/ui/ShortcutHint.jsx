import React from 'react';

const ShortcutHint = ({ hint, position = 'top-right' }) => {
    const positionClasses = {
        'top-right': 'top-0 right-0 transform translate-x-1/2 -translate-y-1/2',
        'top-left': 'top-0 left-0 transform -translate-x-1/2 -translate-y-1/2',
        'bottom-right': 'bottom-0 right-0 transform translate-x-1/2 translate-y-1/2',
        'bottom-left': 'bottom-0 left-0 transform -translate-x-1/2 translate-y-1/2',
    };

    return (
        <div className={`absolute ${positionClasses[position]} px-1.5 py-0.5 bg-slate-200 text-slate-600 rounded-full text-[10px] font-semibold border border-slate-300 z-10 pointer-events-none`}>
            {hint}
        </div>
    );
};

export default ShortcutHint; 