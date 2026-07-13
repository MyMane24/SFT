import React, { useState, useEffect, useRef } from "react";
import "../../styles/AdminDashboard.css";

const BLOG_API = "/api/Blogs";
const BLOG_IMAGE_UPLOAD_API = `${BLOG_API}/upload-image`;

const fetchJson = async (url, options = {}) => {
  const merged = { credentials: "include", headers: { "Content-Type": "application/json" }, ...options };
  const res = await fetch(url, merged);
  if (res.status === 401 || res.status === 403) {
    const refreshRes = await fetch('/api/auth/refresh', { method: 'POST', credentials: 'include' });
    if (refreshRes.ok) {
      const retryRes = await fetch(url, merged);
      if (retryRes.status === 401 || retryRes.status === 403) {
        const err = new Error("Unauthorized");
        err.status = retryRes.status;
        throw err;
      }
      if (!retryRes.ok) {
        const text = await retryRes.text();
        throw new Error(text || retryRes.statusText);
      }
      if (retryRes.status === 204) return null;
      return retryRes.json();
    }
    const err = new Error("Unauthorized");
    err.status = res.status;
    throw err;
  }
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || res.statusText);
  }
  if (res.status === 204) return null;
  return res.json();
};

const formatIsoDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return date.toISOString().slice(0, 16);
};

