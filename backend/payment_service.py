"""
Mock Payment Gateway Service
Simulates payment processing for college project demonstration
No real money, no bank details required
"""
import random
import string
from datetime import datetime

def generate_transaction_id():
    """Generate a mock transaction ID"""
    timestamp = datetime.now().strftime('%Y%m%d%H%M%S')
    random_suffix = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
    return f"TXN{timestamp}{random_suffix}"

def generate_order_id():
    """Generate a mock payment order ID"""
    timestamp = datetime.now().strftime('%Y%m%d%H%M%S')
    random_suffix = ''.join(random.choices(string.ascii_uppercase + string.digits, k=4))
    return f"PAY{timestamp}{random_suffix}"

def create_payment_order(amount, customer_email, order_id):
    """
    Create a mock payment order
    Returns payment order details
    """
    payment_order_id = generate_order_id()
    
    return {
        "success": True,
        "payment_order_id": payment_order_id,
        "amount": amount,
        "currency": "INR",
        "customer_email": customer_email,
        "order_id": order_id,
        "status": "created",
        "created_at": datetime.utcnow().isoformat()
    }

def verify_payment(payment_order_id, transaction_id, status):
    """
    Verify mock payment
    status: 'success' or 'failure'
    """
    if status == "success":
        return {
            "success": True,
            "payment_verified": True,
            "transaction_id": transaction_id,
            "payment_order_id": payment_order_id,
            "status": "paid",
            "message": "Payment successful",
            "verified_at": datetime.utcnow().isoformat()
        }
    else:
        return {
            "success": True,
            "payment_verified": False,
            "transaction_id": transaction_id,
            "payment_order_id": payment_order_id,
            "status": "failed",
            "message": "Payment failed",
            "verified_at": datetime.utcnow().isoformat()
        }
