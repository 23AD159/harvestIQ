"""
Notification service for email and SMS
Uses SendGrid for email, Twilio for SMS
"""

import os
from datetime import datetime

# Email Configuration
SENDGRID_API_KEY = os.getenv('SENDGRID_API_KEY', '')
FROM_EMAIL = os.getenv('FROM_EMAIL', 'noreply@farmfresh.com')

# SMS Configuration
TWILIO_ACCOUNT_SID = os.getenv('TWILIO_ACCOUNT_SID', '')
TWILIO_AUTH_TOKEN = os.getenv('TWILIO_AUTH_TOKEN', '')
TWILIO_PHONE = os.getenv('TWILIO_PHONE', '')

def send_email(to_email, subject, html_content):
    """Send email notification"""
    if not SENDGRID_API_KEY:
        print(f"📧 [DEMO MODE] Email to {to_email}: {subject}")
        return True
    
    try:
        from sendgrid import SendGridAPIClient
        from sendgrid.helpers.mail import Mail
        
        message = Mail(
            from_email=FROM_EMAIL,
            to_emails=to_email,
            subject=subject,
            html_content=html_content
        )
        sg = SendGridAPIClient(SENDGRID_API_KEY)
        response = sg.send(message)
        print(f"✅ Email sent to {to_email}")
        return True
    except Exception as e:
        print(f"❌ Email error: {e}")
        return False

def send_sms(to_phone, message):
    """Send SMS notification"""
    if not TWILIO_ACCOUNT_SID:
        print(f"📱 [DEMO MODE] SMS to {to_phone}: {message}")
        return True
    
    try:
        from twilio.rest import Client
        
        client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
        msg = client.messages.create(
            body=message,
            from_=TWILIO_PHONE,
            to=to_phone
        )
        print(f"✅ SMS sent to {to_phone}")
        return True
    except Exception as e:
        print(f"❌ SMS error: {e}")
        return False

# Notification templates

def notify_order_placed(customer_email, order_id, total_amount):
    """Notify customer of order confirmation"""
    subject = f"✅ Order Confirmed - {order_id}"
    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #28a745;">Thank you for your order!</h2>
        <p>Your order has been confirmed and will be delivered within 2 hours.</p>
        <div style="background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <p><strong>Order ID:</strong> {order_id}</p>
            <p><strong>Total Amount:</strong> ₹{total_amount}</p>
        </div>
        <p>Track your order at: <a href="http://localhost:3000/track" style="color: #28a745;">FarmFresh Track</a></p>
        <p style="color: #6c757d; font-size: 12px; margin-top: 30px;">Thank you for supporting local farmers!</p>
    </div>
    """
    send_email(customer_email, subject, html)

def notify_farmer_new_order(farmer_email, farmer_phone, product_name, quantity, customer_name):
    """Notify farmer of new order"""
    subject = f"🎉 New Order: {product_name}"
    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #28a745;">You have a new order!</h2>
        <div style="background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <p><strong>Product:</strong> {product_name}</p>
            <p><strong>Quantity:</strong> {quantity}</p>
            <p><strong>Customer:</strong> {customer_name}</p>
        </div>
        <p>Please prepare the product for pickup.</p>
        <p style="color: #6c757d; font-size: 12px; margin-top: 30px;">Login to view full order details.</p>
    </div>
    """
    send_email(farmer_email, subject, html)
    
    # Also send SMS
    sms_text = f"FarmFresh: New order for {quantity} of {product_name}. Login to view details."
    send_sms(farmer_phone, sms_text)

def notify_product_sold_out(farmer_email, farmer_phone, product_name):
    """Notify farmer when product is sold out"""
    subject = f"📦 Product Sold Out: {product_name}"
    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #28a745;">Congratulations!</h2>
        <p>Your <strong>{product_name}</strong> is now sold out.</p>
        <p>Upload more products to continue selling!</p>
        <p style="margin-top: 30px;">
            <a href="http://localhost:3000/upload-product" style="background: #28a745; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px;">Upload Product</a>
        </p>
    </div>
    """
    send_email(farmer_email, subject, html)
    send_sms(farmer_phone, f"FarmFresh: Your {product_name} is sold out! Upload more to continue selling.")

def notify_freshness_alert(farmer_email, farmer_phone, product_name, days_old):
    """Alert farmer about product freshness"""
    subject = f"⚠️ Freshness Alert: {product_name}"
    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #ffc107;">⚠️ Freshness Alert</h2>
        <p>Your <strong>{product_name}</strong> is {days_old} days old.</p>
        <p>Consider:</p>
        <ul>
            <li>Reducing the price for quick sale</li>
            <li>Removing from listing if quality is poor</li>
        </ul>
        <p style="color: #6c757d; font-size: 12px; margin-top: 30px;">This is an automated alert to help you manage inventory.</p>
    </div>
    """
    send_email(farmer_email, subject, html)
    
    if days_old > 7:
        send_sms(farmer_phone, f"FarmFresh Alert: {product_name} is {days_old} days old. Please check quality.")

def notify_order_shipped(customer_email, order_id):
    """Notify customer when order is shipped"""
    subject = f"🚚 Order Shipped - {order_id}"
    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #28a745;">Your order is on the way!</h2>
        <p>Order <strong>{order_id}</strong> has been shipped and will arrive soon.</p>
        <p style="margin-top: 30px;">
            <a href="http://localhost:3000/track" style="background: #28a745; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px;">Track Order</a>
        </p>
    </div>
    """
    send_email(customer_email, subject, html)

def notify_order_delivered(customer_email, order_id):
    """Notify customer when order is delivered"""
    subject = f"✅ Order Delivered - {order_id}"
    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #28a745;">Order Delivered!</h2>
        <p>Your order <strong>{order_id}</strong> has been delivered.</p>
        <p>We hope you enjoy your fresh farm products!</p>
        <p style="margin-top: 30px;">
            <a href="http://localhost:3000/products" style="background: #28a745; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px;">Shop Again</a>
        </p>
        <p style="color: #6c757d; font-size: 12px; margin-top: 30px;">Thank you for supporting local farmers!</p>
    </div>
    """
    send_email(customer_email, subject, html)
