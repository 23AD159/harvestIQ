"""
Prediction package for fresh vs rotten classification
"""

from .predictor import predict, get_predictor, FreshnessPredictor

__all__ = ['predict', 'get_predictor', 'FreshnessPredictor']
