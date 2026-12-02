import { useEffect, useState } from 'react';
import { useGeolocated } from 'react-geolocated';

// Bridge the supported hook API to the existing class-based map screens.
export function geolocated(options) {
    return function withGeolocation(Component) {
        function Geolocated(props) {
            const location = useGeolocated(options);
            const [mounted, setMounted] = useState(false);
            useEffect(() => setMounted(true), []);
            // Browser capability and permission state are unavailable during SSR.
            // Keep the server and initial client output identical.
            if (!mounted) return null;
            return <Component {...props} {...location} />;
        }
        Geolocated.displayName = `Geolocated(${Component.displayName || Component.name || 'Component'})`;
        return Geolocated;
    };
}
