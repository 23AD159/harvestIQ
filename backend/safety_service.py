from datetime import datetime, timedelta

# PHI (Pre-Harvest Interval) in Days
# This is how many days a farmer MUST wait after spraying before harvesting.
CHEMICAL_PHI_DATA = {
    "none": 0,
    "neem_oil": 1,        # Organic
    "pesticide_a": 5,     # Common synthetic
    "pesticide_b": 14,    # Strong synthetic
    "fungicide": 3,
    "herbicide": 10,
    "growth_promoter": 2
}

def check_spray_safety(harvest_date_str, last_spray_date_str, chemical_type):
    """
    Checks if the harvest date is safe given the chemical spray date.
    
    Args:
        harvest_date_str (str): YYYY-MM-DD
        last_spray_date_str (str): YYYY-MM-DD
        chemical_type (str): Key from CHEMICAL_PHI_DATA
        
    Returns:
        dict: { is_safe: bool, days_wait_needed: int, message: str }
    """
    if not last_spray_date_str or chemical_type == "none":
        return {
            "is_safe": True,
            "days_wait_needed": 0,
            "message": "✅ Chemical-Free / Safe to Harvest"
        }

    try:
        harvest = datetime.fromisoformat(harvest_date_str)
        spray = datetime.fromisoformat(last_spray_date_str)
        
        phi_days = CHEMICAL_PHI_DATA.get(chemical_type, 7) # Default to 7 if unknown
        
        safe_harvest_date = spray + timedelta(days=phi_days)
        
        if harvest >= safe_harvest_date:
            return {
                "is_safe": True,
                "days_wait_needed": 0,
                "message": "✅ Safe: Cooling period passed."
            }
        else:
            days_short = (safe_harvest_date - harvest).days
            return {
                "is_safe": False,
                "days_wait_needed": days_short,
                "message": f"⚠️ UNSAFE: Wait {days_short} more days before harvesting (Chemical Risk)."
            }
            
    except Exception as e:
        return { "is_safe": False, "message": f"Error validating dates: {e}" }
