import React, { useState, useEffect, useCallback } from 'react';

export default function ImageHost() {
  const [images, setImages] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load images from persistent storage on mount
  useEffect(() => {
    const loadImages = async () => {
      try {
        const result = await window.storage.get('hosted-images');
        if (result && result.value) {
          setImages(JSON.parse(result.value));
        }
      } catch (e) {
        console.log('No existing images found');
      }
      setLoading(false);
    };
    loadImages();
  }, []);

  // Save images to persistent storage
  const saveImages = async (newImages) => {
    try {
      await window.storage.set('hosted-images', JSON.stringify(newImages));
    } catch (e) {
      console.error('Failed to save images:', e);
    }
  };

  const generateId = () => {
    return `img_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  };

  const handleFile = useCallback(async (file) => {
    if (!file || !file.type.startsWith('image/')) {
      alert('Please upload an image file');
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      alert('Image must be under 4MB');
      return;
    }

    setUploading(true);

    const reader = new FileReader();
    reader.onload = async (e) => {
      const newImage = {
        id: generateId(),
        name: file.name,
        data: e.target.result,
        type: file.type,
        size: file.size,
        uploadedAt: new Date().toISOString()
      };

      const newImages = [newImage, ...images];
      setImages(newImages);
      await saveImages(newImages);
      setUploading(false);
    };
    reader.readAsDataURL(file);
  }, [images]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files[0];
    handleFile(file);
  }, [handleFile]);

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragActive(true);
  };

  const handleDragLeave = () => {
    setDragActive(false);
  };

  const copyToClipboard = async (image) => {
    await navigator.clipboard.writeText(image.data);
    setCopiedId(image.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const deleteImage = async (id) => {
    const newImages = images.filter(img => img.id !== id);
    setImages(newImages);
    await saveImages(newImages);
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const formatDate = (iso) => {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.spinner}></div>
        <p style={styles.loadingText}>Loading your images...</p>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <div style={styles.logoContainer}>
          <div style={styles.logoIcon}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2"/>
              <circle cx="8.5" cy="8.5" r="1.5"/>
              <path d="M21 15l-5-5L5 21"/>
            </svg>
          </div>
          <div>
            <h1 style={styles.logo}>PixelVault</h1>
            <p style={styles.tagline}>Permanent image hosting • No expiry</p>
          </div>
        </div>
        <div style={styles.stats}>
          <span style={styles.statBadge}>{images.length} images hosted</span>
        </div>
      </header>

      <div
        style={{
          ...styles.dropzone,
          ...(dragActive ? styles.dropzoneActive : {}),
          ...(uploading ? styles.dropzoneUploading : {})
        }}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => document.getElementById('fileInput').click()}
      >
        <input
          id="fileInput"
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={(e) => handleFile(e.target.files[0])}
        />
        
        {uploading ? (
          <div style={styles.uploadingState}>
            <div style={styles.spinnerSmall}></div>
            <p style={styles.dropText}>Uploading...</p>
          </div>
        ) : (
          <>
            <div style={styles.uploadIcon}>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
                <polyline points="17 8 12 3 7 8"/>
                <line x1="12" y1="3" x2="12" y2="15"/>
              </svg>
            </div>
            <p style={styles.dropText}>Drop an image here or click to upload</p>
            <p style={styles.dropSubtext}>PNG, JPG, GIF, WebP • Max 4MB</p>
          </>
        )}
      </div>

      {images.length === 0 ? (
        <div style={styles.emptyState}>
          <div style={styles.emptyIcon}>
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
              <rect x="3" y="3" width="18" height="18" rx="2"/>
              <circle cx="8.5" cy="8.5" r="1.5"/>
              <path d="M21 15l-5-5L5 21"/>
            </svg>
          </div>
          <p style={styles.emptyText}>No images yet</p>
          <p style={styles.emptySubtext}>Upload your first image to get a permanent URL</p>
        </div>
      ) : (
        <div style={styles.gallery}>
          {images.map((image) => (
            <div key={image.id} style={styles.card}>
              <div style={styles.imageContainer}>
                <img src={image.data} alt={image.name} style={styles.image} />
              </div>
              <div style={styles.cardContent}>
                <p style={styles.imageName} title={image.name}>
                  {image.name.length > 25 ? image.name.substring(0, 25) + '...' : image.name}
                </p>
                <div style={styles.meta}>
                  <span>{formatSize(image.size)}</span>
                  <span>•</span>
                  <span>{formatDate(image.uploadedAt)}</span>
                </div>
                <div style={styles.actions}>
                  <button
                    style={{
                      ...styles.copyBtn,
                      ...(copiedId === image.id ? styles.copyBtnSuccess : {})
                    }}
                    onClick={() => copyToClipboard(image)}
                  >
                    {copiedId === image.id ? (
                      <>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="20 6 9 17 4 12"/>
                        </svg>
                        Copied!
                      </>
                    ) : (
                      <>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="9" y="9" width="13" height="13" rx="2"/>
                          <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
                        </svg>
                        Copy URL
                      </>
                    )}
                  </button>
                  <button
                    style={styles.deleteBtn}
                    onClick={() => deleteImage(image.id)}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="3 6 5 6 21 6"/>
                      <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <footer style={styles.footer}>
        <p>Images are stored in your browser's persistent storage • They won't expire</p>
      </footer>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');
        
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #0a0a0f 0%, #1a1a2e 50%, #0a0a0f 100%)',
    fontFamily: "'Space Grotesk', sans-serif",
    color: '#e0e0e0',
    padding: '24px',
  },
  loadingContainer: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #0a0a0f 0%, #1a1a2e 50%, #0a0a0f 100%)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: "'Space Grotesk', sans-serif",
  },
  spinner: {
    width: '40px',
    height: '40px',
    border: '3px solid rgba(99, 102, 241, 0.2)',
    borderTopColor: '#6366f1',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
  },
  spinnerSmall: {
    width: '24px',
    height: '24px',
    border: '2px solid rgba(99, 102, 241, 0.2)',
    borderTopColor: '#6366f1',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
  },
  loadingText: {
    marginTop: '16px',
    color: '#a0a0a0',
    fontSize: '14px',
  },
  header: {
    maxWidth: '1200px',
    margin: '0 auto 32px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '16px',
  },
  logoContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  logoIcon: {
    width: '48px',
    height: '48px',
    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
    borderRadius: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'white',
  },
  logo: {
    fontSize: '28px',
    fontWeight: '700',
    margin: 0,
    background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 50%, #ec4899 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    letterSpacing: '-0.5px',
  },
  tagline: {
    fontSize: '13px',
    color: '#6b7280',
    margin: 0,
  },
  stats: {
    display: 'flex',
    gap: '12px',
  },
  statBadge: {
    padding: '8px 16px',
    background: 'rgba(99, 102, 241, 0.15)',
    border: '1px solid rgba(99, 102, 241, 0.3)',
    borderRadius: '20px',
    fontSize: '13px',
    color: '#a5b4fc',
    fontWeight: '500',
  },
  dropzone: {
    maxWidth: '1200px',
    margin: '0 auto 40px',
    padding: '48px',
    border: '2px dashed rgba(99, 102, 241, 0.4)',
    borderRadius: '16px',
    textAlign: 'center',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    background: 'rgba(99, 102, 241, 0.05)',
  },
  dropzoneActive: {
    border: '2px dashed #6366f1',
    background: 'rgba(99, 102, 241, 0.15)',
    transform: 'scale(1.01)',
  },
  dropzoneUploading: {
    opacity: 0.7,
    pointerEvents: 'none',
  },
  uploadingState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '12px',
  },
  uploadIcon: {
    color: '#6366f1',
    marginBottom: '8px',
  },
  dropText: {
    fontSize: '18px',
    fontWeight: '500',
    color: '#e0e0e0',
    margin: '0 0 8px',
  },
  dropSubtext: {
    fontSize: '14px',
    color: '#6b7280',
    margin: 0,
  },
  emptyState: {
    maxWidth: '1200px',
    margin: '0 auto',
    textAlign: 'center',
    padding: '80px 20px',
  },
  emptyIcon: {
    color: '#3f3f46',
    marginBottom: '16px',
  },
  emptyText: {
    fontSize: '20px',
    fontWeight: '600',
    color: '#71717a',
    margin: '0 0 8px',
  },
  emptySubtext: {
    fontSize: '14px',
    color: '#52525b',
    margin: 0,
  },
  gallery: {
    maxWidth: '1200px',
    margin: '0 auto',
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: '20px',
  },
  card: {
    background: 'rgba(30, 30, 45, 0.8)',
    borderRadius: '12px',
    overflow: 'hidden',
    border: '1px solid rgba(99, 102, 241, 0.2)',
    transition: 'all 0.3s ease',
    animation: 'fadeIn 0.3s ease',
  },
  imageContainer: {
    width: '100%',
    height: '180px',
    overflow: 'hidden',
    background: 'rgba(0, 0, 0, 0.3)',
  },
  image: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    transition: 'transform 0.3s ease',
  },
  cardContent: {
    padding: '16px',
  },
  imageName: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#e0e0e0',
    margin: '0 0 8px',
    fontFamily: "'JetBrains Mono', monospace",
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  meta: {
    display: 'flex',
    gap: '8px',
    fontSize: '12px',
    color: '#6b7280',
    marginBottom: '12px',
  },
  actions: {
    display: 'flex',
    gap: '8px',
  },
  copyBtn: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    padding: '10px 16px',
    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
    border: 'none',
    borderRadius: '8px',
    color: 'white',
    fontSize: '13px',
    fontWeight: '500',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    fontFamily: "'Space Grotesk', sans-serif",
  },
  copyBtnSuccess: {
    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
  },
  deleteBtn: {
    padding: '10px 12px',
    background: 'rgba(239, 68, 68, 0.15)',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    borderRadius: '8px',
    color: '#f87171',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    maxWidth: '1200px',
    margin: '40px auto 0',
    textAlign: 'center',
    padding: '20px',
    borderTop: '1px solid rgba(99, 102, 241, 0.2)',
    fontSize: '13px',
    color: '#6b7280',
  },
};
