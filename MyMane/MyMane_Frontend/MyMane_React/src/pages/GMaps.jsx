import React, { useState, useEffect, useRef } from "react";
import { toast } from "react-toastify";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import MasterLayout from "../components/Layout/MasterLayout";
import ConfirmModal from "../Modal/ConfirmModal"
import "../styles/MasterLayout.css";
import "../styles/GMaps.css";
import { loadGoogleMaps } from "../constants/loadGoogleMaps";
import { useDraft } from "../context/DraftContext";
import { saveDraft, getDraft } from "../services/DraftService";

const GMaps = () => {
  const { propertyId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const { draftId, saveDraftId } = useDraft();
  const stateDraftId = location.state?.draftId;
  
  // FIX: Priority Swap
  const effectiveDraftId = stateDraftId || draftId;
  
  const isDraftMode = !propertyId || propertyId === "0";

  const [showSaveModal, setShowSaveModal] = useState(false);

  const [address, setAddress] = useState("");
  const [map, setMap] = useState(null);
  const [loading, setLoading] = useState(false);
  const [locationName, setLocationName] = useState("");
  const [isApiLoaded, setIsApiLoaded] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [propertyLocation, setPropertyLocation] = useState(null);
  
  const [fullDraftData, setFullDraftData] = useState({});

  const mapRef = useRef(null);
  const markerRef = useRef(null);

  const API_BASE_URL = "/api";

  // Scroll to top on mount
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  /* ---------------- Load Google Maps API ---------------- */
  useEffect(() => {
    loadGoogleMaps()
      .then(() => setIsApiLoaded(true))
      .catch(() => toast.error("Failed to load Google Maps"));
  }, []);

  /* ---------------- Geocode Address when Map Ready ---------------- */
  useEffect(() => {
    if (!map || !propertyLocation?.address || !window.google) return;
    if (selectedLocation) return;

    const geocoder = new window.google.maps.Geocoder();

    geocoder.geocode(
      { address: propertyLocation.address },
      (results, status) => {
        if (status === "OK" && results[0]) {
          const location = results[0].geometry.location;
          map.setCenter(location);
          map.setZoom(16);
          placeMarker(map, location, propertyLocation.address);
        } else {
          if (propertyLocation.fallbackAddress) {
             geocoder.geocode({ address: propertyLocation.fallbackAddress }, (res, stat) => {
                if (stat === "OK" && res[0]) {
                    const loc = res[0].geometry.location;
                    map.setCenter(loc);
                    map.setZoom(12);
                }
             });
          }
        }
      }
    );
  }, [map, propertyLocation]);

  /* ---------------- Load Property Location ---------------- */
  useEffect(() => {
    const fetchLocationData = async () => {
      setLoading(true);
      try {
        if (isDraftMode && effectiveDraftId) {
          if (stateDraftId && stateDraftId !== draftId) saveDraftId(stateDraftId);

          const draft = await getDraft(effectiveDraftId);
          if (draft) {
             // --- SECURITY FIX START ---
             const storedUser = localStorage.getItem("user") || localStorage.getItem("currentUser");
             let currentUserId = null;
             if (storedUser) {
                 try {
                     const parsed = JSON.parse(storedUser);
                     currentUserId = parsed.Id || parsed.id || parsed.user_Id || parsed.userId; 
                 } catch(e) {}
             }

             // Trust Navigation State
             const trustedOwnerId = location.state?.ownerId;
             const expectedOwnerId = trustedOwnerId || currentUserId;

             if (expectedOwnerId && draft.ownerId && String(draft.ownerId) !== String(expectedOwnerId)) {
                 console.warn("Draft ownership mismatch (Step 3).");
                 saveDraftId(null);
                 localStorage.removeItem("draftId");
                 localStorage.removeItem("draftOwnerId");
                 navigate("/post-property");
                 return;
             }
             // --- SECURITY FIX END ---

            if (draft.data) {
                setFullDraftData(draft.data);
                
                const getVal = (key) => {
                    const lowerKey = key.toLowerCase();
                    const foundKey = Object.keys(draft.data).find(k => k.toLowerCase() === lowerKey);
                    return foundKey ? draft.data[foundKey] : undefined;
                };

                const addr1 = getVal('addressLine1');
                const addr2 = getVal('addressLine2');
                const city = getVal('city');
                const state = getVal('state');
                const pin = getVal('pinCode');
                const country = getVal('country');

                const parts = [addr1, addr2, city, state, pin, country].filter(Boolean);
                const fullAddress = parts.join(", ");
                const fallbackParts = [city, state, country].filter(Boolean).join(", ");
                
                setPropertyLocation({ 
                    address: fullAddress, 
                    fallbackAddress: fallbackParts,
                    locationId: null 
                });
                
                setAddress(fullAddress);
                
                const locName = getVal('locationName');
                if(locName) setLocationName(locName);

                const lat = getVal('latitude');
                const lng = getVal('longitude');
                if (lat && lng) {
                    setSelectedLocation({ latitude: lat, longitude: lng });
                }
            }
          }
        } else if (!isDraftMode) {
             const res = await fetch(`${API_BASE_URL}/Properties/${propertyId}`);
             if (!res.ok) throw new Error("Property not found");
             const property = await res.json();
             const mapType = { 1: "HouseFlatDetails", 2: "ShopDetails", 3: "CommercialLandDetails", 4: "PgDetails" }[property.property_Type_Id];
             const detailRes = await fetch(`${API_BASE_URL}/${mapType}/${propertyId}`);
             const details = await detailRes.json();
             if (!details.location_Id) return;
             const locRes = await fetch(`${API_BASE_URL}/Locations/${details.location_Id}`);
             const loc = await locRes.json();
             const fullAddress = [loc.address_Line_1, loc.address_Line_2, loc.city, loc.state, loc.pin_Code, loc.country].filter(Boolean).join(", ");
             setPropertyLocation({ address: fullAddress, locationId: details.location_Id });
             setAddress(fullAddress);
        }
      } catch (err) {
        if (err.status === 403 || err.status === 404) {
            saveDraftId(null);
            localStorage.removeItem("draftId");
            localStorage.removeItem("draftOwnerId");
            navigate("/post-property");
            return;
        }
        toast.error("Unable to load location.");
      } finally {
        setLoading(false);
      }
    };
    fetchLocationData();
  }, [propertyId, effectiveDraftId, isDraftMode]);

  /* ---------------- Initialize Map ---------------- */
  useEffect(() => {
    if (!isApiLoaded || !mapRef.current) return;
    const defaultCenter = { lat: 20.5937, lng: 78.9629 };
    const mapInstance = new window.google.maps.Map(mapRef.current, {
      center: defaultCenter,
      zoom: 5,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
    });

    mapInstance.addListener("click", (e) => placeMarker(mapInstance, e.latLng));
    setMap(mapInstance);
  }, [isApiLoaded]);

  // Restore marker
  useEffect(() => {
      if (map && selectedLocation && !markerRef.current) {
          const latLng = new window.google.maps.LatLng(selectedLocation.latitude, selectedLocation.longitude);
          map.setCenter(latLng);
          map.setZoom(16);
          placeMarker(map, latLng, address); 
      }
  }, [map, selectedLocation]);

  /* ---------------- Marker Logic ---------------- */
  const placeMarker = (mapInstance, latLng, addr) => {
    if (markerRef.current) {
      markerRef.current.setMap(null);
    }

    const newMarker = new window.google.maps.Marker({
      map: mapInstance,
      position: latLng,
      draggable: true,
      animation: window.google.maps.Animation.DROP,
    });

    newMarker.addListener("dragend", () => {
      const pos = newMarker.getPosition();
      setSelectedLocation({ latitude: pos.lat(), longitude: pos.lng() });
    });

    markerRef.current = newMarker;
    setSelectedLocation({ latitude: latLng.lat(), longitude: latLng.lng() });
    
    if (addr) setAddress(addr);
  };

  /* ---------------- Save / Next Logic ---------------- */
  const handleSave = async () => {
    if (!selectedLocation) {
      toast.warn("Please select a location on the map.");
      return;
    }
    setLoading(true);
    try {
      if (isDraftMode) {
        const payload = {
          draftId: effectiveDraftId,
          currentStep: "3",
          data: {
            ...fullDraftData,
            locationName: locationName || "Property Location",
            latitude: selectedLocation.latitude,
            longitude: selectedLocation.longitude,
            fullMapAddress: address
          }
        };
        
        // Pass ownership explicitly
        const userId = localStorage.getItem("draftOwnerId"); 
        if (userId) payload.ownerId = Number(userId);

        const result = await saveDraft(payload);
        if (result && result.draftId) {
           saveDraftId(result.draftId);
           navigate(`/preferences`, { state: { draftId: result.draftId } });
        }
      } else {
         await fetch(`${API_BASE_URL}/GMaps`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            locationName: locationName || "Property Location",
            latitude: selectedLocation.latitude,
            longitude: selectedLocation.longitude,
            fullAddress: address,
            locationId: propertyLocation?.locationId || null,
          }),
        });
        navigate(`/preferences/${propertyId}`);
      }
    } catch (err) { 
        if (err.status === 403) {
          toast.error("Session conflict: You cannot edit this draft. Please start over.");
            saveDraftId(null);
            localStorage.removeItem("draftId");
            localStorage.removeItem("draftOwnerId");
            navigate("/post-property");
            return;
        }
        toast.error(err.message || "Failed to save location.");
    } 
    finally { setLoading(false); }
  };
  
  const performSaveDraft = async () => {
      if(isDraftMode && selectedLocation) {
        try {
            const payload = {
              draftId: effectiveDraftId,
              currentStep: "3",
              data: {
                ...fullDraftData,
                locationName: locationName || "Property Location",
                latitude: selectedLocation.latitude,
                longitude: selectedLocation.longitude,
                fullMapAddress: address
              }
            };
            // Pass ownership explicitly
            const userId = localStorage.getItem("draftOwnerId"); 
            if (userId) payload.ownerId = Number(userId);

            await saveDraft(payload);
            return true;
        } catch(e) { 
            if (e.status === 403) {
              toast.error("Session conflict.");
                saveDraftId(null);
                localStorage.removeItem("draftId");
                localStorage.removeItem("draftOwnerId");
                navigate("/post-property");
                return false;
            }
            toast.error(e.message || "Failed to save draft");
            return false;
        }
      } else {
          toast.warn("Please place a pin on the map to save.");
          return false;
      }
  };

  const onSaveConfirm = async () => {
    const success = await performSaveDraft();
    setShowSaveModal(false); 
    if (success) {
        navigate("/home");
    }
  };

  /* ---------------- UI ---------------- */
  return (
    <>
      <MasterLayout
        title="Pin Location"
        onBack={() => isDraftMode
          ? navigate("/addproperty", { state: { draftId: effectiveDraftId } })
          : navigate(-1)
        } 
        onSaveDraft={() => setShowSaveModal(true)}
        onNext={handleSave}
      >
        <div className="gmaps-container">
          <div className="card">
            <h3>Detected Property Location</h3>
            <p className="section-note">
              This address was retrieved from the property details. You may adjust the
              pin position directly on the map if required.
            </p>
          </div>

          <div className="map-wrapper">
              <div ref={mapRef} className="map-canvas" />
              {!selectedLocation && (
                  <div className="map-overlay-hint">
                    👇 Tap anywhere on the map to pin the exact location
                  </div>
              )}
          </div>

          {selectedLocation && (
              <div className="location-summary-card">
                  <div className="summary-header">
                      <span className="icon">📍</span>
                      <h4>Location Selected</h4>
                  </div>
                  
                  <div className="summary-body">
                      <div className="address-box">
                          <label>Detected Address</label>
                          <p>{address}</p>
                      </div>

                      <div className="coords-row">
                          <div className="coord-item">
                              <label>LAT</label>
                              <span>{selectedLocation.latitude.toFixed(6)}</span>
                          </div>
                          <div className="coord-item">
                              <label>LNG</label>
                              <span>{selectedLocation.longitude.toFixed(6)}</span>
                          </div>
                      </div>

                      <div className="input-group">
                          <label>Name this Location (Optional)</label>
                          <input
                              value={locationName}
                              onChange={(e) => setLocationName(e.target.value)}
                              placeholder="e.g. Main Entrance, Gate No 2"
                              className="clean-input"
                          />
                      </div>
                  </div>
              </div>
          )}
        </div>
      </MasterLayout>

      <ConfirmModal 
        open={showSaveModal}
        title="Save as Draft?"
        message="Your property will be saved in draft. You can continue by clicking on your user profile."
        onCancel={() => setShowSaveModal(false)}
        onConfirm={onSaveConfirm}
        confirmText="OK"
        confirmClass="primary"
      />
    </>
  );
};

export default GMaps;
