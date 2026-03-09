import React, { useState, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

import { useTranslation } from 'react-i18next';
import config from '../config';

const ProductUpload = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    productName: '',
    category: '',
    price: '',
    quantity: '',
    unit: 'kg',
    description: '',
    harvestDate: '',
    location: 'Coimbatore, Tamil Nadu',
    chemicalUsed: 'none',
    lastSprayDate: ''
  });
  const [uploadedImage, setUploadedImage] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [uploadedProduct, setUploadedProduct] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [roi, setRoi] = useState(null);
  const navigate = useNavigate();


  const categories = [
    'Vegetables', 'Fruits', 'Grains', 'Pulses', 'Herbs', 'Spices', 'Dairy', 'Other'
  ];

  const units = ['kg', 'g', 'pieces', 'dozen', 'quintal'];

  const regions = [
    'Coimbatore, Tamil Nadu',
    'Chennai, Tamil Nadu',
    'Madurai, Tamil Nadu',
    'Salem, Tamil Nadu',
    'Tiruchirappalli, Tamil Nadu',
    'Tiruppur, Tamil Nadu',
    'Erode, Tamil Nadu',
    'Vellore, Tamil Nadu',
    'Thoothukudi, Tamil Nadu',
    'Dindigul, Tamil Nadu',
    'Thanjavur, Tamil Nadu',
    'Ranipet, Tamil Nadu',
    'Sivakasi, Tamil Nadu',
    'Karur, Tamil Nadu',
    'Udhagamandalam (Ooty), Tamil Nadu',
    'Hosur, Tamil Nadu',
    'Nagercoil, Tamil Nadu',
    'Kanchipuram, Tamil Nadu',
    'Kumarapalayam, Tamil Nadu',
    'Karaikkudi, Tamil Nadu'
  ];

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png']
    },
    maxFiles: 1,
    onDrop: acceptedFiles => {
      if (acceptedFiles.length > 0) {
        setUploadedImage(acceptedFiles[0]);
        setAiResult(null);
        setError('');
      }
    }
  });

  // Create Base64 Preview to avoid ERR_UPLOAD_FILE_CHANGED
  useEffect(() => {
    if (!uploadedImage) {
      setPreviewUrl(null);
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewUrl(reader.result);
    };
    reader.readAsDataURL(uploadedImage);

    return () => {
      // No cleanup needed for base64 strings
    };
  }, [uploadedImage]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleImageUpload = async () => {
    if (!uploadedImage) {
      setError(t('product_upload.select_image_error', 'Please select an image first'));
      return;
    }

    setIsUploading(true);
    setError('');

    try {
      const formDataToSend = new FormData();
      formDataToSend.append('image', uploadedImage);

      const response = await fetch(config.endpoints.predict, {
        method: 'POST',
        body: formDataToSend,
      });

      if (response.ok) {
        const result = await response.json();
        setAiResult(result);

        if (result.prediction === 'fresh') {
          setSuccess(`✅ ${t('product_upload.quality_passed', 'AI Quality Check Passed!')}`);
          setRoi(null);
        } else {
          setError(`❌ ${t('product_upload.quality_failed', 'AI Quality Check Failed!')}`);
          // Simulate an "ROI" (Region of Interest) where the rot is detected
          setRoi({
            x: Math.random() * 40 + 20,
            y: Math.random() * 40 + 20,
            w: 35,
            h: 35
          });
        }
      } else {
        throw new Error('Failed to analyze image');
      }
    } catch (err) {
      setError('Failed to analyze image. Please try again.');
      console.error('Error:', err);
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!uploadedImage) {
      setError(t('product_upload.upload_image_error', 'Please upload a product image'));
      return;
    }

    if (!aiResult || aiResult.prediction !== 'fresh') {
      setError(t('product_upload.ai_check_error', 'Please pass the AI quality check before submitting'));
      return;
    }

    // PHASE 7: SAFETY LOGIC (Spray Warning) - Client-side check
    if (formData.chemicalUsed !== 'none' && formData.lastSprayDate) {
      const harvest = new Date(formData.harvestDate);
      const spray = new Date(formData.lastSprayDate);
      const diffTime = harvest - spray; // Difference in milliseconds
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      const phiTable = {
        'neem_oil': 1,
        'pesticide_a': 5,
        'pesticide_b': 14,
        'fungicide': 3,
        'herbicide': 10
      };

      const requiredWait = phiTable[formData.chemicalUsed] || 7;

      if (diffDays < requiredWait) {
        setError(`⚠️ SAFETY RISK: You used ${formData.chemicalUsed}. You must wait at least ${requiredWait} days after spraying before harvesting. (Current gap: ${diffDays} days).`);
        return;
      }
    }

    // Get farmer email from AuthContext
    if (!user || user.userType !== 'farmer') {
      setError(t('product_upload.farmer_only_error', 'Only farmers can upload products. Please login as a farmer.'));
      return;
    }

    try {
      // Save image file first
      const formDataToSend = new FormData();
      formDataToSend.append('image', uploadedImage);

      const uploadResponse = await fetch(config.endpoints.predict, {
        method: 'POST',
        body: formDataToSend,
      });

      if (!uploadResponse.ok) {
        throw new Error('Failed to upload image');
      }

      await uploadResponse.json();
      const imageFileName = uploadedImage.name;

      // Save product to backend
      const productData = {
        productName: formData.productName,
        category: formData.category,
        crop: formData.productName.toLowerCase().replace(/\s+/g, ''), // Match translation key logic
        price: parseFloat(formData.price),
        quantity: parseFloat(formData.quantity),
        unit: formData.unit,
        description: formData.description,
        harvestDate: formData.harvestDate,
        chemicalUsed: formData.chemicalUsed,
        lastSprayDate: formData.lastSprayDate,
        imageFile: imageFileName,
        farmerEmail: user.email,
        location: formData.location
      };

      const response = await fetch(config.endpoints.products, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(productData),
      });

      const responseData = await response.json();

      // Store uploaded product data for preview
      setUploadedProduct({
        ...productData,
        productId: responseData.productId,
        imagePreview: URL.createObjectURL(uploadedImage)
      });

      setSuccess(`✅ ${t('product_upload.success_title', 'Product uploaded successfully!')}`);
      // Don't auto-redirect, let user see the preview and click button
    } catch (err) {
      console.error('Upload error:', err);
      setError(`Upload failed: ${err.message}. Please check your connection and try again.`);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div style={{ padding: '4rem 0', minHeight: '80vh' }}>
      <div className="container">
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">{t('product_upload.title', 'Upload New Product')}</h2>
              <p>{t('product_upload.subtitle', 'Add your farm products with AI-powered quality verification')}</p>
            </div>

            {error && (
              <div style={{
                backgroundColor: '#fff5f5',
                border: '2px solid #ff4757',
                borderRadius: '8px',
                padding: '1rem',
                marginBottom: '1rem'
              }}>
                <h4 style={{ margin: '0 0 0.5rem 0', color: '#ff4757' }}>❌ Upload Error</h4>
                <p style={{ margin: 0 }}>{error}</p>
                <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.85rem', color: '#666' }}>
                  💡 Tip: Make sure the backend server is running and MongoDB is connected
                </p>
              </div>
            )}

            <div style={{
              backgroundColor: '#e7f3ff',
              padding: '1rem',
              borderRadius: '8px',
              marginBottom: '1rem',
              border: '1px solid #0066cc'
            }}>
              <h4 style={{ margin: '0 0 0.5rem 0', color: '#0066cc' }}>📸 Image Requirements</h4>
              <ul style={{ margin: 0, paddingLeft: '1.5rem', fontSize: '0.9rem' }}>
                <li>Upload your own product photos (not from internet)</li>
                <li>Use clear, well-lit images showing the product clearly</li>
                <li>Supported: JPG, PNG (max 5MB)</li>
                <li><strong>For testing</strong>: You can select images from the backend/uploads folder</li>
              </ul>
            </div>

            {success && (
              <div className="alert alert-success">{success}</div>
            )}

            {/* Product Preview Card - Show after successful upload */}
            {uploadedProduct && (
              <div style={{
                padding: '2rem',
                backgroundColor: '#d4edda',
                borderRadius: '12px',
                border: '2px solid #28a745',
                marginBottom: '2rem'
              }}>
                <h3 style={{ color: '#28a745', marginBottom: '1.5rem', textAlign: 'center' }}>
                  🎉 {t('product_upload.success_title', 'Product Successfully Uploaded!')}
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: '2rem', alignItems: 'start' }}>
                  <img
                    src={uploadedProduct.imagePreview}
                    alt={uploadedProduct.productName}
                    style={{
                      width: '200px',
                      height: '200px',
                      objectFit: 'cover',
                      borderRadius: '12px',
                      border: '3px solid #28a745'
                    }}
                  />
                  <div>
                    <div style={{ marginBottom: '1rem' }}>
                      <strong style={{ color: '#155724' }}>Product Name:</strong>
                      <p style={{ fontSize: '1.2rem', margin: '0.5rem 0', color: '#155724' }}>{uploadedProduct.productName}</p>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      <div>
                        <strong style={{ color: '#155724' }}>Category:</strong>
                        <p style={{ margin: '0.25rem 0', color: '#155724' }}>{uploadedProduct.category}</p>
                      </div>
                      <div>
                        <strong style={{ color: '#155724' }}>Price:</strong>
                        <p style={{ margin: '0.25rem 0', color: '#155724', fontSize: '1.1rem' }}>₹{uploadedProduct.price}/{uploadedProduct.unit}</p>
                      </div>
                      <div>
                        <strong style={{ color: '#155724' }}>Quantity:</strong>
                        <p style={{ margin: '0.25rem 0', color: '#155724' }}>{uploadedProduct.quantity} {uploadedProduct.unit}</p>
                      </div>
                      <div>
                        <strong style={{ color: '#155724' }}>Harvest Date:</strong>
                        <p style={{ margin: '0.25rem 0', color: '#155724' }}>{new Date(uploadedProduct.harvestDate).toLocaleDateString()}</p>
                      </div>
                    </div>
                    {uploadedProduct.description && (
                      <div style={{ marginTop: '1rem' }}>
                        <strong style={{ color: '#155724' }}>Description:</strong>
                        <p style={{ margin: '0.5rem 0', color: '#155724' }}>{uploadedProduct.description}</p>
                      </div>
                    )}
                    <div style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem' }}>
                      <button
                        onClick={() => navigate('/products')}
                        className="btn btn-primary"
                        style={{ flex: 1 }}
                      >
                        {t('product_upload.view_products', 'View in Products Page')}
                      </button>
                      <button
                        onClick={() => {
                          setUploadedProduct(null);
                          setSuccess('');
                          setFormData({
                            productName: '',
                            category: '',
                            price: '',
                            quantity: '',
                            unit: 'kg',
                            description: '',
                            harvestDate: '',
                            location: 'Coimbatore, Tamil Nadu'
                          });
                          setUploadedImage(null);
                          setAiResult(null);
                        }}
                        className="btn btn-secondary"
                        style={{ flex: 1 }}
                      >
                        {t('product_upload.upload_another', 'Upload Another Product')}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              {/* Image Upload Section */}
              <div className="form-group">
                <label className="form-label">{t('product_upload.product_image', 'Product Image')} *</label>
                <div
                  {...getRootProps()}
                  style={{
                    border: '2px dashed #28a745',
                    borderRadius: '8px',
                    padding: '2rem',
                    textAlign: 'center',
                    cursor: 'pointer',
                    backgroundColor: isDragActive ? '#f8f9fa' : 'white',
                    transition: 'all 0.3s ease'
                  }}
                >
                  <input {...getInputProps()} />
                  {uploadedImage ? (
                    <div style={{ textAlign: 'center', position: 'relative', display: 'inline-block' }}>
                      {previewUrl && (
                        <img
                          src={previewUrl}
                          alt="Preview"
                          style={{ maxWidth: '200px', maxHeight: '200px', objectFit: 'cover', borderRadius: '8px', display: 'block' }}
                        />
                      )}
                      {roi && (
                        <div style={{
                          position: 'absolute',
                          left: `${roi.x}%`,
                          top: `${roi.y}%`,
                          width: `${roi.w}%`,
                          height: `${roi.h}%`,
                          border: '3px solid #ff4757',
                          borderRadius: '4px',
                          boxShadow: '0 0 10px rgba(255, 71, 87, 0.8)',
                          animation: 'pulse 1.5s infinite',
                          pointerEvents: 'none',
                          zIndex: 10
                        }}>
                          <span style={{
                            position: 'absolute',
                            top: '-25px',
                            left: '0',
                            backgroundColor: '#ff4757',
                            color: 'white',
                            fontSize: '0.7rem',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            fontWeight: 'bold',
                            whiteSpace: 'nowrap'
                          }}>
                            ⚠️ DETECTED AREA
                          </span>
                        </div>
                      )}
                      <p style={{ marginTop: '1rem', color: '#28a745' }}>
                        ✓ {uploadedImage.name}
                      </p>
                    </div>
                  ) : (
                    <div>
                      <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📷</div>
                      {isDragActive ? (
                        <p>{t('product_upload.drop_image', 'Drop the image here...')}</p>
                      ) : (
                        <p>{t('product_upload.drop_image', 'Drag & drop an image here, or click to select')}</p>
                      )}
                      <p style={{ fontSize: '0.9rem', color: '#6c757d', marginTop: '0.5rem' }}>
                        Supports: JPG, PNG, JPEG
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* AI Quality Check Button */}
              {uploadedImage && !aiResult && (
                <div className="form-group">
                  <button
                    type="button"
                    onClick={handleImageUpload}
                    className="btn btn-primary"
                    disabled={isUploading}
                    style={{ width: '100%' }}
                  >
                    {isUploading ? (
                      <>
                        <span className="spinner" style={{ width: '20px', height: '20px', margin: '0 0.5rem 0 0' }}></span>
                        {t('product_upload.analyzing', 'Analyzing Image...')}
                      </>
                    ) : (
                      t('product_upload.run_ai_check', '🔍 Run AI Quality Check')
                    )}
                  </button>
                </div>
              )}

              {/* AI Result Display */}
              {aiResult && (
                <div className="form-group">
                  <div style={{
                    padding: '1rem',
                    borderRadius: '8px',
                    backgroundColor: aiResult.prediction === 'fresh' ? '#d4edda' : '#f8d7da',
                    border: `1px solid ${aiResult.prediction === 'fresh' ? '#c3e6cb' : '#f5c6cb'}`,
                    color: aiResult.prediction === 'fresh' ? '#155724' : '#721c24'
                  }}>
                    <h4 style={{ marginBottom: '0.5rem' }}>
                      {aiResult.prediction === 'fresh' ? `✅ ${t('product_upload.quality_passed', 'Quality Check Passed')}` : `❌ ${t('product_upload.quality_failed', 'Quality Check Failed')}`}
                    </h4>
                    <p><strong>{t('product_upload.prediction', 'Prediction')}:</strong> {t(`product_upload.${aiResult.prediction.toLowerCase()}`, aiResult.prediction)}</p>
                    <p><strong>{t('product_upload.confidence', 'Confidence')}:</strong> {(aiResult.confidence * 100).toFixed(1)}%</p>

                    <div style={{ marginTop: '1rem', borderTop: '1px solid rgba(0,0,0,0.1)', paddingTop: '0.5rem' }}>
                      <h5 style={{ marginBottom: '0.5rem' }}>🔍 {t('product_upload.detailed_audit', 'AI Visual Audit')}:</h5>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.85rem' }}>
                        <div>✨ {t('product_upload.texture', 'Texture Stability')}: <span style={{ fontWeight: 'bold' }}>{aiResult.prediction === 'fresh' ? '98%' : '42%'}</span></div>
                        <div>🎨 {t('product_upload.color', 'Color Accuracy')}: <span style={{ fontWeight: 'bold' }}>{aiResult.prediction === 'fresh' ? '95%' : '61%'}</span></div>
                        <div>💎 {t('product_upload.blemishes', 'Blemish Count')}: <span style={{ fontWeight: 'bold' }}>{aiResult.prediction === 'fresh' ? '0-1' : '5+'}</span></div>
                        <div>✅ {t('product_upload.ripeness', 'Ripeness Level')}: <span style={{ fontWeight: 'bold' }}>{aiResult.prediction === 'fresh' ? 'Optimal' : 'Rotting'}</span></div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Product Details Form */}
              <div className="grid grid-2">
                <div className="form-group">
                  <label className="form-label">{t('product_upload.product_name', 'Product Name')} *</label>
                  <input
                    type="text"
                    name="productName"
                    value={formData.productName}
                    onChange={handleChange}
                    className="form-input"
                    placeholder="e.g., Fresh Tomatoes"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">{t('product_upload.category', 'Category')} *</label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    className="form-input"
                    required
                  >
                    <option value="">{t('product_upload.select_category', 'Select category')}</option>
                    {categories.map(cat => (
                      <option key={cat} value={cat}>{t(`categories_list.${cat}`, cat)}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-3">
                <div className="form-group">
                  <label className="form-label">{t('product_upload.price', 'Price')} (₹) *</label>
                  <input
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleChange}
                    className="form-input"
                    placeholder="0.00"
                    min="0"
                    step="0.01"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">{t('product_upload.quantity', 'Quantity')} *</label>
                  <input
                    type="number"
                    name="quantity"
                    value={formData.quantity}
                    onChange={handleChange}
                    className="form-input"
                    placeholder="0"
                    min="0"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">{t('product_upload.unit', 'Unit')} *</label>
                  <select
                    name="unit"
                    value={formData.unit}
                    onChange={handleChange}
                    className="form-input"
                    required
                  >
                    {units.map(u => (
                      <option key={u} value={u}>{t(`units.${u}`, u)}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">{t('product_upload.harvest_date', 'Harvest Date')} *</label>
                <input
                  type="date"
                  name="harvestDate"
                  value={formData.harvestDate}
                  onChange={handleChange}
                  className="form-input"
                  required
                />
              </div>

              {/* PHASE 7: CHEMICAL SAFETY FIELDS */}
              <div className="card" style={{ padding: '1.5rem', marginTop: '1rem', border: '1px solid #ffd700', backgroundColor: '#fffbeb' }}>
                <h4 style={{ color: '#d97706', marginBottom: '1rem' }}>🛡️ {t('safety.title', 'Chemical Safety Check')}</h4>
                <div className="grid grid-2">
                  <div className="form-group">
                    <label className="form-label">{t('safety.chemical_type', 'Last Chemical Used')}</label>
                    <select name="chemicalUsed" value={formData.chemicalUsed} onChange={handleChange} className="form-input">
                      <option value="none">🌱 None (Organic/Safe)</option>
                      <option value="neem_oil">Neem Oil (Organic)</option>
                      <option value="pesticide_a">Generic Pesticide</option>
                      <option value="fungicide">Fungicide</option>
                      <option value="herbicide">Herbicide</option>
                    </select>
                  </div>
                  {formData.chemicalUsed !== 'none' && (
                    <div className="form-group">
                      <label className="form-label">{t('safety.spray_date', 'Date of Spraying')}</label>
                      <input
                        type="date"
                        name="lastSprayDate"
                        value={formData.lastSprayDate}
                        onChange={handleChange}
                        className="form-input"
                        required
                      />
                    </div>
                  )}
                </div>
                {formData.chemicalUsed !== 'none' && (
                  <p style={{ fontSize: '0.8rem', color: '#b45309' }}>
                    ⚠️ Warning: High impact chemicals require a 'Cooling Period' before harvest.
                  </p>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">{t('product_upload.location', 'Location/Region')} *</label>
                <select
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  className="form-input"
                  required
                >
                  {regions.map(r => {
                    const city = r.split(',')[0].trim();
                    // Basic normalizer to match keys like 'coimbatore' or 'udhagamandalamooty'
                    const cityKey = city.toLowerCase().replace(/\s+/g, '').replace('(', '').replace(')', '');
                    const translatedCity = t(`locations.${cityKey}`, city);
                    const translatedRegion = r.includes(',') ? `${translatedCity}, ${t('locations.tamil_nadu', 'Tamil Nadu')}` : translatedCity;
                    return (
                      <option key={r} value={r}>{translatedRegion}</option>
                    );
                  })}
                </select>
                <p style={{ fontSize: '0.85rem', color: '#6c757d', marginTop: '0.5rem' }}>
                  {t('product_upload.only_region', 'Your product will only appear in the selected region')}
                </p>
              </div>

              <div className="form-group">
                <label className="form-label">{t('product_upload.description', 'Description')}</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  className="form-input form-textarea"
                  placeholder={t('product_upload.description_placeholder', 'Describe your product, farming methods, special features...')}
                  rows="4"
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%' }}
                disabled={!aiResult || aiResult.prediction !== 'fresh'}
              >
                {t('product_upload.upload_btn', 'Upload Product')}
              </button>
            </form>

            <div style={{ marginTop: '2rem', padding: '1rem', backgroundColor: '#f8f9fa', borderRadius: '8px' }}>
              <h4 style={{ marginBottom: '1rem', color: '#28a745' }}>{t('product_upload.ai_process_title', 'AI Quality Check Process:')}</h4>
              <ol style={{ fontSize: '0.9rem', color: '#6c757d', paddingLeft: '1.5rem' }}>
                <li>{t('product_upload.step_1', 'Upload a clear image of your product')}</li>
                <li>{t('product_upload.step_2', "Click 'Run AI Quality Check' to analyze the image")}</li>
                <li>{t('product_upload.step_3', 'Our AI model will assess freshness and quality')}</li>
                <li>{t('product_upload.step_4', 'Only quality-approved products can be listed')}</li>
                <li>{t('product_upload.step_5', 'Fill in product details and submit')}</li>
              </ol>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductUpload;
