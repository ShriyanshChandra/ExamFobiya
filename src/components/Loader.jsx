import React, { Component, Suspense, useEffect, useState } from 'react';
import './Loader.css';

const DotLottieReact = React.lazy(() =>
    import('@lottiefiles/dotlottie-react').then((mod) => ({ default: mod.DotLottieReact }))
);

const LOTTIE_SRC = "/animations/book-loader.lottie";

const FallbackSpinner = () => (
    <div className="loader-fallback-ring" role="status" aria-label="Loading">
        <svg className="loader-ring-svg" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <circle className="loader-ring-track" cx="32" cy="32" r="26" strokeWidth="4" />
            <circle className="loader-ring-arc" cx="32" cy="32" r="26" strokeWidth="4" strokeLinecap="round" />
        </svg>
        <svg className="loader-book-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2 5a2 2 0 0 1 2-2h6a3 3 0 0 1 3 3v14a2.5 2.5 0 0 0-2.5-2.5H4a2 2 0 0 1-2-2V5z" />
            <path d="M22 5a2 2 0 0 0-2-2h-6a3 3 0 0 0-3 3v14a2.5 2.5 0 0 1 2.5-2.5H20a2 2 0 0 0 2-2V5z" />
        </svg>
    </div>
);

class LottieFallbackBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    render() {
        if (this.state.hasError) {
            return <FallbackSpinner />;
        }
        return this.props.children;
    }
}

const Loader = ({ text = "Loading...", size = 200, fullScreen = false, caption = "Preparing your next view" }) => {
    const [dotLottie, setDotLottie] = useState(null);
    const [loadFailed, setLoadFailed] = useState(false);

    useEffect(() => {
        if (!dotLottie || typeof dotLottie.addEventListener !== 'function') return undefined;
        const handleLoadError = () => setLoadFailed(true);
        dotLottie.addEventListener('loadError', handleLoadError);
        return () => {
            if (typeof dotLottie.removeEventListener === 'function') {
                dotLottie.removeEventListener('loadError', handleLoadError);
            }
        };
    }, [dotLottie]);

    return (
        <div className={`loader-wrap ${fullScreen ? 'loader-wrap--fullscreen' : ''}`}>
            <div className="loader-card">
                <div className="loader-orb" />
                <div className="loader-animation" style={{ width: size, height: size }}>
                    {loadFailed ? (
                        <FallbackSpinner />
                    ) : (
                        <LottieFallbackBoundary>
                            <Suspense fallback={<FallbackSpinner />}>
                                <DotLottieReact
                                    src={LOTTIE_SRC}
                                    loop
                                    autoplay
                                    dotLottieRefCallback={setDotLottie}
                                    style={{ width: '100%', height: '100%' }}
                                />
                            </Suspense>
                        </LottieFallbackBoundary>
                    )}
                </div>
                {text && <p className="loader-title">{text}</p>}
                {caption && <p className="loader-caption">{caption}</p>}
            </div>
        </div>
    );
};

export default Loader;
