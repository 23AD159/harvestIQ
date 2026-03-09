import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import config from '../config';

const CropRecommendation = () => {
  const { t } = useTranslation();
  const [soilData, setSoilData] = useState({
    nitrogen: '',
    phosphorus: '',
    potassium: '',
    ph: '',
    temperature: '',
    rainfall: '',
    humidity: '',
    soilType: ''
  });
  const [recommendations, setRecommendations] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState('');

  const soilTypes = [
    'Clay', 'Loam', 'Sandy', 'Silt', 'Black Soil', 'Red Soil', 'Laterite', 'Mountain'
  ];

  useEffect(() => {
    // Get user data to pre-fill soil type if available
    const userData = localStorage.getItem('user');
    if (userData) {
      const user = JSON.parse(userData);
      if (user.soilType) {
        setSoilData(prev => ({ ...prev, soilType: user.soilType }));
      }
    }
  }, []);

  const handleChange = (e) => {
    setSoilData({
      ...soilData,
      [e.target.name]: e.target.value
    });
  };

  const analyzeSoil = async () => {
    // Validate required fields
    const requiredFields = ['nitrogen', 'phosphorus', 'potassium', 'ph', 'temperature', 'rainfall', 'humidity', 'soilType'];
    const missingFields = requiredFields.filter(field => !soilData[field]);

    if (missingFields.length > 0) {
      setError(`Please fill in all required fields: ${missingFields.join(', ')}`);
      return;
    }

    setIsAnalyzing(true);
    setError('');
    setRecommendations(null);

    try {
      // Get current season
      const month = new Date().getMonth() + 1;
      let season = 'monsoon';
      if (month >= 12 || month <= 2) season = 'winter';
      else if (month <= 5) season = 'summer';
      else if (month <= 9) season = 'monsoon';

      const currentSeason = season; // Keep for translation context

      // Call ML API
      const response = await fetch(config.endpoints.cropRecommendation, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...soilData,
          season: season
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to get recommendations');
      }

      const data = await response.json();

      if (data.success) {
        // Format ML recommendations for display
        const formattedRecs = {
          bestCrops: data.recommendations.map(rec => {
            const cropKey = rec.crop.toLowerCase().replace(/\s+/g, '');
            const translatedCrop = t(`crops.${cropKey}`, rec.crop);
            return `${translatedCrop} (${rec.confidence}% ${t('crop_rec.confidence', 'confidence')})`;
          }),
          suggestions: data.recommendations.map(rec => {
            const reasonKey = `crop_rec.reasons.${rec.crop}`;
            return t(reasonKey, {
              soil: t(`soil_types.${soilData.soilType}`),
              season: t(`seasons.${currentSeason}`),
              ph: soilData.ph,
              temperature: soilData.temperature,
              defaultValue: rec.reason
            });
          }),
          soilHealth: `${t('model_metadata.ml_model')}: ${data.model} (${data.accuracy} ${t('model_metadata.accuracy')})`,
          riskFactors: [],
          moderateCrops: []
        };
        setRecommendations(formattedRecs);
      } else {
        throw new Error('Invalid response from server');
      }

    } catch (err) {
      console.error('Error:', err);
      setError('Failed to analyze soil data. Using fallback logic...');

      // Fallback to simple recommendations if ML fails
      const fallbackRecs = generateFallbackRecommendations(soilData);
      setRecommendations(fallbackRecs);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const generateFallbackRecommendations = (data) => {
    // Simple fallback logic
    let bestCrops = [];

    if (data.soilType.toLowerCase().includes('loam')) {
      bestCrops = ['Rice', 'Wheat', 'Vegetables'];
    } else if (data.soilType.toLowerCase().includes('clay')) {
      bestCrops = ['Rice', 'Sugarcane', 'Cotton'];
    } else if (data.soilType.toLowerCase().includes('sandy')) {
      bestCrops = ['Groundnut', 'Potato', 'Onion'];
    } else {
      bestCrops = ['Rice', 'Maize', 'Wheat'];
    }

    return {
      bestCrops: bestCrops.map(crop => t(`crops.${crop.toLowerCase().replace(/\s+/g, '')}`, crop)),
      suggestions: [t('crop_rec.reasons.fallback', {
        soil: t(`soil_types.${data.soilType}`),
        season: t(`seasons.monsoon`), // Default or current
        defaultValue: `Recommended for ${data.soilType} soil`
      })],
      soilHealth: t('crop_rec.fallback.health', 'Using fallback recommendations'),
      riskFactors: [],
      moderateCrops: []
    };
  };



  return (
    <div style={{ padding: '4rem 0', minHeight: '80vh' }}>
      <div className="container">
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">🌾 {t('crop_rec.title')}</h2>
              <p>{t('crop_rec.subtitle')}</p>
            </div>

            {error && (
              <div className="alert alert-error">{error}</div>
            )}

            <div className="grid grid-2">
              {/* Soil Data Input Form */}
              <div>
                <h3 style={{ marginBottom: '1.5rem', color: '#28a745' }}>{t('crop_rec.soil_analysis')}</h3>

                <div className="form-group">
                  <label className="form-label">{t('crop_rec.nitrogen')} - ppm *</label>
                  <input
                    type="number"
                    name="nitrogen"
                    value={soilData.nitrogen}
                    onChange={handleChange}
                    className="form-input"
                    placeholder="0-300"
                    min="0"
                    max="300"
                    required
                  />
                  <small style={{ color: '#6c757d' }}>{t('crop_rec.typical_range')}: 50-200 ppm</small>
                </div>

                <div className="form-group">
                  <label className="form-label">{t('crop_rec.phosphorus')} - ppm *</label>
                  <input
                    type="number"
                    name="phosphorus"
                    value={soilData.phosphorus}
                    onChange={handleChange}
                    className="form-input"
                    placeholder="0-100"
                    min="0"
                    max="100"
                    required
                  />
                  <small style={{ color: '#6c757d' }}>{t('crop_rec.typical_range')}: 30-80 ppm</small>
                </div>

                <div className="form-group">
                  <label className="form-label">{t('crop_rec.potassium')} - ppm *</label>
                  <input
                    type="number"
                    name="potassium"
                    value={soilData.potassium}
                    onChange={handleChange}
                    className="form-input"
                    placeholder="0-200"
                    min="0"
                    max="200"
                    required
                  />
                  <small style={{ color: '#6c757d' }}>{t('crop_rec.typical_range')}: 50-150 ppm</small>
                </div>

                <div className="form-group">
                  <label className="form-label">{t('crop_rec.ph')} *</label>
                  <input
                    type="number"
                    name="ph"
                    value={soilData.ph}
                    onChange={handleChange}
                    className="form-input"
                    placeholder="4.0-9.0"
                    min="4.0"
                    max="9.0"
                    step="0.1"
                    required
                  />
                  <small style={{ color: '#6c757d' }}>{t('crop_rec.optimal_range')}: 6.0-7.5</small>
                </div>

                <div className="form-group">
                  <label className="form-label">{t('crop_rec.temperature')} (°C) *</label>
                  <input
                    type="number"
                    name="temperature"
                    value={soilData.temperature}
                    onChange={handleChange}
                    className="form-input"
                    placeholder="10-40"
                    min="10"
                    max="40"
                    required
                  />
                  <small style={{ color: '#6c757d' }}>{t('crop_rec.avg_temp', 'Average growing season temperature')}</small>
                </div>

                <div className="form-group">
                  <label className="form-label">{t('crop_rec.rainfall')} (mm/month) *</label>
                  <input
                    type="number"
                    name="rainfall"
                    value={soilData.rainfall}
                    onChange={handleChange}
                    className="form-input"
                    placeholder="0-500"
                    min="0"
                    max="500"
                    required
                  />
                  <small style={{ color: '#6c757d' }}>{t('crop_rec.avg_rainfall', 'Monthly average rainfall')}</small>
                </div>

                <div className="form-group">
                  <label className="form-label">{t('crop_rec.humidity')} (%) *</label>
                  <input
                    type="number"
                    name="humidity"
                    value={soilData.humidity}
                    onChange={handleChange}
                    className="form-input"
                    placeholder="20-90"
                    min="20"
                    max="90"
                    required
                  />
                  <small style={{ color: '#6c757d' }}>{t('crop_rec.avg_humidity', 'Average relative humidity')}</small>
                </div>

                <div className="form-group">
                  <label className="form-label">{t('crop_rec.soil_type')} *</label>
                  <select
                    name="soilType"
                    value={soilData.soilType}
                    onChange={handleChange}
                    className="form-input"
                    required
                  >
                    <option value="">{t('crop_rec.select_soil')}</option>
                    {soilTypes.map(type => (
                      <option key={type} value={type}>{t(`soil_types.${type}`)}</option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={analyzeSoil}
                  className="btn btn-primary"
                  disabled={isAnalyzing}
                  style={{ width: '100%' }}
                >
                  {isAnalyzing ? (
                    <>
                      <span className="spinner" style={{ width: '20px', height: '20px', margin: '0 0.5rem 0 0' }}></span>
                      {t('crop_rec.analyzing')}
                    </>
                  ) : (
                    `🔍 ${t('crop_rec.analyze_button')}`
                  )}
                </button>
              </div>

              {/* Recommendations Display */}
              <div>
                <h3 style={{ marginBottom: '1.5rem', color: '#28a745' }}>{t('crop_rec.ai_recommendations')}</h3>

                {!recommendations ? (
                  <div style={{
                    padding: '2rem',
                    textAlign: 'center',
                    backgroundColor: '#f8f9fa',
                    borderRadius: '8px',
                    color: '#6c757d'
                  }}>
                    <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🌱</div>
                    <p>{t('crop_rec.initial_instruction', 'Fill in your soil analysis data and click "Analyze" to get personalized crop recommendations.')}</p>
                  </div>
                ) : (
                  <div>
                    {/* Soil Health Score */}
                    <div className="card" style={{ marginBottom: '1rem' }}>
                      <h4 style={{ color: '#28a745', marginBottom: '0.5rem' }}>{t('crop_rec.soil_health')}</h4>
                      <p style={{ fontSize: '1.1rem' }}>{recommendations.soilHealth}</p>
                    </div>

                    {/* Best Crops */}
                    <div className="card" style={{ marginBottom: '1rem' }}>
                      <h4 style={{ color: '#28a745', marginBottom: '0.5rem' }}>🌾 {t('crop_rec.recommended_crops')}</h4>
                      <ul style={{ listStyle: 'none', padding: 0 }}>
                        {recommendations.bestCrops.map((crop, index) => (
                          <li key={index} style={{
                            padding: '0.5rem',
                            backgroundColor: '#d4edda',
                            marginBottom: '0.5rem',
                            borderRadius: '4px',
                            color: '#155724'
                          }}>
                            ✓ {crop}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Suggestions */}
                    <div className="card" style={{ marginBottom: '1rem' }}>
                      <h4 style={{ color: '#28a745', marginBottom: '0.5rem' }}>💡 {t('crop_rec.suggestions')}</h4>
                      <ul style={{ listStyle: 'none', padding: 0 }}>
                        {recommendations.suggestions.map((suggestion, index) => (
                          <li key={index} style={{
                            padding: '0.5rem',
                            backgroundColor: '#fff3cd',
                            marginBottom: '0.5rem',
                            borderRadius: '4px',
                            color: '#856404'
                          }}>
                            💡 {suggestion}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Risk Factors */}
                    {recommendations.riskFactors.length > 0 && (
                      <div className="card">
                        <h4 style={{ color: '#dc3545', marginBottom: '0.5rem' }}>⚠️ {t('crop_rec.risk_factors')}</h4>
                        <ul style={{ listStyle: 'none', padding: 0 }}>
                          {recommendations.riskFactors.map((risk, index) => (
                            <li key={index} style={{
                              padding: '0.5rem',
                              backgroundColor: '#f8d7da',
                              marginBottom: '0.5rem',
                              borderRadius: '4px',
                              color: '#721c24'
                            }}>
                              ⚠️ {risk}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Information Section */}
            <div style={{ marginTop: '2rem', padding: '1rem', backgroundColor: '#f8f9fa', borderRadius: '8px' }}>
              <h4 style={{ marginBottom: '1rem', color: '#28a745' }}>{t('crop_rec.how_it_works')}:</h4>
              <ol style={{ fontSize: '0.9rem', color: '#6c757d', paddingLeft: '1.5rem' }}>
                <li>{t('crop_rec.how_it_works_steps.1', 'Input your soil analysis data (NPK values, pH, temperature, etc.)')}</li>
                <li>{t('crop_rec.how_it_works_steps.2', 'Our AI system analyzes the data against optimal growing conditions')}</li>
                <li>{t('crop_rec.how_it_works_steps.3', 'Get personalized crop recommendations based on your soil profile')}</li>
                <li>{t('crop_rec.how_it_works_steps.4', 'Receive improvement suggestions to enhance soil health')}</li>
                <li>{t('crop_rec.how_it_works_steps.5', 'Understand risk factors that may affect crop yields')}</li>
              </ol>

              <div style={{ marginTop: '1rem', padding: '1rem', backgroundColor: 'white', borderRadius: '8px' }}>
                <h5 style={{ color: '#28a745', marginBottom: '0.5rem' }}>💡 {t('crop_rec.tips')}:</h5>
                <ul style={{ fontSize: '0.9rem', color: '#6c757d' }}>
                  <li>{t('crop_rec.tips_list.1', 'Use recent soil test results for accurate recommendations')}</li>
                  <li>{t('crop_rec.tips_list.2', 'Consider seasonal variations in temperature and rainfall')}</li>
                  <li>{t('crop_rec.tips_list.3', 'Regular soil testing helps track improvement over time')}</li>
                  <li>{t('crop_rec.tips_list.4', 'Combine AI recommendations with local farming expertise')}</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CropRecommendation;
