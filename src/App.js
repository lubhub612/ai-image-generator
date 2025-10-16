// App.js
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import './App.css';

// Debounce hook for performance
const useDebounce = (value, delay) => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
};

// Throttle hook for performance
const useThrottle = (value, limit) => {
  const [throttledValue, setThrottledValue] = useState(value);
  const lastRan = React.useRef(Date.now());

  useEffect(() => {
    const handler = setTimeout(() => {
      if (Date.now() - lastRan.current >= limit) {
        setThrottledValue(value);
        lastRan.current = Date.now();
      }
    }, limit - (Date.now() - lastRan.current));

    return () => {
      clearTimeout(handler);
    };
  }, [value, limit]);

  return throttledValue;
};

// Custom hook for localStorage with error handling
const useLocalStorage = (key, initialValue) => {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error(`Error reading localStorage key "${key}":`, error);
      return initialValue;
    }
  });

  const setValue = useCallback((value) => {
    try {
      setStoredValue(value);
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error(`Error setting localStorage key "${key}":`, error);
    }
  }, [key]);

  return [storedValue, setValue];
};

// Memoized components for performance
const SeedModeSelector = React.memo(({ seedMode, setSeedMode, generationParams }) => {
  const seedModes = useMemo(() => [
    { value: 'random', label: 'Random Seeds', description: 'Each image gets a completely different seed' },
    { value: 'fixed', label: 'Fixed Seed', description: 'All images use the same seed (identical results)' },
    { value: 'variation', label: 'Seed Variations', description: 'Base seed with controlled variations' }
  ], []);

  return (
    <div className="param-group full-width">
      <label className="param-label">
        Seed Mode
        <span className="param-info" title="Control how seeds are used for batch generation">ℹ️</span>
      </label>
      <div className="seed-mode-options">
        {seedModes.map(mode => (
          <label key={mode.value} className="seed-mode-option">
            <input
              type="radio"
              value={mode.value}
              checked={seedMode === mode.value}
              onChange={(e) => setSeedMode(e.target.value)}
            />
            <div className="seed-mode-content">
              <span className="seed-mode-label">{mode.label}</span>
              <span className="seed-mode-description">{mode.description}</span>
            </div>
          </label>
        ))}
      </div>
    </div>
  );
});

const ParameterSlider = React.memo(({ 
  label, 
  value, 
  onChange, 
  min, 
  max, 
  step = 1,
  info,
  labels 
}) => {
  const handleChange = useCallback((e) => {
    onChange(step === 1 ? parseInt(e.target.value) : parseFloat(e.target.value));
  }, [onChange, step]);

  return (
    <div className="param-group">
      <label className="param-label">
        {label}: {value}
        {info && <span className="param-info" title={info}>ℹ️</span>}
      </label>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={handleChange}
        className="param-slider"
      />
      {labels && (
        <div className="slider-labels">
          <span>{labels[0]}</span>
          <span>{labels[1]}</span>
        </div>
      )}
    </div>
  );
});

