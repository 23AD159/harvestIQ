import React, { useState, useEffect } from 'react';

import { useTranslation } from 'react-i18next';

function VoiceSearch({ onSearch }) {
    const { t, i18n } = useTranslation();
    const [isListening, setIsListening] = useState(false);
    const [transcript, setTranscript] = useState('');
    const [recognition, setRecognition] = useState(null);
    const [isSupported, setIsSupported] = useState(true);

    useEffect(() => {
        // Check browser support
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            const recognitionInstance = new SpeechRecognition();

            recognitionInstance.continuous = false;
            recognitionInstance.interimResults = false;

            // Dynamic language support
            recognitionInstance.lang = i18n.language === 'ta' ? 'ta-IN' : 'en-IN';

            recognitionInstance.onresult = (event) => {
                const speechResult = event.results[0][0].transcript;
                setTranscript(speechResult);
                onSearch(speechResult);
                setIsListening(false);
            };

            recognitionInstance.onerror = (event) => {
                console.error('Speech recognition error:', event.error);
                setIsListening(false);
                if (event.error === 'not-allowed') {
                    alert(t('voice_search.microphone_denied', 'Microphone access denied. Please allow microphone access in browser settings.'));
                }
            };

            recognitionInstance.onend = () => {
                setIsListening(false);
            };

            setRecognition(recognitionInstance);
        } else {
            setIsSupported(false);
        }
    }, [onSearch, i18n.language, t]); // Re-initialize when language changes

    const startListening = () => {
        if (recognition) {
            setIsListening(true);
            setTranscript('');
            try {
                recognition.start();
            } catch (error) {
                console.error('Error starting recognition:', error);
                setIsListening(false);
            }
        } else {
            alert(t('voice_search.not_supported', 'Voice recognition not supported in this browser. Please use Chrome or Edge.'));
        }
    };

    const stopListening = () => {
        if (recognition) {
            recognition.stop();
            setIsListening(false);
        }
    };

    if (!isSupported) {
        return (
            <div style={{
                padding: '15px',
                backgroundColor: '#fff3cd',
                borderRadius: '10px',
                marginBottom: '20px',
                border: '1px solid #ffc107'
            }}>
                <p style={{ margin: 0, color: '#856404' }}>
                    ⚠️ {t('voice_search.not_supported', 'Voice search is not supported in this browser. Please use Chrome or Edge.')}
                </p>
            </div>
        );
    }

    return (
        <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '15px',
            padding: '15px',
            backgroundColor: '#f8f9fa',
            borderRadius: '10px',
            marginBottom: '20px',
            border: '2px solid #28a745'
        }}>
            <button
                onClick={isListening ? stopListening : startListening}
                style={{
                    padding: '15px 25px',
                    backgroundColor: isListening ? '#dc3545' : '#28a745',
                    color: 'white',
                    border: 'none',
                    borderRadius: '50px',
                    cursor: 'pointer',
                    fontSize: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
                    transition: 'all 0.3s',
                    fontWeight: '500'
                }}
                onMouseEnter={(e) => {
                    e.target.style.transform = 'scale(1.05)';
                }}
                onMouseLeave={(e) => {
                    e.target.style.transform = 'scale(1)';
                }}
            >
                {isListening ? (
                    <>
                        <span style={{ fontSize: '20px', animation: 'pulse 1s infinite' }}>🎤</span>
                        {t('voice_search.listening', 'Listening...')}
                    </>
                ) : (
                    <>
                        <span style={{ fontSize: '20px' }}>🎤</span>
                        {t('voice_search.button', 'Voice Search')}
                    </>
                )}
            </button>

            {transcript && (
                <div style={{
                    flex: 1,
                    padding: '10px 15px',
                    backgroundColor: 'white',
                    borderRadius: '5px',
                    border: '2px solid #28a745',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px'
                }}>
                    <span style={{ fontSize: '18px' }}>💬</span>
                    <div>
                        <strong style={{ color: '#28a745' }}>{t('voice_search.you_said', 'You said')}:</strong> "{transcript}"
                    </div>
                </div>
            )}

            <style>{`
        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.2); opacity: 0.8; }
        }
      `}</style>
        </div>
    );
}

export default VoiceSearch;
