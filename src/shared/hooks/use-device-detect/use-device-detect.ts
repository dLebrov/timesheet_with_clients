import { useEffect, useState } from 'react';

const MOBILE_MEDIA_QUERY = '(max-width: 768px)';

const getIsMobile = () => {
  if (typeof window === 'undefined') return false;
  if (typeof window.matchMedia !== 'function') return window.innerWidth <= 768;

  return window.matchMedia(MOBILE_MEDIA_QUERY).matches;
};

export const useDeviceDetect = () => {
  const [isMobile, setMobile] = useState(getIsMobile);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') {
      const handleResize = () => setMobile(window.innerWidth <= 768);

      window.addEventListener('resize', handleResize);

      return () => window.removeEventListener('resize', handleResize);
    }

    const mediaQuery = window.matchMedia(MOBILE_MEDIA_QUERY);
    const handleChange = (event: MediaQueryListEvent) => setMobile(event.matches);

    setMobile(mediaQuery.matches);

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleChange);

      return () => mediaQuery.removeEventListener('change', handleChange);
    }

    mediaQuery.addListener(handleChange);

    return () => mediaQuery.removeListener(handleChange);
  }, []);

  return { isMobile };
};
