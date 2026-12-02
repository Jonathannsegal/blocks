import { useEffect, useRef } from 'react';
import lottie from 'lottie-web';

// Keep the existing animation options and dimensions while using the renderer
// directly, without react-lottie's obsolete React peer dependency.
export default function Animation({ options, height = '100%', width = '100%', speed = 1 }) {
    const container = useRef(null);
    const animation = useRef(null);

    useEffect(() => {
        const instance = lottie.loadAnimation({
            ...options,
            container: container.current,
            renderer: options.renderer || 'svg',
            // Lottie mutates animation data; each mounted player needs its own copy.
            animationData: structuredClone(options.animationData),
        });
        animation.current = instance;
        return () => {
            animation.current = null;
            instance.destroy();
        };
    }, [options]);

    useEffect(() => {
        animation.current?.setSpeed(speed);
    }, [options, speed]);

    return <div ref={container} aria-hidden="true" style={{ height, width, overflow: 'hidden', margin: '0 auto' }} />;
}
