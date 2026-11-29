import React, { useState, useEffect } from 'react';

// Performance (feature Performance) : les images se décodent sans bloquer l'affichage, et celles qui sont hors de l'écran
// (tiroirs fermés, cartes cachées) ne sont chargées que quand elles deviennent visibles.
const SafeImage = ({ src, alt, className, onClick, loading = 'lazy' }) => {
    const [error, setError] = useState(false);
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setError(false);
    }, [src]);

    if (error || !src) {
        return (
            <div
                onClick={onClick}
                className={`${className} bg-stone-800 flex flex-col items-center justify-center border-2 border-stone-600 text-center p-2 overflow-hidden shadow-inner`}
            >
                <span className="text-2xl">📦</span>
                <span className="text-[10px] text-stone-400 uppercase tracking-widest mt-1">{alt}</span>
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={alt}
            className={className}
            loading={loading}
            decoding="async"
            onError={() => setError(true)}
            onClick={onClick}
        />
    );
};

export default SafeImage;
