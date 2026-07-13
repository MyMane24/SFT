import React, { useState, useEffect, useRef } from "react";
import { toast } from "react-toastify";
import MasterLayout from "../components/Layout/MasterLayout";
import ConfirmModal from "../Modal/ConfirmModal";
import "../styles/AddPhotos.css";
import { useLocation, useNavigate } from "react-router-dom";
import { useDraft } from "../context/DraftContext";
import { saveDraft, getDraft, publishDraft } from "../services/DraftService";
import ManeLoader from "../Modal/ManeLoader"; 

const AddPhotos = ({ onClose }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const { draftId, saveDraftId, clearDraft } = useDraft();
  const stateDraftId = location.state?.draftId;
  
  // FIX: Priority Swap
  const effectiveDraftId = stateDraftId || draftId;
  
  const { entityType = "property", entityId = null } = location.state || {};
  const isDraftMode = !entityId && !!effectiveDraftId;

  const [activeTab, setActiveTab] = useState("image"); 
  const [mediaFiles, setMediaFiles] = useState([]);
  const [coverPhotoId, setCoverPhotoId] = useState(null);
  
  const [uploading, setUploading] = useState(false);
  const [loadingDraft, setLoadingDraft] = useState(false);
  const [fullDraftData, setFullDraftData] = useState(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [isPublished, setIsPublished] = useState(false);

  const API_BASE = "/api/Media";

  // --- Load Draft Logic ---
  useEffect(() => {
    if (isDraftMode && effectiveDraftId) {
      if (stateDraftId && stateDraftId !== draftId) saveDraftId(stateDraftId);
      
      setLoadingDraft(true);
      getDraft(effectiveDraftId)
        .then(draft => {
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

             const trustedOwnerId = location.state?.ownerId;
             const expectedOwnerId = trustedOwnerId || currentUserId;

             if (expectedOwnerId && draft.ownerId && String(draft.ownerId) !== String(expectedOwnerId)) {
                 console.warn("Draft ownership mismatch (Step 5).");
                 saveDraftId(null);
                 localStorage.removeItem("draftId");
                 localStorage.removeItem("draftOwnerId");
                 navigate("/post-property");
                 return;
             }
             // --- SECURITY FIX END ---

             if (draft.data) {
                setFullDraftData(draft.data);
             }
          }
        })
        .catch((err) => {
            console.error(err);
            if (err.status === 403 || err.status === 404) {
                saveDraftId(null);
                localStorage.removeItem("draftId");
                localStorage.removeItem("draftOwnerId");
                navigate("/post-property");
            }
        })
        .finally(() => setLoadingDraft(false));
    }
  }, [effectiveDraftId, isDraftMode]);

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    const maxTotal = 10;
    const remainingSlots = maxTotal - mediaFiles.length;
    if (remainingSlots <= 0) {
      toast.error("You can upload a maximum of 10 photos.");
      e.target.value = null;
      return;
    }
    if (files.length > remainingSlots) {
      toast.error(`You can add only ${remainingSlots} more photo${remainingSlots > 1 ? "s" : ""} (max 10 total).`);
    }
    const acceptedFiles = files.slice(0, remainingSlots);

    const newMedia = acceptedFiles.map((file) => ({
      id: URL.createObjectURL(file), 
      file,
      type: activeTab, 
      preview: URL.createObjectURL(file),
      progress: 0,
      uploaded: false,
    }));

    setMediaFiles((prev) => {
      const updatedList = [...prev, ...newMedia];
      if (activeTab === "image" && !coverPhotoId && newMedia.length > 0) {
        setCoverPhotoId(newMedia[0].id);
      }
      return updatedList;
    });
    e.target.value = null;
  };

  const handleDelete = (id) => {
    setMediaFiles((prev) => prev.filter((f) => f.id !== id));
    if (coverPhotoId === id) setCoverPhotoId(null); 
  };

  const handleSetCover = (id) => {
    setCoverPhotoId(id);
  };

  const triggerFileInput = () => {
    if (fileInputRef.current) fileInputRef.current.click();
  };

  const getAcceptType = () => {
    switch (activeTab) {
      case "image": return "image/*";
      case "video": return "video/*";
      case "virtualtour": return ".zip,.rar,video/*"; 
      default: return "*";
    }
  };

  const uploadFile = async (media, targetEntityId) => {
    return new Promise((resolve, reject) => {
      const formData = new FormData();
      formData.append("file", media.file);
      formData.append("mediaType", media.type);
      if (media.id === coverPhotoId) formData.append("isPrimary", "true");

      if (entityType === "property" || isDraftMode) {
        formData.append("propertyId", targetEntityId);
      } else {
        formData.append("blogId", targetEntityId);
      }

      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${API_BASE}/upload`, true);
      xhr.withCredentials = true;
      xhr.responseType = "json";
      xhr.timeout = 120000;

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const progress = Math.round((event.loaded / event.total) * 100);
          setMediaFiles((prev) =>
            prev.map((m) => m.id === media.id ? { ...m, progress } : m)
          );
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          setMediaFiles((prev) =>
            prev.map((m) => m.id === media.id ? { ...m, uploaded: true, progress: 100 } : m)
          );
          resolve();
        } else {
          const serverMessage = xhr.response?.message || xhr.responseText || xhr.statusText || "Upload failed.";
          reject({ message: serverMessage, status: xhr.status });
        }
      };

      xhr.onerror = () => reject({ message: "Network error. Please check the backend connection or upload limits." });
      xhr.ontimeout = () => reject({ message: "Upload timed out. Please try again." });
      xhr.send(formData);
    });
  };

  // --- Updated Handle Next ---
  const handleNext = async () => {
    if (mediaFiles.length < 4) {
      toast.error("Please upload at least 4 photos.");
      return;
    }
    if (mediaFiles.length > 10) {
      toast.error("You can upload a maximum of 10 photos.");
      return;
    }

    setUploading(true);
    let targetId = entityId;

    const safetyTimer = setTimeout(() => {
      setIsPublished(true);
      setUploading(false);
    }, 60000);

    try {
      if (isDraftMode) {
        if (!fullDraftData) throw new Error("Draft data missing.");
        
        const payload = { 
            draftId: effectiveDraftId,
            currentStep: "5", 
            data: fullDraftData 
        };
        // Pass ownership explicitly
        const userId = localStorage.getItem("draftOwnerId"); 
        if (userId) payload.ownerId = Number(userId);

        await saveDraft(payload);

        const publishRes = await publishDraft(effectiveDraftId);
        if (!publishRes || !publishRes.propertyId) throw new Error("Publishing failed.");
        targetId = publishRes.propertyId;
        clearDraft();
      }

      if (!targetId) throw new Error("No Target ID found.");

      await Promise.all(
        mediaFiles.map(media =>
          media.uploaded ? Promise.resolve() : uploadFile(media, targetId)
        )
      );

      setIsPublished(true); 

    } catch (err) {
      console.error(err);
      if (err.status === 403) {
          toast.error("Session conflict: You cannot publish this draft. Please restart.");
          clearDraft();
          localStorage.removeItem("draftId");
          localStorage.removeItem("draftOwnerId");
          navigate("/post-property");
          return;
      }
      if (err.status === 413) {
          toast.error(err.message || "Property size is too large");
          return;
      }
      toast.error(err.message || "Error: Unknown error");
    } finally {
      clearTimeout(safetyTimer);
      setUploading(false);
    }
  };

  const handleSaveAndExit = async () => {
    if (isDraftMode && effectiveDraftId && fullDraftData) {
        try {
            const payload = {
                draftId: effectiveDraftId,
                currentStep: "5", 
                data: fullDraftData 
            };
            const userId = localStorage.getItem("draftOwnerId"); 
            if (userId) payload.ownerId = Number(userId);

            await saveDraft(payload);
            toast.success("Property saved as Draft.");
        } catch (e) {
          if (e.status === 403) {
              toast.error("Session conflict. Draft discarded.");
              clearDraft();
              localStorage.removeItem("draftId");
              localStorage.removeItem("draftOwnerId");
              navigate("/post-property");
              return;
          }
          if (e.status === 413) {
              toast.error(e.message || "Property size is too large");
              return;
          }
          console.error("Save failed", e);
          toast.error(e.message || "Failed to save draft.");
        }
    }
    setShowCancelModal(false);
    navigate(-1);
  };

  const handleDiscardAndExit = () => {
    clearDraft(); 
    setShowCancelModal(false);
    navigate(-1);
  };

  const handleFinish = () => {
    navigate("/home");
  };

  return (
    <>
      <MasterLayout
        title="Upload Media"
        onBack={() => isDraftMode
          ? navigate("/preferences", { state: { draftId: effectiveDraftId, entityType } })
          : navigate(-1)
        } 
        onCancelSession={() => setShowCancelModal(true)}
        onNext={handleNext}
        nextLabel="Publish Property"
      >
        <div className="add-photos-container">
          <div className="media-tabs">
            <button className={`tab-btn ${activeTab === 'image' ? 'active' : ''}`} onClick={() => setActiveTab('image')}>📸 Photos</button>
            <button className={`tab-btn ${activeTab === 'video' ? 'active' : ''}`} onClick={() => setActiveTab('video')}>🎥 Videos</button>
            <button className={`tab-btn ${activeTab === 'virtualtour' ? 'active' : ''}`} onClick={() => setActiveTab('virtualtour')}>🧭 Virtual Tour</button>
          </div>

          <div className="upload-area" onClick={triggerFileInput}>
            <div className="upload-icon">☁️</div>
            <p>Click here to upload <strong>{activeTab === 'image' ? 'Photos' : activeTab === 'video' ? 'Videos' : '360° Files'}</strong></p>
            <span className="sub-text">Supported: {getAcceptType()}</span>
            <input ref={fileInputRef} type="file" accept={getAcceptType()} multiple hidden onChange={handleFileChange} />
          </div>

          {activeTab === "image" && (
            <div className="upload-note" role="note">
              Note: Please upload at least 4 photos of the property.
            </div>
          )}

          <div className="media-grid">
            {mediaFiles.map((media) => (
              <div key={media.id} className={`media-card ${coverPhotoId === media.id ? 'is-cover' : ''}`}>
                <div className="media-preview">
                  {media.type === 'image' ? <img src={media.preview} alt="upload" /> : media.type === 'video' ? <video src={media.preview} /> : <div className="file-placeholder">360° File</div>}
                </div>
                {coverPhotoId === media.id && <div className="cover-badge">★ Cover Photo</div>}
                {media.type === 'image' && coverPhotoId !== media.id && <button className="set-cover-btn" onClick={() => handleSetCover(media.id)} disabled={uploading}>Set Cover</button>}
                <button className="delete-btn" onClick={() => handleDelete(media.id)} disabled={uploading}>✕</button>
                {uploading && <div className="progress-bar-container"><div className="progress-fill" style={{ width: `${media.progress}%` }}></div></div>}
              </div>
            ))}
          </div>

          {uploading && (
            <div className="publish-overlay">
              <div className="publish-content">
                <ManeLoader />
                <h3 className="publish-text">Publishing your property...</h3>
                <p className="publish-subtext">Please do not close this window</p>
              </div>
            </div>
          )}

          {isPublished && (
            <div className="publish-overlay success-mode">
              <div className="success-card">
                <div className="success-icon-wrapper">
                    <svg className="checkmark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 52">
                        <circle className="checkmark-circle" cx="26" cy="26" r="25" fill="none"/>
                        <path className="checkmark-check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8"/>
                    </svg>
                </div>
                <h2>Submitted Successfully!</h2>
                <div className="status-box">
                    <span className="status-label">Status:</span>
                    <span className="status-value pending">Pending Approval</span>
                </div>
                <p className="success-message">
                    Your property has been submitted to our admin team. 
                    It will be visible to everyone once approved.
                </p>
                <p className="success-note">
                    You can track the status in your <strong>User Profile</strong>.
                </p>
                <button className="finish-btn" onClick={handleFinish}>Go to Home</button>
              </div>
            </div>
          )}

        </div>
      </MasterLayout>

      <ConfirmModal 
        open={showCancelModal}
        title="Cancel Posting?"
        message="Do you want to save your progress as a draft or discard the entire property details?"
        onCancel={handleDiscardAndExit}
        cancelText="Discard"
        onConfirm={handleSaveAndExit}
        confirmText="Save Draft"
        confirmClass="primary"
      />
    </>
  );
};

export default AddPhotos;