const stripMarkdownMarkers = (value) => {
  if (!value) return "";
  return String(value)
    .replace(/^\s*#{1,6}\s+/gm, "")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/__(.*?)__/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/_(.*?)_/g, "$1")
    .trim();
};

const isUsableImageUrl = (value) => {
  if (!value) return false;
  try {
    const url = new URL(value, window.location.origin);
    if (url.hostname.includes("share.google")) return false;
    return true;
  } catch {
    return false;
  }
};

const getBlogField = (blog, ...keys) => {
  for (const key of keys) {
    if (blog?.[key] !== undefined && blog[key] !== null) return blog[key];
  }
  return "";
};

const getCurrentAdminUser = () => {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("adminUser");
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

const getAdminDisplayName = () => {
  const currentAdmin = getCurrentAdminUser();
  return (
    currentAdmin?.name ||
    currentAdmin?.Name ||
    currentAdmin?.fullName ||
    currentAdmin?.FullName ||
    [currentAdmin?.Firstname || currentAdmin?.firstname, currentAdmin?.Lastname || currentAdmin?.lastname]
      .filter(Boolean)
      .join(" ") ||
    ""
  );
};

const AdminBlogs = () => {
  const editorRef = useRef(null);
  const inlineImageInputRef = useRef(null);
  const savedSelectionRef = useRef(null);
  const selectedImageRef = useRef(null);
  const [activeView, setActiveView] = useState("add");
  const [editingBlogId, setEditingBlogId] = useState(null);
  const [contentMode, setContentMode] = useState("visual");
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState(getAdminDisplayName());
  const [heroImageFile, setHeroImageFile] = useState(null);
  const [existingHeroImageUrl, setExistingHeroImageUrl] = useState("");
  const [publishDate, setPublishDate] = useState(formatIsoDate(new Date()));
  const [contentHtml, setContentHtml] = useState("");
  const [blogs, setBlogs] = useState([]);
  const [status, setStatus] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadBlogs = async () => {
    try {
      const data = await fetchJson(BLOG_API, { method: "GET" });
      setBlogs(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to load blogs", err);
      setBlogs([]);
    }
  };

  useEffect(() => {
    loadBlogs();
  }, []);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setPublishDate(formatIsoDate(new Date()));
    }, 30000);

    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (contentMode === "visual" && editorRef.current && editorRef.current.innerHTML !== contentHtml) {
      editorRef.current.innerHTML = contentHtml;
      removeEditorImageChrome(editorRef.current);
      prepareEditorImages(editorRef.current);
    }
  }, [contentHtml, contentMode, activeView]);

  const uploadBlogImage = async (file) => {
    if (!file) return "";

    const formData = new FormData();
    formData.append("image", file);

    const res = await fetch(BLOG_IMAGE_UPLOAD_API, {
      method: "POST",
      credentials: "include",
      body: formData,
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || "Failed to upload image");
    }

    const data = await res.json();
    return data.url || "";
  };

  const removeEditorImageChrome = (root) => {
    root.querySelectorAll(".editor-image-controls").forEach((node) => {
      node.remove();
    });
    root.querySelectorAll(".selected-editor-image").forEach((node) => {
      node.classList.remove("selected-editor-image");
    });
    root.querySelectorAll(".selected-editor-figure").forEach((node) => {
      node.classList.remove("selected-editor-figure");
    });
  };

  const getCleanEditorHtml = () => {
    if (!editorRef.current) return "";
    const clone = editorRef.current.cloneNode(true);
    removeEditorImageChrome(clone);
    return clone.innerHTML;
  };

  const clearSelectedEditorImage = () => {
    if (!editorRef.current) return;
    removeEditorImageChrome(editorRef.current);
    selectedImageRef.current = null;
  };

  const prepareEditorImages = (root) => {
    root.querySelectorAll("img").forEach((image) => {
      image.setAttribute("draggable", "false");
      image.style.resize = "none";
    });
  };

  const syncEditorContent = () => {
    setContentHtml(getCleanEditorHtml());
  };

  const saveSelection = () => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || !editorRef.current) return;

    const range = selection.getRangeAt(0);
    if (editorRef.current.contains(range.commonAncestorContainer)) {
      savedSelectionRef.current = range.cloneRange();
    }
  };

  const restoreSelection = () => {
    const selection = window.getSelection();
    if (!selection || !editorRef.current) return;

    if (!savedSelectionRef.current || !editorRef.current.contains(savedSelectionRef.current.commonAncestorContainer)) {
      editorRef.current.focus();
      const range = document.createRange();
      range.selectNodeContents(editorRef.current);
      range.collapse(false);
      selection.removeAllRanges();
      selection.addRange(range);
      savedSelectionRef.current = range.cloneRange();
      return;
    }

    selection.removeAllRanges();
    selection.addRange(savedSelectionRef.current);
  };

  const runEditorCommand = (command, value = null) => {
    if (contentMode !== "visual") return;
    editorRef.current?.focus();
    restoreSelection();
    document.execCommand(command, false, value);
    syncEditorContent();
    saveSelection();
  };

  const applyBlockFormat = (format) => {
    runEditorCommand("formatBlock", format);
  };

  const applyInlineStyle = (styleMap) => {
    if (contentMode !== "visual") return;
    editorRef.current?.focus();
    restoreSelection();

    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;

    const range = selection.getRangeAt(0);
    if (range.collapsed || !editorRef.current?.contains(range.commonAncestorContainer)) return;

    const wrapper = document.createElement("span");
    Object.assign(wrapper.style, styleMap);

    try {
      wrapper.appendChild(range.extractContents());
      range.insertNode(wrapper);
      selection.removeAllRanges();
      const nextRange = document.createRange();
      nextRange.selectNodeContents(wrapper);
      selection.addRange(nextRange);
      savedSelectionRef.current = nextRange.cloneRange();
      syncEditorContent();
    } catch {
      document.execCommand("removeFormat", false, null);
    }
  };

  const applyFontSize = (size) => {
    if (!size) return;
    applyInlineStyle({ fontSize: size });
  };

  const applyTextColor = (color) => {
    runEditorCommand("foreColor", color);
  };

  const applyHighlightColor = (color) => {
    runEditorCommand("hiliteColor", color);
  };

  const addLink = () => {
    restoreSelection();
    const url = window.prompt("Enter link URL");
    if (!url) return;
    runEditorCommand("createLink", url);
  };

  const insertImageFigure = (imageUrl) => {
    if (!imageUrl) return;
    const figureHtml = `
      <figure class="blog-inline-image">
        <img src="${imageUrl}" alt="" draggable="false" />
        <figcaption>Write image caption here</figcaption>
      </figure>
      <p><br></p>
    `;
    runEditorCommand("insertHTML", figureHtml);
  };

  const addImageByUrl = () => {
    restoreSelection();
    const url = window.prompt("Enter image URL");
    if (!url) return;
    insertImageFigure(url);
  };

  const handleInlineImageUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      setStatus({ type: "success", text: "Uploading image..." });
      const imageUrl = await uploadBlogImage(file);
      restoreSelection();
      insertImageFigure(imageUrl);
      setStatus(null);
    } catch (err) {
      setStatus({ type: "error", text: String(err.message || "Failed to upload image") });
    }
  };

  const openInlineImagePicker = (event) => {
    event.preventDefault();
    saveSelection();
    if (inlineImageInputRef.current) {
      inlineImageInputRef.current.value = "";
      inlineImageInputRef.current.click();
    }
  };

  const clearFormatting = () => {
    runEditorCommand("removeFormat");
    applyBlockFormat("p");
  };

  const selectEditorImage = (image) => {
    clearSelectedEditorImage();
    selectedImageRef.current = image || null;

    if (image) {
      const figure = image.closest("figure");
      image.classList.add("selected-editor-image");
      figure?.classList.add("selected-editor-figure");
    }
  };

  const handleEditorClick = (event) => {
    const image = event.target?.tagName === "IMG" ? event.target : null;
    selectEditorImage(image);
    saveSelection();
  };

  const handleEditorMouseDown = (event) => {
    const image = event.target?.tagName === "IMG" ? event.target : null;
    if (!image) return;

    event.preventDefault();
    selectEditorImage(image);
    editorRef.current?.focus();
  };

  const getSelectedImageFigure = () => selectedImageRef.current?.closest("figure");

  const deleteSelectedImage = () => {
    const image = selectedImageRef.current;
    if (!image || !editorRef.current?.contains(image)) return false;

    const figure = image.closest("figure");
    const nodeToRemove = figure || image;
    const spacer = document.createElement("p");
    spacer.innerHTML = "<br>";
    nodeToRemove.replaceWith(spacer);
    selectedImageRef.current = null;
    syncEditorContent();
    return true;
  };

  const handleEditorKeyDown = (event) => {
    if (event.key !== "Backspace" && event.key !== "Delete") return;
    if (!deleteSelectedImage()) return;

    event.preventDefault();
    event.stopPropagation();
  };

  const applySelectedImageSize = (width) => {
    const figure = getSelectedImageFigure();
    const image = selectedImageRef.current;
    if (!figure || !image) return;

    figure.style.width = width;
    figure.style.maxWidth = "100%";
    image.style.width = "100%";
    image.style.height = "auto";
    image.style.objectFit = "";
    syncEditorContent();
  };

  const applySelectedImageAlignment = (alignment) => {
    const figure = getSelectedImageFigure();
    if (!figure) return;

    figure.style.display = "block";
    figure.style.float = "none";

    if (alignment === "left") {
      figure.style.marginLeft = "0";
      figure.style.marginRight = "auto";
    } else if (alignment === "right") {
      figure.style.marginLeft = "auto";
      figure.style.marginRight = "0";
    } else {
      figure.style.marginLeft = "auto";
      figure.style.marginRight = "auto";
    }

    syncEditorContent();
  };

  const insertDivider = () => {
    runEditorCommand("insertHTML", "<hr><p><br></p>");
  };

  const getWordCount = () => {
    const text = contentMode === "visual" ? editorRef.current?.innerText || "" : contentHtml.replace(/<[^>]*>/g, " ");
    return text.trim() ? text.trim().split(/\s+/).length : 0;
  };

  const resetForm = () => {
    clearSelectedEditorImage();
    setEditingBlogId(null);
    setTitle("");
    setAuthor(getAdminDisplayName());
    setHeroImageFile(null);
    setExistingHeroImageUrl("");
    setContentHtml("");
    setContentMode("visual");
    setPublishDate(formatIsoDate(new Date()));
  };

  const handleEdit = (blog) => {
    const id = getBlogField(blog, "id", "Id");
    const postDate = getBlogField(blog, "post_Date", "Post_Date", "publish_Date", "Publish_Date");

    setEditingBlogId(id);
    setTitle(getBlogField(blog, "title", "Title"));
    setAuthor(getBlogField(blog, "author_Name", "Author_Name", "author", "Author") || getAdminDisplayName());
    setHeroImageFile(null);
    setExistingHeroImageUrl(getBlogField(blog, "hero_Image_Url", "Hero_Image_Url") || "");
    setPublishDate(formatIsoDate(postDate || new Date()));
    setContentHtml(getBlogField(blog, "content", "Content"));
    setContentMode("visual");
    clearSelectedEditorImage();
    setStatus(null);
    setActiveView("add");
  };

  const handleDelete = async (blog) => {
    const id = getBlogField(blog, "id", "Id");
    const blogTitle = getBlogField(blog, "title", "Title");
    if (!id || !window.confirm(`Delete "${blogTitle}"?`)) return;

    try {
      await fetchJson(`${BLOG_API}/${id}`, { method: "DELETE" });
      setStatus({ type: "success", text: "Blog deleted successfully." });
      if (editingBlogId === id) resetForm();
      await loadBlogs();
    } catch (err) {
      setStatus({ type: "error", text: String(err.message || "Failed to delete blog") });
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const articleContent = contentMode === "visual" ? getCleanEditorHtml() : contentHtml;
    setContentHtml(articleContent);

    if (!articleContent.trim()) {
      setStatus({ type: "error", text: "Article content is required." });
      return;
    }

    setSaving(true);
    setStatus(null);

    const currentAdmin = getCurrentAdminUser();
    const authorId = currentAdmin?.Id ?? currentAdmin?.id ?? currentAdmin?.Id ?? currentAdmin?.id ?? null;

    try {
      setStatus({ type: "success", text: "Saving blog..." });
      const postDate = new Date().toISOString();

      const payload = {
        Title: stripMarkdownMarkers(title),
        Author_Name: author.trim(),
        Content: articleContent,
        Post_Date: postDate,
        Publish_Date: postDate,
        Author_Id: authorId,
      };

      if (heroImageFile) {
        const uploadedImageUrl = await uploadBlogImage(heroImageFile);
        if (uploadedImageUrl) {
          payload.Hero_Image_Url = uploadedImageUrl;
        }
      } else if (editingBlogId && existingHeroImageUrl) {
        payload.Hero_Image_Url = existingHeroImageUrl;
      }

      if (editingBlogId) {
        payload.Id = editingBlogId;
      }

      const requestUrl = editingBlogId ? `${BLOG_API}/${editingBlogId}` : BLOG_API;

      await fetchJson(requestUrl, {
        method: editingBlogId ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });

      setStatus({ type: "success", text: editingBlogId ? "Blog updated successfully." : "Blog created successfully." });
      resetForm();
      loadBlogs();
    } catch (err) {
      setStatus({ type: "error", text: String(err.message || "Failed to save blog") });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="section-content admin-blog-page">
      <div className="admin-section-header">
        <h2>Blog Content Management</h2>
      </div>

      <div className="admin-blog-tabs" aria-label="Blog management views">
        <button
          type="button"
          className={activeView === "add" ? "active" : ""}
          onClick={() => setActiveView("add")}
        >
          {editingBlogId ? "Edit Blog" : "Add Blog"}
        </button>
        <button
          type="button"
          className={activeView === "manage" ? "active" : ""}
          onClick={() => {
            setActiveView("manage");
            setStatus(null);
          }}
        >
          Manage Blogs
        </button>
      </div>

      {activeView === "add" ? (
        <form className="admin-blog-form" onSubmit={handleSubmit}>
          <div className="admin-blog-form-header">
            <h3>{editingBlogId ? `Edit Blog #${editingBlogId}` : "Add Blog"}</h3>
            {editingBlogId && (
              <button type="button" className="admin-secondary-btn" onClick={resetForm}>
                Cancel Edit
              </button>
            )}
          </div>

          <div className="form-row">
            <label htmlFor="blog-title">Title</label>
            <input
              id="blog-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-row">
            <label htmlFor="blog-author">Author</label>
            <input
              id="blog-author"
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Author name"
              required
            />
          </div>

          <div className="form-row">
            <label htmlFor="blog-image-file">Upload Hero Image</label>
            <input
              id="blog-image-file"
              type="file"
              accept="image/*"
              onChange={(e) => setHeroImageFile(e.target.files?.[0] || null)}
            />
          </div>

          <div className="form-row">
            <label htmlFor="blog-publish">Post Date</label>
            <input
              id="blog-publish"
              type="datetime-local"
              value={publishDate}
              readOnly
            />
          </div>

          <div className="form-row">
            <label htmlFor="blog-content">Article Content</label>
            <div className="admin-editor-mode-tabs">
              <button
                type="button"
                className={contentMode === "visual" ? "active" : ""}
                onClick={() => setContentMode("visual")}
              >
                Visual Editor
              </button>
              <button
                type="button"
                className={contentMode === "html" ? "active" : ""}
                onClick={() => {
                  syncEditorContent();
                  setContentMode("html");
                }}
              >
                HTML
              </button>
            </div>

            {contentMode === "visual" ? (
              <div className="admin-rich-editor">
                <div className="admin-editor-toolbar" aria-label="Article editor toolbar">
                  <div className="editor-tool-group wide">
                    <label htmlFor="blog-block-style">Style</label>
                    <select
                      id="blog-block-style"
                      onMouseDown={saveSelection}
                      onChange={(event) => {
                        applyBlockFormat(event.target.value);
                        event.target.value = "";
                      }}
                      defaultValue=""
                    >
                      <option value="" disabled>Choose</option>
                      <option value="h2">Main heading</option>
                      <option value="h3">Subheading</option>
                      <option value="p">Paragraph</option>
                      <option value="blockquote">Quote</option>
                    </select>
                  </div>
                  <div className="editor-tool-group wide">
                    <label htmlFor="blog-font-size">Font</label>
                    <select
                      id="blog-font-size"
                      onMouseDown={saveSelection}
                      onChange={(event) => {
                        applyFontSize(event.target.value);
                        event.target.value = "";
                      }}
                      defaultValue=""
                    >
                      <option value="" disabled>Size</option>
                      <option value="14px">Small</option>
                      <option value="16px">Normal</option>
                      <option value="18px">Large</option>
                      <option value="22px">Title</option>
                      <option value="28px">Heading</option>
                    </select>
                  </div>
                  <div className="editor-tool-group">
                    <button type="button" title="Undo" onMouseDown={saveSelection} onClick={() => runEditorCommand("undo")}>Undo</button>
                    <button type="button" title="Redo" onMouseDown={saveSelection} onClick={() => runEditorCommand("redo")}>Redo</button>
                  </div>
                  <div className="editor-tool-group">
                    <button type="button" title="Bold" onMouseDown={saveSelection} onClick={() => runEditorCommand("bold")}><strong>B</strong></button>
                    <button type="button" title="Italic" onMouseDown={saveSelection} onClick={() => runEditorCommand("italic")}><em>I</em></button>
                    <button type="button" title="Underline" onMouseDown={saveSelection} onClick={() => runEditorCommand("underline")}><u>U</u></button>
                    <button type="button" title="Text color" onMouseDown={saveSelection} onClick={() => applyTextColor("#F76A25")}>A</button>
                    <button type="button" title="Highlight" onMouseDown={saveSelection} onClick={() => applyHighlightColor("#fff1d8")}>HL</button>
                  </div>
                  <div className="editor-tool-group">
                    <button type="button" title="Align left" onMouseDown={saveSelection} onClick={() => runEditorCommand("justifyLeft")}>Left</button>
                    <button type="button" title="Align center" onMouseDown={saveSelection} onClick={() => runEditorCommand("justifyCenter")}>Center</button>
                    <button type="button" title="Align right" onMouseDown={saveSelection} onClick={() => runEditorCommand("justifyRight")}>Right</button>
                  </div>
                  <div className="editor-tool-group">
                    <button type="button" onMouseDown={saveSelection} onClick={() => runEditorCommand("insertUnorderedList")}>Bullets</button>
                    <button type="button" onMouseDown={saveSelection} onClick={() => runEditorCommand("insertOrderedList")}>Numbered</button>
                    <button type="button" onMouseDown={saveSelection} onClick={() => runEditorCommand("outdent")}>Outdent</button>
                    <button type="button" onMouseDown={saveSelection} onClick={() => runEditorCommand("indent")}>Indent</button>
                    <button type="button" onMouseDown={saveSelection} onClick={insertDivider}>Divider</button>
                  </div>
                  <div className="editor-tool-group">
                    <button type="button" onMouseDown={saveSelection} onClick={addLink}>Add Link</button>
                    <button type="button" onMouseDown={saveSelection} onClick={addImageByUrl}>Image URL</button>
                    <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={openInlineImagePicker}>Upload Image</button>
                  </div>
                  <div className="editor-tool-group wide">
                    <span>Image size</span>
                    <button type="button" onMouseDown={saveSelection} onClick={() => applySelectedImageSize("35%")}>Small</button>
                    <button type="button" onMouseDown={saveSelection} onClick={() => applySelectedImageSize("60%")}>Medium</button>
                    <button type="button" onMouseDown={saveSelection} onClick={() => applySelectedImageSize("100%")}>Large</button>
                  </div>
                  <div className="editor-tool-group wide">
                    <span>Image align</span>
                    <button type="button" onMouseDown={saveSelection} onClick={() => applySelectedImageAlignment("left")}>Left</button>
                    <button type="button" onMouseDown={saveSelection} onClick={() => applySelectedImageAlignment("center")}>Center</button>
                    <button type="button" onMouseDown={saveSelection} onClick={() => applySelectedImageAlignment("right")}>Right</button>
                  </div>
                  <div className="editor-tool-group">
                    <button type="button" onMouseDown={saveSelection} onClick={clearFormatting}>Clear</button>
                  </div>
                </div>
                <input
                  ref={inlineImageInputRef}
                  type="file"
                  accept="image/*"
                  className="admin-inline-image-input"
                  onChange={handleInlineImageUpload}
                />
                <div
                  id="blog-content"
                  ref={editorRef}
                  className="admin-editor-surface"
                  contentEditable
                  suppressContentEditableWarning
                  onInput={syncEditorContent}
                  onClick={handleEditorClick}
                  onMouseDown={handleEditorMouseDown}
                  onKeyDown={handleEditorKeyDown}
                  onBlur={() => {
                    syncEditorContent();
                    saveSelection();
                  }}
                  onKeyUp={saveSelection}
                  onMouseUp={saveSelection}
                  onFocus={saveSelection}
                  data-placeholder="Start writing your blog here..."
                />
                <div className="admin-editor-footer">
                  <span>{getWordCount()} words</span>
                  <span>Select an image, then use the image size and align buttons.</span>
                </div>
              </div>
            ) : (
              <textarea
                id="blog-content"
                rows={14}
                value={contentHtml}
                onChange={(e) => setContentHtml(e.target.value)}
                placeholder="Write or edit HTML content here."
                required
              />
            )}
          </div>

          <div className="form-actions">
            <button type="submit" className="admin-submit-btn" disabled={saving}>
              {saving ? "Saving..." : editingBlogId ? "Update Blog" : "Publish Blog"}
            </button>
            {status && (
              <span className={status.type === "error" ? "form-status-error" : "form-status-success"}>
                {status.text}
              </span>
            )}
          </div>
        </form>
      ) : (
        <div className="admin-blog-manage">
          <div className="admin-blog-form-header">
            <h3>Manage Existing Blogs</h3>
            {status && (
              <span className={status.type === "error" ? "form-status-error" : "form-status-success"}>
                {status.text}
              </span>
            )}
          </div>
          {blogs.length === 0 ? (
            <p>No published articles yet.</p>
          ) : (
            <div className="admin-blog-table-wrap">
              <table className="admin-blog-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Title</th>
                    <th>Post Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {blogs.map((blog) => {
                    const id = getBlogField(blog, "id", "Id");
                    const postDate = getBlogField(blog, "post_Date", "Post_Date", "publish_Date", "Publish_Date");

                    return (
                      <tr key={id}>
                        <td>#{id}</td>
                        <td>{getBlogField(blog, "title", "Title")}</td>
                        <td>{postDate ? new Date(postDate).toLocaleString() : "-"}</td>
                        <td>
                          <div className="admin-blog-actions">
                            <button type="button" className="admin-edit-btn" onClick={() => handleEdit(blog)}>
                              Edit
                            </button>
                            <button type="button" className="admin-delete-btn" onClick={() => handleDelete(blog)}>
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminBlogs;
