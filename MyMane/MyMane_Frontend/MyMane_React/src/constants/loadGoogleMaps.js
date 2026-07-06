let googleMapsPromise = null;

export const loadGoogleMaps = () => {
  if (window.google && window.google.maps) {
    return Promise.resolve(window.google);
  }

  if (!googleMapsPromise) {
    googleMapsPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src =
        "https://maps.googleapis.com/maps/api/js?key=AIzaSyCXKK_9pfkZRQraB7HvadoCk_lDbsRcHys&libraries=places";
      script.async = true;
      script.defer = true;

      script.onload = () => resolve(window.google);
      script.onerror = reject;

      document.head.appendChild(script);
    });
  }

  return googleMapsPromise;
};