const GalleryView = React.memo(({ 
  images, 
  onClose, 
  onSelectImage,
  selectedImages = [],
  onToggleSelect,
  mode = 'view' 
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [filteredImages, setFilteredImages] = useState([]);
  const imagesPerPage = 12;

  // Filter and paginate images
  useEffect(() => {
    const filtered = images.filter(img => img && img.url);
    setFilteredImages(filtered);
    setCurrentPage(1);
  }, [images]);

  const totalPages = Math.ceil(filteredImages.length / imagesPerPage);
  const startIndex = (currentPage - 1) * imagesPerPage;
  const currentImages = filteredImages.slice(startIndex, startIndex + imagesPerPage);

  const handlePrevious = () => {
    setCurrentPage(prev => Math.max(1, prev - 1));
  };

  const handleNext = () => {
    setCurrentPage(prev => Math.min(totalPages, prev + 1));
  };

  const isSelected = useCallback((imageId) => {
    return selectedImages.includes(imageId);
  }, [selectedImages]);

  return (
    <div className="gallery-overlay">
      <div className="gallery-container">
        <div className="gallery-header">
          <h2>Image Gallery ({filteredImages.length} images)</h2>
          <div className="gallery-controls">
            {mode === 'select' && (
              <span className="selection-count">
                {selectedImages.length} selected
              </span>
            )}
            <button onClick={onClose} className="close-gallery-btn">
              ✕ Close
            </button>
          </div>
        </div>

        <div className="gallery-grid">
          {currentImages.map((image, index) => (
            <div 
              key={image.id || index} 
              className={`gallery-item ${isSelected(image.id) ? 'selected' : ''} ${mode === 'select' ? 'selectable' : ''}`}
              onClick={() => mode === 'select' ? onToggleSelect(image.id) : onSelectImage(image)}
            >
              <img 
                src={image.url} 
                alt={`Gallery image ${startIndex + index + 1}`}
                loading="lazy"
              />
              <div className="gallery-item-overlay">
                <div className="gallery-item-info">
                  <span className="image-prompt">
                    {image.prompt?.substring(0, 40)}...
                  </span>
                  <span className="image-seed">Seed: {image.seed}</span>
                  {image.timestamp && (
                    <span className="image-date">
                      {new Date(image.timestamp).toLocaleDateString()}
                    </span>
                  )}
                </div>
                {mode === 'select' && (
                  <div className="selection-checkbox">
                    {isSelected(image.id) ? '✓' : ''}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {totalPages > 1 && (
          <div className="gallery-pagination">
            <button 
              onClick={handlePrevious} 
              disabled={currentPage === 1}
              className="pagination-btn"
            >
              ← Previous
            </button>
            <span className="pagination-info">
              Page {currentPage} of {totalPages}
            </span>
            <button 
              onClick={handleNext} 
              disabled={currentPage === totalPages}
              className="pagination-btn"
            >
              Next →
            </button>
          </div>
        )}

        {filteredImages.length === 0 && (
          <div className="empty-gallery">
            <div className="empty-icon">🖼️</div>
            <h3>No Images in Gallery</h3>
            <p>Generate some images to see them here!</p>
          </div>
        )}
      </div>
    </div>
  );
});

// Enhanced History Panel Component
const EnhancedHistoryPanel = React.memo(({ 
  history, 
  onLoad, 
  onRegenerate, 
  onView, 
  onClear,
  onClose 
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredHistory, setFilteredHistory] = useState([]);
  const [sortBy, setSortBy] = useState('newest');

  // Filter and sort history
  useEffect(() => {
    let filtered = history.filter(entry => 
      entry.prompt.toLowerCase().includes(searchTerm.toLowerCase()) ||
      entry.style.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Sort history
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.timestamp) - new Date(a.timestamp);
        case 'oldest':
          return new Date(a.timestamp) - new Date(b.timestamp);
        case 'batchSize':
          return b.batchSize - a.batchSize;
        case 'prompt':
          return a.prompt.localeCompare(b.prompt);
        default:
          return new Date(b.timestamp) - new Date(a.timestamp);
      }
    });

    setFilteredHistory(filtered);
  }, [history, searchTerm, sortBy]);

  const getHistoryStats = useMemo(() => {
    const totalImages = history.reduce((sum, entry) => sum + entry.images.length, 0);
    const oldestEntry = history.length > 0 
      ? new Date(Math.min(...history.map(entry => new Date(entry.timestamp))))
      : null;
    
    return {
      totalEntries: history.length,
      totalImages,
      oldestDate: oldestEntry ? oldestEntry.toLocaleDateString() : 'N/A'
    };
  }, [history]);

  return (
    <div className="enhanced-history-panel">
      <div className="history-header">
        <div className="history-title-section">
          <h2>Generation History</h2>
          <div className="history-stats">
            <span className="stat-item">{getHistoryStats.totalEntries} batches</span>
            <span className="stat-item">{getHistoryStats.totalImages} images</span>
            <span className="stat-item">Since {getHistoryStats.oldestDate}</span>
          </div>
        </div>
        
        <div className="history-controls">
          <button onClick={onClose} className="back-btn">
            ← Back to Generator
          </button>
        </div>
      </div>

      <div className="history-filters">
        <div className="search-group">
          <input
            type="text"
            placeholder="Search prompts or styles..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="history-search"
          />
          <span className="search-icon">🔍</span>
        </div>
        
        <div className="sort-group">
          <label>Sort by:</label>
          <select 
            value={sortBy} 
            onChange={(e) => setSortBy(e.target.value)}
            className="sort-select"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="batchSize">Batch Size</option>
            <option value="prompt">Prompt A-Z</option>
          </select>
        </div>

        <button 
          onClick={onClear} 
          className="clear-history-btn" 
          disabled={history.length === 0}
        >
          🗑️ Clear All
        </button>
      </div>

      {filteredHistory.length === 0 ? (
        <div className="empty-history">
          <div className="empty-icon">📚</div>
          <h3>No History Found</h3>
          <p>
            {searchTerm ? 'No entries match your search.' : 'Your generation history will appear here.'}
          </p>
          {searchTerm && (
            <button 
              onClick={() => setSearchTerm('')}
              className="clear-search-btn"
            >
              Clear Search
            </button>
          )}
        </div>
      ) : (
        <div className="enhanced-history-grid">
          {filteredHistory.map((entry) => (
            <EnhancedHistoryCard
              key={entry.id}
              entry={entry}
              onLoad={onLoad}
              onRegenerate={onRegenerate}
              onView={onView}
            />
          ))}
        </div>
      )}
    </div>
  );
});

// Enhanced History Card Component
const EnhancedHistoryCard = React.memo(({ entry, onLoad, onRegenerate, onView }) => {
  const [showDetails, setShowDetails] = useState(false);

  const handleViewImages = () => {
    onView(entry.images);
  };

  return (
    <div className="enhanced-history-card">
      <div className="history-card-main">
        <div className="history-preview-grid">
          {entry.images.slice(0, 4).map((image, index) => (
            <div key={image.id} className="history-thumbnail-wrapper">
              <img 
                src={image.url} 
                alt={`History ${index + 1}`} 
                className="history-thumbnail"
                onClick={handleViewImages}
              />
              {index === 3 && entry.images.length > 4 && (
                <div 
                  className="thumbnail-overlay-more"
                  onClick={handleViewImages}
                >
                  +{entry.images.length - 4}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="history-content">
          <div className="history-prompt">
            <h4 title={entry.prompt}>
              {entry.prompt.length > 80 ? entry.prompt.substring(0, 80) + '...' : entry.prompt}
            </h4>
          </div>
          
          <div className="history-meta-grid">
            <div className="meta-item">
              <span className="meta-label">Style:</span>
              <span className="meta-value">{entry.style}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Batch:</span>
              <span className="meta-value">{entry.batchSize} images</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Date:</span>
              <span className="meta-value">
                {new Date(entry.timestamp).toLocaleDateString()}
              </span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Seed Mode:</span>
              <span className="meta-value">{entry.seedMode}</span>
            </div>
          </div>

          <div className="history-actions-enhanced">
            <button 
              onClick={() => onLoad(entry)}
              className="history-action-btn load-btn"
              title="Load these settings"
            >
              ⚙️ Load
            </button>
            <button 
              onClick={() => onRegenerate(entry)}
              className="history-action-btn regenerate-btn"
              title="Regenerate with same settings"
            >
              🔄 Regenerate
            </button>
            <button 
              onClick={handleViewImages}
              className="history-action-btn view-btn"
              title="View all images"
            >
              👁️ View All
            </button>
            <button 
              onClick={() => setShowDetails(!showDetails)}
              className="history-action-btn details-btn"
              title="Show details"
            >
              {showDetails ? '▲' : '▼'} Details
            </button>
          </div>
        </div>
      </div>

      {showDetails && (
        <div className="history-details-expanded">
          <div className="detail-section">
            <h5>Generation Parameters</h5>
            <div className="params-grid">
              <div className="param-detail">
                <span>Model:</span>
                <span>{entry.params?.model || 'stable-diffusion'}</span>
              </div>
              <div className="param-detail">
                <span>Steps:</span>
                <span>{entry.params?.steps || 20}</span>
              </div>
              <div className="param-detail">
                <span>Guidance:</span>
                <span>{entry.params?.guidanceScale || 7.5}</span>
              </div>
              <div className="param-detail">
                <span>Sampler:</span>
                <span>{entry.params?.sampler || 'dpmsolver'}</span>
              </div>
              {entry.baseSeed && (
                <div className="param-detail">
                  <span>Base Seed:</span>
                  <span>{entry.baseSeed}</span>
                </div>
              )}
            </div>
          </div>

          <div className="detail-section">
            <h5>Image Seeds</h5>
            <div className="seeds-list">
              {entry.images.slice(0, 8).map((image, index) => (
                <span key={image.id} className="seed-tag">
                  #{index + 1}: {image.seed}
                </span>
              ))}
              {entry.images.length > 8 && (
                <span className="seed-tag-more">
                  +{entry.images.length - 8} more
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

const App = () => {
  const [prompt, setPrompt] = useState('');
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [style, setStyle] = useState('realistic');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [currentBatch, setCurrentBatch] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [seedMode, setSeedMode] = useState('random');
  const [showGallery, setShowGallery] = useState(false);
  const [galleryImages, setGalleryImages] = useState([]);
  const [selectedImages, setSelectedImages] = useState([]);
  const [galleryMode, setGalleryMode] = useState('view'); // 'view' or 'select'
  const [viewingHistoryImages, setViewingHistoryImages] = useState(false);



  // Persistent state using custom hook
  const [generationHistory, setGenerationHistory] = useLocalStorage('bananaGenerationHistory', []);
  const [appSettings, setAppSettings] = useLocalStorage('bananaAppSettings', {
    prompt: '',
    style: 'realistic',
    showAdvanced: false,
    seedMode: 'random'
  });

  // Advanced Generation Options with persistence
  const [generationParams, setGenerationParams] = useLocalStorage('bananaGenerationParams', {
    model: 'stable-diffusion',
    steps: 20,
    guidanceScale: 7.5,
    seed: '',
    negativePrompt: '',
    sampler: 'dpmsolver',
    width: 512,
    height: 512,
    batchCount: 4,
    variationStrength: 0.3
  });

  // Debounced prompt for performance
  const debouncedPrompt = useDebounce(prompt, 300);
  
  // Throttled parameter updates for performance
  const throttledParams = useThrottle(generationParams, 500);

  // Memoized constants
  const styles = useMemo(() => [
    { value: 'realistic', label: 'Realistic' },
    { value: 'cartoon', label: 'Cartoon' },
    { value: 'anime', label: 'Anime' },
    { value: 'digital-art', label: 'Digital Art' },
    { value: 'photographic', label: 'Photographic' },
    { value: 'fantasy', label: 'Fantasy' },
    { value: 'oil-painting', label: 'Oil Painting' },
    { value: 'watercolor', label: 'Watercolor' },
    { value: 'minimalist', label: 'Minimalist' },
    { value: 'cyberpunk', label: 'Cyberpunk' }
  ], []);

  const models = useMemo(() => [
    { value: 'stable-diffusion', label: 'Stable Diffusion 1.5' },
    { value: 'stable-diffusion-xl', label: 'Stable Diffusion XL' },
    { value: 'dall-e', label: 'DALL-E 2' },
    { value: 'dall-e-3', label: 'DALL-E 3' },
    { value: 'kandinsky', label: 'Kandinsky 2.2' },
    { value: 'midjourney', label: 'MidJourney Style' }
  ], []);

  const samplers = useMemo(() => [
    { value: 'dpmsolver', label: 'DPM Solver' },
    { value: 'euler', label: 'Euler' },
    { value: 'euler_a', label: 'Euler A' },
    { value: 'ddim', label: 'DDIM' },
    { value: 'dpm2', label: 'DPM2' },
    { value: 'heun', label: 'Heun' }
  ], []);

  const sizes = useMemo(() => [
    { value: '256x256', label: 'Small (256x256)' },
    { value: '512x512', label: 'Medium (512x512)' },
    { value: '768x768', label: 'Large (768x768)' },
    { value: '1024x1024', label: 'HD (1024x1024)' },
    { value: 'custom', label: 'Custom Size' }
  ], []);

  const batchSizes = useMemo(() => [1, 2, 4, 6, 9], []);

  // Load initial settings on component mount
  useEffect(() => {
    // Restore prompt and style from settings
    if (appSettings.prompt) setPrompt(appSettings.prompt);
    if (appSettings.style) setStyle(appSettings.style);
    if (appSettings.seedMode) setSeedMode(appSettings.seedMode);
    setShowAdvanced(appSettings.showAdvanced || false);
  }, [appSettings]);

  // Save settings when they change (debounced)
  useEffect(() => {
    const settingsToSave = {
      prompt: debouncedPrompt,
      style,
      showAdvanced,
      seedMode
    };
    
    setAppSettings(settingsToSave);
  }, [debouncedPrompt, style, showAdvanced, seedMode, setAppSettings]);

  // Save generation params when they change (throttled)
  useEffect(() => {
    setGenerationParams(throttledParams);
  }, [throttledParams, setGenerationParams]);

  // Optimized parameter updates
  const updateGenerationParam = useCallback((key, value) => {
    setGenerationParams(prev => ({
      ...prev,
      [key]: value
    }));
  }, [setGenerationParams]);

  const handleSizeChange = useCallback((size) => {
    if (size === 'custom') {
      updateGenerationParam('width', 512);
      updateGenerationParam('height', 512);
    } else {
      const [width, height] = size.split('x').map(Number);
      updateGenerationParam('width', width);
      updateGenerationParam('height', height);
    }
  }, [updateGenerationParam]);

  // Optimized seed generation
  const generateSeed = useCallback((baseSeed = null, index = 0, total = 1) => {
    let seed;
    
    switch (seedMode) {
      case 'fixed':
        seed = baseSeed || Math.floor(Math.random() * 1000000);
        break;
      case 'variation':
        const base = baseSeed || Math.floor(Math.random() * 1000000);
        const variation = Math.floor(index * generationParams.variationStrength * 1000);
        seed = base + variation;
        break;
      case 'random':
      default:
        seed = Math.floor(Math.random() * 1000000) + index;
        break;
    }
    
    return seed;
  }, [seedMode, generationParams.variationStrength]);

  const getSeedDescription = useCallback(() => {
    switch (seedMode) {
      case 'fixed': return 'All images will be identical';
      case 'variation': return 'Images will be similar with controlled variations';
      case 'random': return 'Each image will be completely different';
      default: return '';
    }
  }, [seedMode]);

  // Optimized image generation with cancellation
  const generateSingleImage = useCallback(async (prompt, style, params, index, total, baseSeed = null, signal) => {
    // Check for cancellation
    if (signal.aborted) throw new Error('Generation cancelled');
    
    const baseDelay = Math.max(1000, params.steps * 100);
    const variation = Math.random() * 1000;
    
    // Simulate API call with cancellation support
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(resolve, baseDelay + variation);
      signal.addEventListener('abort', () => {
        clearTimeout(timeout);
        reject(new Error('Generation cancelled'));
      });
    });

    if (signal.aborted) throw new Error('Generation cancelled');

    const seed = generateSeed(baseSeed, index, total);
    const width = params.width || 512;
    const height = params.height || 512;
    
    const imageUrls = [
      `https://picsum.photos/seed/${seed}/${width}/${height}`,
      `https://picsum.photos/seed/${seed + 1000}/${width}/${height}`,
      `https://picsum.photos/seed/${seed + 2000}/${width}/${height}`,
      `https://picsum.photos/seed/${seed + 3000}/${width}/${height}`,
      `https://picsum.photos/seed/${seed + 4000}/${width}/${height}`,
      `https://picsum.photos/seed/${seed + 5000}/${width}/${height}`,
      `https://picsum.photos/seed/${seed + 6000}/${width}/${height}`,
      `https://picsum.photos/seed/${seed + 7000}/${width}/${height}`,
      `https://picsum.photos/seed/${seed + 8000}/${width}/${height}`
    ];

    return {
      url: imageUrls[index % imageUrls.length],
      seed: seed
    };
  }, [generateSeed]);

  // Batch generation with cancellation and performance optimizations
  const generateBatchImages = useCallback(async () => {
    if (!prompt.trim()) {
      setError('Please enter a prompt');
      return;
    }

    // Create abort controller for cancellation
    const abortController = new AbortController();
    const signal = abortController.signal;

    setLoading(true);
    setError('');
    setImages([]);
    setCurrentBatch([]);

    const batchSize = generationParams.batchCount;
    const batchResults = [];
    const currentBatchProgress = Array(batchSize).fill(false);

    try {
      const fullPrompt = `${prompt} in ${style} style`;
      const baseSeed = generationParams.seed ? parseInt(generationParams.seed) : Math.floor(Math.random() * 1000000);
      
      // Sequential generation with progress tracking
      for (let i = 0; i < batchSize; i++) {
        if (signal.aborted) break;

        try {
          // Update progress
          currentBatchProgress[i] = { generating: true, completed: false };
          setCurrentBatch([...currentBatchProgress]);
          
          const result = await generateSingleImage(
            fullPrompt, 
            style, 
            generationParams, 
            i, 
            batchSize,
            baseSeed,
            signal
          );
          
          if (signal.aborted) break;

          batchResults.push({
            id: Date.now() + i,
            url: result.url,
            seed: result.seed,
            prompt: fullPrompt,
            index: i,
            timestamp: new Date().toISOString()
          });

          currentBatchProgress[i] = { 
            generating: false, 
            completed: true, 
            url: result.url,
            seed: result.seed
          };
          setCurrentBatch([...currentBatchProgress]);
          
          // Batch state updates for performance
          setImages(prev => [...prev, {
            id: Date.now() + i,
            url: result.url,
            seed: result.seed,
            prompt: fullPrompt,
            index: i,
            timestamp: new Date().toISOString()
          }]);
          
        } catch (imageError) {
          if (imageError.message === 'Generation cancelled') break;
          
          console.error(`Error generating image ${i + 1}:`, imageError);
          batchResults.push({
            id: Date.now() + i,
            url: null,
            seed: null,
            prompt: fullPrompt,
            index: i,
            error: true,
            timestamp: new Date().toISOString()
          });
          
          currentBatchProgress[i] = { generating: false, completed: true, error: true };
          setCurrentBatch([...currentBatchProgress]);
        }
      }

      if (!signal.aborted) {
        saveToHistory(fullPrompt, batchResults, generationParams, baseSeed);
      }
      
    } catch (err) {
      if (err.message !== 'Generation cancelled') {
        setError('Error generating batch: ' + err.message);
      }
    } finally {
      if (!signal.aborted) {
        setLoading(false);
        setTimeout(() => setCurrentBatch([]), 2000);
      }
    }

    // Cleanup function for cancellation
    return () => {
      abortController.abort();
    };
  }, [prompt, style, generationParams, generateSingleImage]);

  // Optimized history saving
  const saveToHistory = useCallback((prompt, images, params, baseSeed) => {
    const historyEntry = {
      id: Date.now(),
      prompt,
      images: images.map(img => ({
        id: img.id,
        url: img.url,
        seed: img.seed,
        index: img.index
      })),
      params: { ...params },
      baseSeed: baseSeed,
      seedMode: seedMode,
      timestamp: new Date().toISOString(),
      style,
      batchSize: images.length
    };
    
    setGenerationHistory(prev => [historyEntry, ...prev].slice(0, 100));
  }, [seedMode, style, setGenerationHistory]);

  // Memoized history actions
  const loadFromHistory = useCallback((historyEntry) => {
    setPrompt(historyEntry.prompt.replace(` in ${historyEntry.style} style`, ''));
    setStyle(historyEntry.style);
    setGenerationParams(historyEntry.params);
    setSeedMode(historyEntry.seedMode);
    setImages(historyEntry.images);
    setShowHistory(false);
  }, [setGenerationParams]);

  const regenerateFromHistory = useCallback((historyEntry) => {
    setPrompt(historyEntry.prompt.replace(` in ${historyEntry.style} style`, ''));
    setStyle(historyEntry.style);
    setGenerationParams(historyEntry.params);
    setSeedMode(historyEntry.seedMode);
    
    if (historyEntry.baseSeed) {
      updateGenerationParam('seed', historyEntry.baseSeed.toString());
    }
    
    setShowHistory(false);
    setTimeout(() => {
      generateBatchImages();
    }, 100);
  }, [setGenerationParams, updateGenerationParam, generateBatchImages]);

  const clearHistory = useCallback(() => {
    setGenerationHistory([]);
  }, [setGenerationHistory]);

  // Optimized reset function
  const resetToDefaults = useCallback(() => {
    const defaults = {
      model: 'stable-diffusion',
      steps: 20,
      guidanceScale: 7.5,
      seed: '',
      negativePrompt: '',
      sampler: 'dpmsolver',
      width: 512,
      height: 512,
      batchCount: 4,
      variationStrength: 0.3
    };
    setGenerationParams(defaults);
    setSeedMode('random');
  }, [setGenerationParams]);

  const generateRandomSeed = useCallback(() => {
    const randomSeed = Math.floor(Math.random() * 1000000).toString();
    updateGenerationParam('seed', randomSeed);
  }, [updateGenerationParam]);

  // Memoized utility functions
  const downloadImage = useCallback((imageUrl, index = 0) => {
    if (imageUrl) {
      const link = document.createElement('a');
      link.href = imageUrl;
      link.download = `banana-ai-batch-${index + 1}-${Date.now()}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  }, []);

  const downloadAllImages = useCallback(() => {
    images.forEach((image, index) => {
      if (image.url) {
        setTimeout(() => {
          downloadImage(image.url, index);
        }, index * 100);
      }
    });
  }, [images, downloadImage]);

  const clearImages = useCallback(() => {
    setImages([]);
    setCurrentBatch([]);
  }, []);

  // Memoized calculations
  const getEstimatedTime = useCallback(() => {
    const baseTime = 5;
    const stepsTime = generationParams.steps / 4;
    const sizeTime = (generationParams.width * generationParams.height) / (512 * 512);
    const batchTime = generationParams.batchCount * 2;
    return Math.round(baseTime + stepsTime + sizeTime + batchTime);
  }, [generationParams.steps, generationParams.width, generationParams.height, generationParams.batchCount]);

  const getCompletedCount = useCallback(() => {
    return currentBatch.filter(item => item.completed).length;
  }, [currentBatch]);

  const getProgressPercentage = useCallback(() => {
    if (currentBatch.length === 0) return 0;
    return (getCompletedCount() / currentBatch.length) * 100;
  }, [currentBatch.length, getCompletedCount]);

  const formatDate = useCallback((timestamp) => {
    return new Date(timestamp).toLocaleString();
  }, []);

  // Memoized history card component
  const HistoryCard = useMemo(() => React.memo(({ entry, onLoad, onRegenerate, onView }) => (
    <div className="history-card">
      <div className="history-card-header">
        <h4>{entry.prompt.substring(0, 60)}...</h4>
        <span className="history-date">{formatDate(entry.timestamp)}</span>
      </div>
      
      <div className="history-preview">
        {entry.images.slice(0, 4).map((image, index) => (
          <div key={image.id} className="history-thumbnail">
            <img src={image.url} alt={`History ${index + 1}`} />
            {index === 3 && entry.images.length > 4 && (
              <div className="thumbnail-overlay">+{entry.images.length - 4}</div>
            )}
          </div>
        ))}
      </div>
      
      <div className="history-details">
        <div className="history-meta">
          <span className="meta-item">Style: {entry.style}</span>
          <span className="meta-item">Batch: {entry.batchSize}</span>
          <span className="meta-item">Seed Mode: {entry.seedMode}</span>
          {entry.baseSeed && (
            <span className="meta-item">Base Seed: {entry.baseSeed}</span>
          )}
        </div>
        
        <div className="history-actions">
          <button 
            onClick={() => onLoad(entry)}
            className="history-action-btn load-btn"
          >
            📝 Load Settings
          </button>
          <button 
            onClick={() => onRegenerate(entry)}
            className="history-action-btn regenerate-btn"
          >
            🔄 Regenerate
          </button>
          <button 
            onClick={() => onView(entry.images)}
            className="history-action-btn view-btn"
          >
            👁️ View Results
          </button>
        </div>
      </div>
    </div>
  )), [formatDate]);

  const openGallery = useCallback((images = null, mode = 'view') => {
    const imagesToShow = images || getAllImagesFromHistory();
    setGalleryImages(imagesToShow);
    setGalleryMode(mode);
    setShowGallery(true);
    setSelectedImages([]);
  }, [generationHistory]);

  const closeGallery = useCallback(() => {
    setShowGallery(false);
    setGalleryImages([]);
    setSelectedImages([]);
    setGalleryMode('view');
  }, []);

  const getAllImagesFromHistory = useCallback(() => {
    return generationHistory.flatMap(entry => 
      entry.images.map(image => ({
        ...image,
        batchId: entry.id,
        batchPrompt: entry.prompt,
        batchTimestamp: entry.timestamp
      }))
    );
  }, [generationHistory]);

  const toggleImageSelection = useCallback((imageId) => {
    setSelectedImages(prev => 
      prev.includes(imageId) 
        ? prev.filter(id => id !== imageId)
        : [...prev, imageId]
    );
  }, []);

  const downloadSelectedImages = useCallback(() => {
    selectedImages.forEach((imageId, index) => {
      const image = galleryImages.find(img => img.id === imageId);
      if (image && image.url) {
        setTimeout(() => {
          downloadImage(image.url, index);
        }, index * 100);
      }
    });
    setSelectedImages([]);
    setGalleryMode('view');
  }, [selectedImages, galleryImages, downloadImage]);

  const viewHistoryImages = useCallback((images) => {
    setGalleryImages(images);
    setShowGallery(true);
    setViewingHistoryImages(true);
  }, []);

  const enhancedLoadFromHistory = useCallback((historyEntry) => {
    setPrompt(historyEntry.prompt.replace(` in ${historyEntry.style} style`, ''));
    setStyle(historyEntry.style);
    setGenerationParams(historyEntry.params);
    setSeedMode(historyEntry.seedMode);
    setImages(historyEntry.images);
    setShowHistory(false);
    setViewingHistoryImages(true);
  }, [setGenerationParams]);

  return (
    <div className="app">
      <div className="container">
        <div className="header">
  <div className="logo-section">
    <div className="logo">
      <span className="logo-icon">🍌</span>
      <h1> AI Image Generator</h1>
    </div>
    <p className="subtitle">Transform your ideas into stunning visuals with AI</p>
  </div>
  
  <div className="main-navigation">
    <div className="nav-buttons">
      <button 
        onClick={() => openGallery()}
        className="main-gallery-btn"
        disabled={getAllImagesFromHistory().length === 0}
        title="View all generated images"
      >
        <span className="btn-icon">🖼️</span>
        Full Gallery ({getAllImagesFromHistory().length})
      </button>
      
      <button 
        onClick={() => setShowHistory(!showHistory)}
        className={`history-btn ${showHistory ? 'active' : ''}`}
        title="View generation history"
      >
        <span className="btn-icon">📚</span>
        {showHistory ? 'Back to Generator' : `History (${generationHistory.length})`}
      </button>
    </div>
    
    <div className="nav-stats">
      <span className="stat-badge">
        <span className="stat-icon">🖼️</span>
        {getAllImagesFromHistory().length} total images
      </span>
      <span className="stat-badge">
        <span className="stat-icon">📚</span>
        {generationHistory.length} generations
      </span>
    </div>
  </div>
</div>
        {/*<div className="header">
          <div className="logo">
            <span className="logo-icon">🍌</span>
            <h1>Banana AI Image Generator</h1>
          </div>
          <p className="subtitle">Transform your ideas into stunning visuals with AI</p>
          
          <div className="history-toggle">
            <button 
              onClick={() => setShowHistory(!showHistory)}
              className={`history-btn ${showHistory ? 'active' : ''}`}
            >
              <span className="btn-icon">📚</span>
              {showHistory ? 'Back to Generator' : `View History (${generationHistory.length})`}
            </button>
          </div>
        </div>*/}

        {showHistory ? (
          <>
          <EnhancedHistoryPanel
      history={generationHistory}
      onLoad={enhancedLoadFromHistory}
      onRegenerate={regenerateFromHistory}
      onView={viewHistoryImages}
      onClear={clearHistory}
      onClose={() => setShowHistory(false)}
    />
         {/* <div className="history-panel">
            <div className="history-header">
              <h2>Generation History</h2>
              <div className="history-actions">
                <button onClick={clearHistory} className="clear-history-btn" disabled={generationHistory.length === 0}>
                  Clear All History
                </button>
                <button onClick={() => setShowHistory(false)} className="back-btn">
                  Back to Generator
                </button>
              </div>
            </div>

            {generationHistory.length === 0 ? (
              <div className="empty-history">
                <div className="empty-icon">📚</div>
                <h3>No Generation History</h3>
                <p>Your generated images will appear here for easy access and re-generation.</p>
              </div>
            ) : (
              <div className="history-grid">
                {generationHistory.map((entry) => (
                  <HistoryCard
                    key={entry.id}
                    entry={entry}
                    onLoad={loadFromHistory}
                    onRegenerate={regenerateFromHistory}
                    onView={setImages}
                  />
                ))}
              </div>
            )}
          </div>  */}
          </>
        ) : (
          <>
            <div className="input-section">
              <div className="prompt-group">
                <label className="input-label">Describe your image</label>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="A majestic waterfall in a tropical forest with sunlight filtering through the trees..."
                  className="prompt-input"
                  rows="3"
                />
              </div>

              <div className="basic-controls">
                <div className="control-group">
                  <label className="input-label">Art Style</label>
                  <select 
                    value={style} 
                    onChange={(e) => setStyle(e.target.value)}
                    className="style-select"
                  >
                    {styles.map(option => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="control-group">
                  <label className="input-label">Image Size</label>
                  <select 
                    value={`${generationParams.width}x${generationParams.height}`}
                    onChange={(e) => handleSizeChange(e.target.value)}
                    className="style-select"
                  >
                    {sizes.map(option => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="control-group">
                  <label className="input-label">Batch Size</label>
                  <select 
                    value={generationParams.batchCount}
                    onChange={(e) => updateGenerationParam('batchCount', parseInt(e.target.value))}
                    className="style-select"
                  >
                    {batchSizes.map(size => (
                      <option key={size} value={size}>
                        {size} Image{size > 1 ? 's' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="advanced-toggle">
                <button 
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="toggle-btn"
                >
                  <span className="toggle-icon">{showAdvanced ? '▼' : '▶'}</span>
                  Advanced Generation Options
                  <span className="toggle-badge">Expert</span>
                </button>
              </div>

              {showAdvanced && (
                <div className="advanced-panel">
                  <div className="advanced-header">
                    <h3>Advanced Generation Parameters</h3>
                    <button onClick={resetToDefaults} className="reset-btn">
                      Reset to Defaults
                    </button>
                  </div>

                  <div className="advanced-grid">
                    <SeedModeSelector 
                      seedMode={seedMode}
                      setSeedMode={setSeedMode}
                      generationParams={generationParams}
                    />

                    <div className="param-group">
                      <label className="param-label">
                        AI Model
                        <span className="param-info" title="Different models produce different styles and quality">ℹ️</span>
                      </label>
                      <select 
                        value={generationParams.model}
                        onChange={(e) => updateGenerationParam('model', e.target.value)}
                        className="param-select"
                      >
                        {models.map(option => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="param-group">
                      <label className="param-label">
                        Sampler
                        <span className="param-info" title="Affects how the AI processes the image generation">ℹ️</span>
                      </label>
                      <select 
                        value={generationParams.sampler}
                        onChange={(e) => updateGenerationParam('sampler', e.target.value)}
                        className="param-select"
                      >
                        {samplers.map(option => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <ParameterSlider
                      label="Generation Steps"
                      value={generationParams.steps}
                      onChange={(value) => updateGenerationParam('steps', value)}
                      min={10}
                      max={50}
                      info="More steps = higher quality but slower generation"
                      labels={['Faster', 'Quality']}
                    />

                    <ParameterSlider
                      label="Creativity"
                      value={generationParams.guidanceScale}
                      onChange={(value) => updateGenerationParam('guidanceScale', value)}
                      min={1}
                      max={20}
                      step={0.5}
                      info="Higher values follow your prompt more closely"
                      labels={['Creative', 'Precise']}
                    />

                    {seedMode === 'variation' && (
                      <ParameterSlider
                        label="Variation Strength"
                        value={generationParams.variationStrength}
                        onChange={(value) => updateGenerationParam('variationStrength', value)}
                        min={0.1}
                        max={1.0}
                        step={0.1}
                        info="How much each image varies from the base"
                        labels={['Subtle', 'Strong']}
                      />
                    )}

                    <div className="param-group">
                      <label className="param-label">
                        Base Seed
                        <span className="param-info" title="Same seed + same prompt = reproducible results">ℹ️</span>
                      </label>
                      <div className="seed-input-group">
                        <input
                          type="text"
                          value={generationParams.seed}
                          onChange={(e) => updateGenerationParam('seed', e.target.value)}
                          placeholder="Random"
                          className="seed-input"
                        />
                        <button onClick={generateRandomSeed} className="seed-random-btn">
                          🎲
                        </button>
                      </div>
                    </div>

                    {sizes.find(s => s.value === `${generationParams.width}x${generationParams.height}`)?.value === 'custom' && (
                      <div className="param-group full-width">
                        <label className="param-label">Custom Dimensions</label>
                        <div className="dimension-inputs">
                          <div className="dimension-group">
                            <label>Width</label>
                            <input
                              type="number"
                              min="64"
                              max="2048"
                              step="64"
                              value={generationParams.width}
                              onChange={(e) => updateGenerationParam('width', parseInt(e.target.value))}
                              className="dimension-input"
                            />
                          </div>
                          <div className="dimension-group">
                            <label>Height</label>
                            <input
                              type="number"
                              min="64"
                              max="2048"
                              step="64"
                              value={generationParams.height}
                              onChange={(e) => updateGenerationParam('height', parseInt(e.target.value))}
                              className="dimension-input"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="param-group full-width">
                      <label className="param-label">
                        Negative Prompt
                        <span className="param-info" title="What you DON'T want in the image">ℹ️</span>
                      </label>
                      <textarea
                        value={generationParams.negativePrompt}
                        onChange={(e) => updateGenerationParam('negativePrompt', e.target.value)}
                        placeholder="Things to avoid in the image (e.g., blurry, distorted, ugly)..."
                        className="negative-prompt-input"
                        rows="2"
                      />
                    </div>
                  </div>

                  <div className="generation-info">
                    <div className="info-item">
                      <span className="info-label">Estimated Time:</span>
                      <span className="info-value">~{getEstimatedTime()} seconds</span>
                    </div>
                    <div className="info-item">
                      <span className="info-label">Batch Size:</span>
                      <span className="info-value">{generationParams.batchCount} images</span>
                    </div>
                    <div className="info-item">
                      <span className="info-label">Seed Mode:</span>
                      <span className="info-value">
                        {seedMode === 'random' ? 'Random' : seedMode === 'fixed' ? 'Fixed' : 'Variation'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="generate-section">
                <button 
                  onClick={generateBatchImages} 
                  disabled={loading}
                  className="generate-btn"
                >
                  {loading ? (
                    <>
                      <div className="btn-spinner"></div>
                      Generating Batch... ({getCompletedCount()}/{generationParams.batchCount})
                    </>
                  ) : (
                    <>
                      <span className="btn-icon">✨</span>
                      Generate {generationParams.batchCount} Image{generationParams.batchCount > 1 ? 's' : ''}
                    </>
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="error-message">
                <span className="error-icon">⚠️</span>
                {error}
              </div>
            )}

            <div className="image-section">
              {loading && currentBatch.length > 0 && (
                <div className="batch-progress">
                  <div className="progress-header">
                    <h3>Generating Batch</h3>
                    <span className="progress-text">
                      {getCompletedCount()}/{generationParams.batchCount} completed
                    </span>
                  </div>
                  
                  <div className="progress-bar-container">
                    <div 
                      className="progress-bar" 
                      style={{ width: `${getProgressPercentage()}%` }}
                    ></div>
                  </div>

                  <div className="batch-grid-progress">
                    {currentBatch.map((item, index) => (
                      <div key={index} className="batch-item-progress">
                        <div className={`progress-indicator ${item.generating ? 'generating' : ''} ${item.completed ? 'completed' : ''} ${item.error ? 'error' : ''}`}>
                          {item.generating && <div className="mini-spinner"></div>}
                          {item.completed && !item.error && <span className="checkmark">✓</span>}
                          {item.error && <span className="error-mark">✗</span>}
                        </div>
                        <span className="batch-item-label">Image {index + 1}</span>
                        {item.seed && (
                          <span className="batch-seed">Seed: {item.seed}</span>
                        )}
                        {item.completed && item.url && (
                          <img src={item.url} alt={`Preview ${index + 1}`} className="batch-preview" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {images.length > 0 && !loading && (
                <div className="batch-results">
                  <div className="batch-header">
                    <h3>Batch Results ({images.length} images)</h3>
                    <div className="batch-actions">
                       <button 
            onClick={() => openGallery(images, 'select')}
            className="gallery-btn"
          >
            <span className="btn-icon">🖼️</span>
            Open Gallery
          </button>
                      <button onClick={downloadAllImages} className="download-all-btn">
                        <span className="btn-icon">📥</span>
                        Download All
                      </button>
                      <button onClick={clearImages} className="clear-btn">
                        <span className="btn-icon">🗑️</span>
                        Clear All
                      </button>
                    </div>
                  </div>

                  <div className="batch-grid">
                    {images.map((image, index) => (
                      <div key={image.id} className="batch-item">
                        <div className="batch-image-container">
                          <img 
                            src={image.url} 
                            alt={`Batch image ${index + 1}`} 
                            className="batch-image"
                          />
                          <div className="batch-overlay">
                            <span className="batch-badge">#{index + 1}</span>
                            <div className="batch-seed-info">
                              <span className="seed-badge">Seed: {image.seed}</span>
                            </div>
                            <button 
                              onClick={() => downloadImage(image.url, index)}
                              className="batch-download-btn"
                            >
                              📥
                            </button>
                          </div>
                        </div>
                        <div className="batch-item-info">
                          <span className="batch-item-prompt">
                            {image.prompt?.substring(0, 50)}...
                          </span>
                          <span className="batch-item-seed">
                            Seed: {image.seed}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {!loading && images.length === 0 && (
                <div className="placeholder-section">
                  <div className="placeholder-image">
                    <span className="placeholder-icon">🎨</span>
                  </div>
                  <p className="placeholder-text">Your generated images will appear here</p>
                  <p className="placeholder-subtext">
                    Generate a batch of {generationParams.batchCount} images to compare variations
                  </p>
                </div>
              )}
            </div>

            <div className="examples-section">
              <h3>Try these examples:</h3>
              <div className="examples-grid">
                {[
                  "A cyberpunk city at night with neon lights",
                  "A cute panda eating bamboo in a forest",
                  "A spaceship landing on Mars with red mountains",
                  "A medieval castle on a cliff overlooking the ocean"
                ].map((example, index) => (
                  <button
                    key={index}
                    onClick={() => setPrompt(example)}
                    className="example-chip"
                  >
                    {example}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
        {showGallery && (
    <GalleryView
      images={galleryImages}
      onClose={closeGallery}
      onSelectImage={(image) => {
        // Handle single image selection if needed
        console.log('Selected image:', image);
      }}
      selectedImages={selectedImages}
      onToggleSelect={toggleImageSelection}
      mode={galleryMode}
    />
  )}
      </div>
    </div>
  );
}

export default App;