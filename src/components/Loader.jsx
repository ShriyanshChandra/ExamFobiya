import React, { Component, Suspense } from 'react';
import './Loader.css';

const DotLottieReact = React.lazy(() =>
    import('@lottiefiles/dotlottie-react').then((mod) => ({ default: mod.DotLottieReact }))
);

const LOTTIE_SRC = "https://lottie.host/43c5aa27-827e-4082-aa72-36ddd55fb46e/12x7wMiu7V.lottie";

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
    return (
        <div className={`loader-wrap ${fullScreen ? 'loader-wrap--fullscreen' : ''}`}>
            <div className="loader-card">
                <div className="loader-orb" />
                <div className="loader-animation" style={{ width: size, height: size }}>
                    <LottieFallbackBoundary>
                        <Suspense fallback={<FallbackSpinner />}>
                            <DotLottieReact
                                src={LOTTIE_SRC}
                                loop
                                autoplay
                                style={{ width: '100%', height: '100%' }}
                            />
                        </Suspense>
                    </LottieFallbackBoundary>
                </div>
                {text && <p className="loader-title">{text}</p>}
                {caption && <p className="loader-caption">{caption}</p>}
            </div>
        </div>
    );
};

export default Loader;
