import os
import joblib
import json
import urllib.request
import urllib.parse
import pandas as pd
import numpy as np
from datetime import datetime
from django.conf import settings

# =====================================================================
# 1. HYPER-DENSE KARNATAKA AREA-WISE MICRO-GRID REGISTRY (26 NODES)
# =====================================================================

ZONE_REGISTRY = {
    "Karnataka": {
        # --- BENGALURU METRO & INDUSTRIAL NODES ---
        "KA_BLR_WHITEFIELD": {
            "name": "Whitefield IT & Tech Park Corridor (Bengaluru)",
            "type": "URBAN_DEMAND", "lat": 12.9698, "lon": 77.7499,
            "demand_share": 0.12, "solar_cap_mw": 150, "wind_cap_mw": 0, "primary_resource": "NONE",
            "description": "High commercial cooling demand & tech park baseload draw."
        },
        "KA_BLR_ELECTRONICCITY": {
            "name": "Electronic City IT Hub (Bengaluru South)",
            "type": "URBAN_DEMAND", "lat": 12.8452, "lon": 77.6602,
            "demand_share": 0.10, "solar_cap_mw": 200, "wind_cap_mw": 0, "primary_resource": "NONE",
            "description": "Continuous 24/7 data center & electronics manufacturing demand."
        },
        "KA_BLR_PEENYA": {
            "name": "Peenya Industrial Estate (Bengaluru West)",
            "type": "URBAN_DEMAND", "lat": 13.0285, "lon": 77.5197,
            "demand_share": 0.08, "solar_cap_mw": 250, "wind_cap_mw": 0, "primary_resource": "NONE",
            "description": "South Asia's largest industrial estate with heavy machinery motor loads."
        },
        "KA_BLR_YELAHANKA": {
            "name": "Yelahanka & Devanahalli Airport Corridor",
            "type": "URBAN_DEMAND", "lat": 13.1007, "lon": 77.5963,
            "demand_share": 0.06, "solar_cap_mw": 350, "wind_cap_mw": 50, "primary_resource": "NONE",
            "description": "International airport infrastructure & commercial expansion corridor."
        },

        # --- CENTRAL RENEWABLE BELT (TUMKUR, CHITRADURGA, DAVANAGERE) ---
        "KA_PAVAGADA_NORTH": {
            "name": "Pavagada Mega Solar Park Block A (Tumkur)",
            "type": "SOLAR_GENERATION", "lat": 14.1018, "lon": 77.2721,
            "demand_share": 0.02, "solar_cap_mw": 3500, "wind_cap_mw": 100, "primary_resource": "SOLAR",
            "description": "World-famous 2,050 MW solar park sector A. High GHI 5.6 kWh/m²/day."
        },
        "KA_PAVAGADA_SOUTH": {
            "name": "Pavagada Solar Extension Block B (Tumkur)",
            "type": "SOLAR_GENERATION", "lat": 14.0500, "lon": 77.2300,
            "demand_share": 0.02, "solar_cap_mw": 2300, "wind_cap_mw": 200, "primary_resource": "SOLAR",
            "description": "Arid salt flat solar expansion zone with high clear-sky index."
        },
        "KA_HIRIYUR": {
            "name": "Hiriyur Wind Pass & Substation (Chitradurga)",
            "type": "WIND_GENERATION", "lat": 13.9450, "lon": 76.6200,
            "demand_share": 0.02, "solar_cap_mw": 1200, "wind_cap_mw": 3800, "primary_resource": "WIND",
            "description": "Major transmission junction pooling wind power from Jogimatti hills."
        },
        "KA_CHITRADURGA_TOWN": {
            "name": "Jogimatti Wind Ridge (Chitradurga)",
            "type": "WIND_GENERATION", "lat": 14.2251, "lon": 76.3980,
            "demand_share": 0.02, "solar_cap_mw": 1700, "wind_cap_mw": 2400, "primary_resource": "WIND",
            "description": "Deccan plateau wind ridge with reliable seasonal monsoon wind speeds."
        },
        "KA_DAVANAGERE": {
            "name": "Davanagere Textile & Agro Grid Node",
            "type": "MIXED", "lat": 14.4644, "lon": 75.9218,
            "demand_share": 0.03, "solar_cap_mw": 900, "wind_cap_mw": 1100, "primary_resource": "SOLAR",
            "description": "Central textile manufacturing & agricultural pumping grid hub."
        },

        # --- VIJAYANAGARA & BALLARI HEAVY INDUSTRIAL COMPLEX ---
        "KA_HOSPETE": {
            "name": "Hospete JSW Steel Corridor (Vijayanagara)",
            "type": "HYBRID_GENERATION", "lat": 15.2689, "lon": 76.3909,
            "demand_share": 0.06, "solar_cap_mw": 2100, "wind_cap_mw": 1800, "primary_resource": "HYBRID",
            "description": "Heavy metallurgical industrial hub with co-located captive hybrid plants."
        },
        "KA_BALLARI_TOWN": {
            "name": "Ballari Thermal & Captive Solar Belt",
            "type": "HYBRID_GENERATION", "lat": 15.1394, "lon": 76.9214,
            "demand_share": 0.05, "solar_cap_mw": 1800, "wind_cap_mw": 1200, "primary_resource": "HYBRID",
            "description": "Mining & heavy industry cluster transitioning to green solar power."
        },
        "KA_KOPPAL_HUB": {
            "name": "Koppal 765kV Green Energy Transmission Pooling Hub",
            "type": "HYBRID_GENERATION", "lat": 15.3499, "lon": 76.1557,
            "demand_share": 0.02, "solar_cap_mw": 4100, "wind_cap_mw": 3500, "primary_resource": "HYBRID",
            "description": "Central inter-state transmission pooling station for northern wind/solar."
        },
        "KA_KUDLIGI": {
            "name": "Kudligi Wind Corridor",
            "type": "WIND_GENERATION", "lat": 14.9000, "lon": 76.3800,
            "demand_share": 0.01, "solar_cap_mw": 600, "wind_cap_mw": 2100, "primary_resource": "WIND",
            "description": "Mountain wind passage with steady southwest winds."
        },

        # --- NORTH-WESTERN WIND & AGRI BELT ---
        "KA_GADAG_PASS": {
            "name": "Gadag High-Velocity Wind Pass",
            "type": "WIND_GENERATION", "lat": 15.4308, "lon": 75.6338,
            "demand_share": 0.02, "solar_cap_mw": 1200, "wind_cap_mw": 4800, "primary_resource": "WIND",
            "description": "Continuous high-velocity wind ridges supplying agricultural feeders."
        },
        "KA_HUBBALLI": {
            "name": "Hubballi-Dharwad Logistics & Commercial Hub",
            "type": "URBAN_DEMAND", "lat": 15.3647, "lon": 75.1240,
            "demand_share": 0.04, "solar_cap_mw": 600, "wind_cap_mw": 400, "primary_resource": "NONE",
            "description": "North Karnataka's commercial epicenter with daytime commercial load."
        },
        "KA_BELAGAVI_NORTH": {
            "name": "Belagavi Chikkodi Ghats Wind Gap",
            "type": "WIND_GENERATION", "lat": 15.8497, "lon": 74.4977,
            "demand_share": 0.03, "solar_cap_mw": 900, "wind_cap_mw": 3900, "primary_resource": "WIND",
            "description": "High altitude gap in Western Ghats delivering monsoon wind power."
        },
        "KA_BAGALKOT": {
            "name": "Bagalkot Bio-Energy & Solar Basin",
            "type": "SOLAR_GENERATION", "lat": 16.1852, "lon": 75.6961,
            "demand_share": 0.02, "solar_cap_mw": 1400, "wind_cap_mw": 600, "primary_resource": "SOLAR",
            "description": "Sugarcane belt with co-generation & expanding agro-photovoltaic farms."
        },
        "KA_VIJAYAPURA": {
            "name": "Vijayapura (Bijapur) Dryland Solar Plains",
            "type": "SOLAR_GENERATION", "lat": 16.8302, "lon": 75.7100,
            "demand_share": 0.02, "solar_cap_mw": 3100, "wind_cap_mw": 800, "primary_resource": "SOLAR",
            "description": "Arid northern plains with maximum clear-sky solar radiation."
        },

        # --- NORTH-EASTERN THERMAL & SOLAR BELT ---
        "KA_RAICHUR": {
            "name": "Raichur Thermal & Solar Hybrid Complex",
            "type": "HYBRID_GENERATION", "lat": 16.2076, "lon": 77.3463,
            "demand_share": 0.03, "solar_cap_mw": 2800, "wind_cap_mw": 900, "primary_resource": "HYBRID",
            "description": "Major thermal plant transition zone integrating utility solar parks."
        },
        "KA_KALABURAGI_SOUTH": {
            "name": "Kalaburagi Cement Factory Solar Belt",
            "type": "SOLAR_GENERATION", "lat": 17.3297, "lon": 76.8343,
            "demand_share": 0.03, "solar_cap_mw": 2500, "wind_cap_mw": 100, "primary_resource": "SOLAR",
            "description": "Hot drylands powering heavy cement manufacturing plants."
        },
        "KA_YADGIR": {
            "name": "Yadgir Industrial & Solar Zone",
            "type": "SOLAR_GENERATION", "lat": 16.7616, "lon": 77.1378,
            "demand_share": 0.01, "solar_cap_mw": 1600, "wind_cap_mw": 50, "primary_resource": "SOLAR",
            "description": "High-radiation solar land bank with agricultural feeder solarization."
        },

        # --- SOUTHERN & COASTAL KARNATAKA AREA NODES ---
        "KA_MYSURU_CITY": {
            "name": "Mysuru Heritage & Clean Energy Hub",
            "type": "SOLAR_GENERATION", "lat": 12.2958, "lon": 76.6394,
            "demand_share": 0.04, "solar_cap_mw": 1800, "wind_cap_mw": 300, "primary_resource": "SOLAR",
            "description": "Southern urban & tourism hub with distributed solar feeder networks."
        },
        "KA_MANDYA_AGRI": {
            "name": "Mandya Agri-Pump Solar Feeder Belt",
            "type": "SOLAR_GENERATION", "lat": 12.5218, "lon": 76.8951,
            "demand_share": 0.02, "solar_cap_mw": 1100, "wind_cap_mw": 100, "primary_resource": "SOLAR",
            "description": "Irrigation pump feeder solarization under PM-KUSUM scheme."
        },
        "KA_HASSAN": {
            "name": "Hassan SEZ & Substation Hub",
            "type": "MIXED", "lat": 13.0072, "lon": 76.0968,
            "demand_share": 0.02, "solar_cap_mw": 800, "wind_cap_mw": 1200, "primary_resource": "WIND",
            "description": "Special Economic Zone with western ghat foothill wind potential."
        },
        "KA_MANGALURU_PORT": {
            "name": "Mangaluru Port & MRPL Refinery Cluster",
            "type": "URBAN_DEMAND", "lat": 12.9141, "lon": 74.8560,
            "demand_share": 0.04, "solar_cap_mw": 400, "wind_cap_mw": 200, "primary_resource": "NONE",
            "description": "Heavy coastal refinery & port facility with high humidity cooling load."
        },
        "KA_UDUPI": {
            "name": "Udupi Coastal Power & Solar Zone",
            "type": "MIXED", "lat": 13.3409, "lon": 74.7421,
            "demand_share": 0.02, "solar_cap_mw": 500, "wind_cap_mw": 300, "primary_resource": "SOLAR",
            "description": "Coastal power station transition area."
        }
    },
    "Maharashtra": {
        "MH_MUMBAI": {
            "name": "Mumbai-Pune Metro Corridor",
            "type": "URBAN_DEMAND", "lat": 19.0760, "lon": 72.8777,
            "demand_share": 0.45, "solar_cap_mw": 300, "wind_cap_mw": 50, "primary_resource": "NONE",
            "description": "High-density urban & industrial consumption sink."
        },
        "MH_MARATHWADA": {
            "name": "Marathwada Solar Belt (Solapur/Latur)",
            "type": "SOLAR_GENERATION", "lat": 17.6599, "lon": 75.9064,
            "demand_share": 0.20, "solar_cap_mw": 4200, "wind_cap_mw": 450, "primary_resource": "SOLAR",
            "description": "High solar irradiance (GHI), dry plateau."
        },
        "MH_SATARA": {
            "name": "Western Ghats Wind Corridor (Satara/Sangli)",
            "type": "WIND_GENERATION", "lat": 17.6805, "lon": 73.9897,
            "demand_share": 0.15, "solar_cap_mw": 400, "wind_cap_mw": 4200, "primary_resource": "WIND",
            "description": "Mountainous wind passes with stable wind corridors."
        },
        "MH_VIDARBHA": {
            "name": "Vidarbha Industrial Hub (Nagpur)",
            "type": "MIXED", "lat": 21.1458, "lon": 79.0882,
            "demand_share": 0.20, "solar_cap_mw": 1100, "wind_cap_mw": 500, "primary_resource": "SOLAR",
            "description": "Inland industrial hub."
        }
    },
    "Gujarat": {
        "GJ_KUTCH": {
            "name": "Kutch Hybrid Park (Khavda)",
            "type": "HYBRID_GENERATION", "lat": 23.8340, "lon": 69.8360,
            "demand_share": 0.15, "solar_cap_mw": 7500, "wind_cap_mw": 6800, "primary_resource": "HYBRID",
            "description": "World-class mega renewable park."
        },
        "GJ_AHMEDABAD": {
            "name": "Ahmedabad-Vadodara Industrial Belt",
            "type": "URBAN_DEMAND", "lat": 23.0225, "lon": 72.5714,
            "demand_share": 0.50, "solar_cap_mw": 1200, "wind_cap_mw": 800, "primary_resource": "NONE",
            "description": "Heavy industrial load center."
        },
        "GJ_SAURASHTRA": {
            "name": "Saurashtra Coastal Wind Zone (Rajkot)",
            "type": "WIND_GENERATION", "lat": 22.3039, "lon": 70.8022,
            "demand_share": 0.35, "solar_cap_mw": 3300, "wind_cap_mw": 3900, "primary_resource": "WIND",
            "description": "Strong Arabian Sea coastal winds."
        }
    },
    "Tamil_Nadu": {
        "TN_MUPPANDAL": {
            "name": "Muppandal Wind Pass",
            "type": "WIND_GENERATION", "lat": 8.2577, "lon": 77.5344,
            "demand_share": 0.20, "solar_cap_mw": 1200, "wind_cap_mw": 7800, "primary_resource": "WIND",
            "description": "India's highest capacity factor wind farm pass."
        },
        "TN_CHENNAI": {
            "name": "Chennai Industrial Coast",
            "type": "URBAN_DEMAND", "lat": 13.0827, "lon": 80.2707,
            "demand_share": 0.45, "solar_cap_mw": 1500, "wind_cap_mw": 400, "primary_resource": "NONE",
            "description": "Automotive & tech manufacturing hub."
        },
        "TN_KAMUTHI": {
            "name": "Kamuthi Solar Zone",
            "type": "SOLAR_GENERATION", "lat": 9.3512, "lon": 78.3840,
            "demand_share": 0.35, "solar_cap_mw": 5300, "wind_cap_mw": 2300, "primary_resource": "SOLAR",
            "description": "High clear-sky solar days."
        }
    },
    "Uttar_Pradesh": {
        "UP_NOIDA": {
            "name": "Noida-Ghaziabad NCR Cluster",
            "type": "URBAN_DEMAND", "lat": 28.5355, "lon": 77.3910,
            "demand_share": 0.40, "solar_cap_mw": 600, "wind_cap_mw": 0, "primary_resource": "NONE",
            "description": "NCR urban megacity."
        },
        "UP_BUNDELKHAND": {
            "name": "Bundelkhand Solar Belt",
            "type": "SOLAR_GENERATION", "lat": 25.4484, "lon": 78.5685,
            "demand_share": 0.30, "solar_cap_mw": 2100, "wind_cap_mw": 0, "primary_resource": "SOLAR",
            "description": "High-radiation solar land zone."
        },
        "UP_LUCKNOW": {
            "name": "Central UP Agricultural & Urban Belt",
            "type": "MIXED", "lat": 26.8467, "lon": 80.9462,
            "demand_share": 0.30, "solar_cap_mw": 300, "wind_cap_mw": 0, "primary_resource": "SOLAR",
            "description": "Agricultural pumping and urban mix."
        }
    }
}

STATE_MAP = {
    "KA": "Karnataka", "MH": "Maharashtra", "GJ": "Gujarat",
    "TN": "Tamil_Nadu", "UP": "Uttar_Pradesh"
}

RENEWABLE_CAPACITY_MW = {
    'Karnataka': {'solar': 9500, 'wind': 6500},
    'Maharashtra': {'solar': 5500, 'wind': 5200},
    'Gujarat': {'solar': 12000, 'wind': 11500},
    'Tamil_Nadu': {'solar': 8000, 'wind': 10500},
    'Uttar_Pradesh': {'solar': 3000, 'wind': 0}
}

def get_zones_for_state(state_name_or_code):
    state_name = STATE_MAP.get(state_name_or_code, state_name_or_code)
    return ZONE_REGISTRY.get(state_name, {})

def get_zone_by_id(zone_id):
    for state_name, zones in ZONE_REGISTRY.items():
        if zone_id in zones:
            data = zones[zone_id].copy()
            data['zone_id'] = zone_id
            data['state'] = state_name
            return data
    return None

def get_all_zones_flat():
    flat = []
    for state_name, zones in ZONE_REGISTRY.items():
        for zid, zdata in zones.items():
            item = zdata.copy()
            item['zone_id'] = zid
            item['state'] = state_name
            flat.append(item)
    return flat

# =====================================================================
# 2. DYNAMIC GEOCODING & DEEP AREA ANALYSIS (FOR ANY AREA IN INDIA)
# =====================================================================

def fetch_live_weather_by_coords(lat: float, lon: float):
    """Fetches live 24-hour weather telematics from Open-Meteo for exact coordinates."""
    url = f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&hourly=shortwave_radiation,windspeed_80m,windspeed_120m,temperature_2m,cloudcover&forecast_days=1&timezone=Asia/Kolkata"
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    try:
        response = urllib.request.urlopen(req, timeout=5).read()
        data = json.loads(response)
        hourly = data['hourly']
        df = pd.DataFrame(hourly)
        df['time'] = pd.to_datetime(df['time'])
        return df
    except Exception as e:
        print(f"Error fetching live weather for coords ({lat}, {lon}): {e}")
        return None

def search_area_geocoding(query_str: str):
    """
    Searches for ANY village, PIN code, neighborhood, landmark, or lat/lon coordinates in India & globally.
    """
    query_str = query_str.strip()
    parsed = []
    seen_coords = set()

    # 0. Check if query is direct Lat, Lon coordinates (e.g. "12.97, 77.59" or "14.1 77.2")
    try:
        parts = query_str.replace(',', ' ').split()
        if len(parts) == 2:
            plat, plon = float(parts[0]), float(parts[1])
            if -90 <= plat <= 90 and -180 <= plon <= 180:
                return [{
                    "name": f"Location ({plat:.3f}, {plon:.3f})",
                    "state": "Custom Coords",
                    "country": "India",
                    "lat": plat,
                    "lon": plon,
                    "display_label": f"Coordinates ({plat:.3f}, {plon:.3f})"
                }]
    except (ValueError, TypeError):
        pass

    # 1. Primary: OpenStreetMap Nominatim (Finds PIN codes, villages, streets, landmarks)
    try:
        encoded_query = urllib.parse.quote(query_str)
        nom_url = f"https://nominatim.openstreetmap.org/search?q={encoded_query}&format=json&limit=5"
        req_nom = urllib.request.Request(nom_url, headers={'User-Agent': 'BharatGridIntelligence/2.0 (student-project)'})
        resp_nom = urllib.request.urlopen(req_nom, timeout=4).read()
        nom_data = json.loads(resp_nom)
        
        for item in nom_data:
            lat = round(float(item['lat']), 4)
            lon = round(float(item['lon']), 4)
            coord_key = (lat, lon)
            if coord_key not in seen_coords:
                seen_coords.add(coord_key)
                display_name = item.get('display_name', '')
                name_parts = [p.strip() for p in display_name.split(',')]
                short_name = name_parts[0]
                region = name_parts[-2] if len(name_parts) >= 2 else "India"
                parsed.append({
                    "name": short_name,
                    "state": region,
                    "country": "India",
                    "lat": float(item['lat']),
                    "lon": float(item['lon']),
                    "display_label": f"{short_name}, {region}"
                })
    except Exception as e:
        print(f"Nominatim Geocoding error for '{query_str}': {e}")

    # 2. Secondary: Open-Meteo Geocoding
    try:
        encoded_query = urllib.parse.quote(query_str)
        url = f"https://geocoding-api.open-meteo.com/v1/search?name={encoded_query}&count=5&language=en&format=json"
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        response = urllib.request.urlopen(req, timeout=3).read()
        data = json.loads(response)
        results = data.get('results', [])
        
        for r in results:
            lat = round(r.get('latitude'), 4)
            lon = round(r.get('longitude'), 4)
            coord_key = (lat, lon)
            if coord_key not in seen_coords:
                seen_coords.add(coord_key)
                parsed.append({
                    "name": r.get('name'),
                    "state": r.get('admin1', r.get('country', '')),
                    "country": r.get('country', ''),
                    "lat": float(r.get('latitude')),
                    "lon": float(r.get('longitude')),
                    "display_label": f"{r.get('name')}, {r.get('admin1', r.get('country', ''))}"
                })
    except Exception as e:
        print(f"Open-Meteo Geocoding error for '{query_str}': {e}")

    return parsed

def analyze_custom_coordinates(lat: float, lon: float, area_name: str = "Target Location"):
    """
    Fetches live weather telematics for ANY searched coordinates (neighborhood, taluk, or landmark)
    and computes a deep micro-grid analysis report.
    """
    hourly = fetch_live_weather_by_coords(lat, lon)
    now = datetime.now()
    
    if hourly is None or hourly.empty:
        avg_ghi = 480.0
        avg_temp = 28.5
        avg_cloud = 20.0
        avg_wind_speed = 18.5
    else:
        current_hour_str = now.strftime('%Y-%m-%dT%H:00')
        try:
            current_data = hourly[hourly['time'] >= pd.to_datetime(current_hour_str)].iloc[0]
        except (IndexError, KeyError, TypeError, NameError):
            current_data = hourly.iloc[-1]
            
        avg_ghi = float(current_data['shortwave_radiation'])
        avg_temp = float(current_data['temperature_2m'])
        avg_cloud = float(current_data['cloudcover'])
        avg_wind_speed = float(current_data['windspeed_120m'])

    # Physics calculations
    temp_derating = 1 - 0.004 * max(0, avg_temp - 25)
    solar_cf = (avg_ghi / 1000) * temp_derating * 0.80
    
    wind_ms = avg_wind_speed / 3.6
    if wind_ms < 3.0: wind_cf = 0.0
    elif wind_ms < 12.0: wind_cf = min(((wind_ms - 3.0) / 9.0)**3 * 0.45, 0.45)
    else: wind_cf = 0.45

    # Scores
    solar_score = round(min(98.0, max(10.0, (avg_ghi / 300.0) * 50.0 + (100 - avg_cloud) * 0.3)), 1)
    wind_score = round(min(98.0, max(5.0, (wind_ms / 12.0) * 85.0)), 1)

    if solar_score > 75 and wind_score > 75:
        recommendation = "PRIME HYBRID (SOLAR + WIND + BESS)"
        best_resource = "HYBRID"
    elif solar_score >= wind_score and solar_score > 50:
        recommendation = "UTILITY / ROOFTOP SOLAR EXPANSION"
        best_resource = "SOLAR"
    elif wind_score > solar_score and wind_score > 50:
        recommendation = "HIGH-VELOCITY WIND CORRIDOR"
        best_resource = "WIND"
    else:
        recommendation = "ROOFTOP BESS & DEMAND RESPONSE"
        best_resource = "BESS"

    # 10 MW pilot deployment impact
    annual_clean_kwh = 10 * (0.22 if best_resource == 'SOLAR' else 0.35) * 8760 * 1000
    annual_co2_tons = round(annual_clean_kwh * 0.82 / 1000, 0)
    annual_savings_cr = round(annual_clean_kwh * (4.50 - 2.40) / 1e7, 2)

    return {
        "area_name": area_name,
        "lat": lat, "lon": lon,
        "telemetry": {
            "temperature_c": round(avg_temp, 1),
            "solar_ghi_wm2": round(avg_ghi, 1),
            "wind_speed_120m_kmh": round(avg_wind_speed, 1),
            "cloud_cover_pct": round(avg_cloud, 1)
        },
        "suitability": {
            "solar_score": solar_score,
            "wind_score": wind_score,
            "best_resource": best_resource,
            "recommendation": recommendation,
            "solar_capacity_factor_pct": round(max(0, solar_cf) * 100, 1),
            "wind_capacity_factor_pct": round(wind_cf * 100, 1)
        },
        "pilot_10mw_impact": {
            "annual_co2_offset_tons": int(annual_co2_tons),
            "annual_savings_cr": annual_savings_cr,
            "capex_estimate_cr": round(10 * (0.45 if best_resource == 'SOLAR' else 0.65), 2),
            "payback_years": round((10 * (0.45 if best_resource == 'SOLAR' else 0.65)) / annual_savings_cr, 1) if annual_savings_cr > 0 else 0.0
        }
    }

def simulate_custom_area_project(lat: float, lon: float, add_solar_mw: float = 50.0, add_wind_mw: float = 20.0, add_bess_mwh: float = 100.0, area_name: str = "Custom Area"):
    """
    Fetches LIVE satellite weather for ANY searched (lat, lon) and simulates a custom user-deployed
    micro-grid project (Solar MW + Wind MW + BESS MWh) with 24-hour hour-by-hour power curves and AI Reasoning.
    """
    hourly = fetch_live_weather_by_coords(lat, lon)
    if hourly is None or hourly.empty:
        return {"error": f"Unable to fetch live satellite data for {area_name}"}

    # CAPEX & Tariff Constants
    CAPEX_SOLAR_CR_PER_MW = 0.45
    CAPEX_WIND_CR_PER_MW = 0.65
    CAPEX_BESS_CR_PER_MWH = 0.85
    THERMAL_TARIFF = 4.50
    RENEWABLE_TARIFF = 2.40
    PEAK_THERMAL_TARIFF = 8.50
    CO2_FACTOR = 0.82

    total_capex_cr = round(add_solar_mw * CAPEX_SOLAR_CR_PER_MW + add_wind_mw * CAPEX_WIND_CR_PER_MW + add_bess_mwh * CAPEX_BESS_CR_PER_MWH, 2)

    # 24-Hour Timeline Generation using Live Weather
    timeline_24h = []
    total_solar_kwh_24h = 0.0
    total_wind_kwh_24h = 0.0
    total_bess_discharged_mwh = 0.0
    
    max_bess_power_mw = add_bess_mwh / 4.0 if add_bess_mwh > 0 else 0.0
    current_soc_mwh = add_bess_mwh * 0.20

    avg_area_demand_mw = max(10.0, (add_solar_mw * 0.20 + add_wind_mw * 0.30 + 15.0))

    rows = hourly.head(24)
    for i, (_, row) in enumerate(rows.iterrows()):
        dt = pd.to_datetime(row['time'])
        hour_label = dt.strftime('%H:00')
        hour_num = dt.hour

        ghi = float(row['shortwave_radiation'])
        temp = float(row['temperature_2m'])
        wind_speed_120m = float(row['windspeed_120m'])

        # Solar output calculation
        temp_derating = 1 - 0.004 * max(0, temp - 25)
        solar_cf = (ghi / 1000) * temp_derating * 0.80
        solar_mw = add_solar_mw * max(0, solar_cf)

        # Wind output calculation
        wind_ms = wind_speed_120m / 3.6
        if wind_ms < 3.0: wind_cf = 0.0
        elif wind_ms < 12.0: wind_cf = min(((wind_ms - 3.0) / 9.0)**3 * 0.45, 0.45)
        else: wind_cf = 0.45
        wind_mw = add_wind_mw * wind_cf

        total_solar_kwh_24h += solar_mw * 1000
        total_wind_kwh_24h += wind_mw * 1000

        # Estimated local demand curve
        diurnal_mult = 1.0 + 0.35 * np.sin((hour_num - 6) * np.pi / 12)
        demand_mw = avg_area_demand_mw * max(0.6, diurnal_mult)

        re_gen_mw = solar_mw + wind_mw
        net_deficit_mw = demand_mw - re_gen_mw

        # BESS charging/discharging logic
        bess_action = "IDLE"
        bess_mw = 0.0
        if add_bess_mwh > 0:
            if (10 <= hour_num <= 15 and solar_mw > demand_mw * 0.4) or net_deficit_mw < 0:
                charge_possible = min(max_bess_power_mw, add_bess_mwh - current_soc_mwh)
                if charge_possible > 1.0:
                    bess_action = "CHARGING"
                    bess_mw = -round(charge_possible, 1)
                    current_soc_mwh += charge_possible * 0.92
            elif 18 <= hour_num <= 21 and net_deficit_mw > 0 and current_soc_mwh > 5.0:
                discharge_possible = min(max_bess_power_mw, net_deficit_mw, current_soc_mwh)
                if discharge_possible > 1.0:
                    bess_action = "DISCHARGING"
                    bess_mw = round(discharge_possible, 1)
                    current_soc_mwh -= discharge_possible
                    total_bess_discharged_mwh += discharge_possible

        current_soc_mwh = min(max(0, current_soc_mwh), add_bess_mwh)
        soc_pct = round((current_soc_mwh / add_bess_mwh) * 100, 1) if add_bess_mwh > 0 else 0.0

        timeline_24h.append({
            "hour": hour_label,
            "demand_mw": round(demand_mw, 1),
            "solar_mw": round(solar_mw, 1),
            "wind_mw": round(wind_mw, 1),
            "re_total_mw": round(re_gen_mw, 1),
            "net_deficit_mw": round(max(0, net_deficit_mw), 1),
            "bess_mw": bess_mw,
            "bess_action": bess_action,
            "bess_soc_pct": soc_pct
        })

    # Annual Projections
    annual_re_kwh = (total_solar_kwh_24h + total_wind_kwh_24h) * 365
    annual_fuel_savings_cr = round(annual_re_kwh * (THERMAL_TARIFF - RENEWABLE_TARIFF) / 1e7, 2)
    annual_bess_arbitrage_cr = round((total_bess_discharged_mwh * 365 * 1000 * (PEAK_THERMAL_TARIFF - RENEWABLE_TARIFF)) / 1e7, 2)
    total_annual_savings_cr = round(annual_fuel_savings_cr + annual_bess_arbitrage_cr, 2)
    daily_savings_lakhs = round((total_annual_savings_cr * 100) / 365, 2)

    annual_co2_offset_tons = int(annual_re_kwh * CO2_FACTOR / 1000)
    payback_years = round(total_capex_cr / total_annual_savings_cr, 1) if total_annual_savings_cr > 0 else 0.0

    # AI Natural Language Reasoning Synthesis
    avg_ghi = float(rows['shortwave_radiation'].mean())
    avg_temp = float(rows['temperature_2m'].mean())
    avg_wind = float(rows['windspeed_120m'].mean())

    ai_reasoning = (
        f"AI Grid Diagnostic for {area_name}: Live satellite telematics show an average GHI of {avg_ghi:.0f} W/m² "
        f"and 120m wind speed of {avg_wind:.1f} km/h at ambient temperature {avg_temp:.1f}°C. "
    )
    if add_solar_mw > 0 and avg_ghi > 400:
        ai_reasoning += f"Solar radiation yields strong daytime capacity factor. "
    if add_wind_mw > 0 and avg_wind > 20:
        ai_reasoning += f"High wind speeds deliver valuable evening power. "
    if add_bess_mwh > 0:
        ai_reasoning += f"Deploying {add_bess_mwh} MWh BESS captures peak solar surplus to displace expensive ₹8.50/kWh peak thermal power during 18:00-21:00. "
    
    ai_reasoning += f"Project yields ₹{daily_savings_lakhs} Lakhs/day in fiscal savings with a payback period of {payback_years} years."

    return {
        "area_name": area_name,
        "lat": lat, "lon": lon,
        "inputs": {"solar_mw": add_solar_mw, "wind_mw": add_wind_mw, "bess_mwh": add_bess_mwh},
        "financials": {
            "total_capex_cr": total_capex_cr,
            "daily_savings_lakhs": daily_savings_lakhs,
            "annual_savings_cr": total_annual_savings_cr,
            "payback_years": payback_years
        },
        "environmental": {"annual_co2_offset_tons": annual_co2_offset_tons},
        "telemetry_summary": {
            "avg_ghi_wm2": round(avg_ghi, 1),
            "avg_temp_c": round(avg_temp, 1),
            "avg_wind_kmh": round(avg_wind, 1)
        },
        "ai_reasoning": ai_reasoning,
        "timeline_24h": timeline_24h
    }

# =====================================================================
# 3. WEATHER & ML DATA INGESTION
# =====================================================================

def fetch_daily_weather_forecast(state, days=3):
    state_name = STATE_MAP.get(state, state)
    zones = get_zones_for_state(state_name)
    if zones:
        first_zone = list(zones.values())[0]
        lat, lon = first_zone['lat'], first_zone['lon']
    else:
        lat, lon = (14.1018, 77.2721)
        
    url = f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&daily=temperature_2m_mean,shortwave_radiation_sum&forecast_days={days}&timezone=Asia/Kolkata"
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    try:
        response = urllib.request.urlopen(req, timeout=5).read()
        data = json.loads(response)
        daily = data['daily']
        df = pd.DataFrame(daily)
        df['time'] = pd.to_datetime(df['time'])
        return df
    except Exception as e:
        print(f"Error fetching daily forecast for {state}: {e}")
        return None

# =====================================================================
# 4. ML MODEL PREDICTION & TIME LAGS
# =====================================================================

def load_ml_model(state):
    state_name = STATE_MAP.get(state, state)
    artifacts_dir = os.path.join(settings.BASE_DIR, 'grid_intelligence', 'ml', 'artifacts')
    model_path = os.path.join(artifacts_dir, f"{state_name}_ensemble.pkl")
    if os.path.exists(model_path):
        return joblib.load(model_path)
    return None

def get_latest_lags(state):
    state_name = STATE_MAP.get(state, state)
    processed_dir = os.path.join(settings.BASE_DIR, 'grid_intelligence', 'data', 'processed')
    filepath = os.path.join(processed_dir, f"{state_name}_features.parquet")
    if not os.path.exists(filepath):
        return [300] * 7
    df = pd.read_parquet(filepath, columns=['date', 'demand_mu']).sort_values('date')
    last_7_days = df['demand_mu'].tail(7).values.tolist()
    last_7_days.reverse()
    return last_7_days

def predict_today_demand(state):
    state_name = STATE_MAP.get(state, state)
    model = load_ml_model(state_name)
    if not model:
        return 450.0
        
    daily_weather = fetch_daily_weather_forecast(state_name, days=1)
    if daily_weather is None or daily_weather.empty:
        return 450.0
        
    temp_mean = daily_weather.iloc[0]['temperature_2m_mean']
    solar_sum = daily_weather.iloc[0]['shortwave_radiation_sum']
    
    cdd = max(temp_mean - 18.0, 0)
    hdd = max(18.0 - temp_mean, 0)
    today = datetime.now()
    month_sin = np.sin(2 * np.pi * today.month / 12)
    month_cos = np.cos(2 * np.pi * today.month / 12)
    
    lags = get_latest_lags(state_name)
    
    features = {
        '2m_temperature_mean': [temp_mean], 
        'surface_solar_radiation_downwards_mean': [solar_sum * 1000000],
        'total_cloud_cover_mean': [0.5],
        'wind_speed_10m': [5.0],
        'cdd': [cdd], 'hdd': [hdd],
        'day_of_week': [today.weekday()], 
        'day_of_year': [today.timetuple().tm_yday], 
        'month_sin': [month_sin], 'month_cos': [month_cos],
        'demand_lag_1': [lags[0]], 'demand_lag_2': [lags[1]], 
        'demand_lag_3': [lags[2]], 'demand_lag_7': [lags[6] if len(lags) >= 7 else lags[0]]
    }
    
    X = pd.DataFrame(features)
    pred_mu = model.predict(X)[0]
    return float(pred_mu)

# =====================================================================
# 5. LIVE RENEWABLE PULSE & ZONE TELEMETRY
# =====================================================================

def get_zone_live_pulse(zone_id):
    zone_data = get_zone_by_id(zone_id)
    if not zone_data:
        return {"error": f"Zone {zone_id} not found"}
        
    hourly = fetch_live_weather_by_coords(zone_data['lat'], zone_data['lon'])
    now = datetime.now()

    if hourly is None or hourly.empty:
        solar_mw = zone_data['solar_cap_mw'] * (0.65 if 9 <= now.hour <= 17 else 0.0)
        wind_mw = zone_data['wind_cap_mw'] * 0.35
        state_demand_mu = predict_today_demand(zone_data['state'])
        demand_mw = (state_demand_mu * 1000 / 24) * zone_data['demand_share']
        
        return {
            "zone_id": zone_id, "name": zone_data['name'], "state": zone_data['state'],
            "type": zone_data['type'], "lat": zone_data['lat'], "lon": zone_data['lon'],
            "timestamp": now.isoformat(),
            "weather": {"temperature_c": 29.5, "solar_ghi_wm2": 520.0, "wind_speed_120m_kmh": 18.5, "cloud_cover_pct": 20.0},
            "generation": {"solar_potential_mw": round(solar_mw, 1), "wind_potential_mw": round(wind_mw, 1), "total_renewable_mw": round(solar_mw + wind_mw, 1)},
            "demand": {"estimated_demand_mw": round(demand_mw, 1)},
            "grid": {"renewable_coverage_pct": round(min(100.0, ((solar_mw + wind_mw) / demand_mw) * 100 if demand_mw > 0 else 0), 1)}
        }
        
    current_hour_str = now.strftime('%Y-%m-%dT%H:00')
    try:
        current_data = hourly[hourly['time'] >= pd.to_datetime(current_hour_str)].iloc[0]
    except (IndexError, KeyError, TypeError, NameError):
        current_data = hourly.iloc[-1]
        
    ghi_wm2 = current_data['shortwave_radiation']
    temp_c = current_data['temperature_2m']
    wind_120m_kmh = current_data['windspeed_120m']
    
    solar_mw_cap = zone_data['solar_cap_mw']
    wind_mw_cap = zone_data['wind_cap_mw']
    
    temp_derating = 1 - 0.004 * max(0, temp_c - 25)
    solar_cf = (ghi_wm2 / 1000) * temp_derating * 0.80
    solar_current_mw = solar_mw_cap * max(0.0, solar_cf)
    
    wind_ms = wind_120m_kmh / 3.6
    if wind_ms < 3: wind_cf = 0
    elif wind_ms < 12: wind_cf = min(((wind_ms - 3) / 9.0)**3 * 0.45, 0.45)
    else: wind_cf = 0.45
    wind_current_mw = wind_mw_cap * wind_cf
    
    state_demand_mu = predict_today_demand(zone_data['state'])
    avg_state_demand_mw = (state_demand_mu * 1000) / 24
    zone_demand_mw = avg_state_demand_mw * zone_data['demand_share']
    
    total_re_mw = solar_current_mw + wind_current_mw
    coverage_pct = (total_re_mw / zone_demand_mw) * 100 if zone_demand_mw > 0 else 0
    
    return {
        "zone_id": zone_id, "name": zone_data['name'], "state": zone_data['state'],
        "type": zone_data['type'], "lat": zone_data['lat'], "lon": zone_data['lon'],
        "primary_resource": zone_data['primary_resource'], "description": zone_data['description'],
        "timestamp": current_data['time'].isoformat(),
        "weather": {
            "temperature_c": round(float(temp_c), 1),
            "solar_ghi_wm2": round(float(ghi_wm2), 1),
            "wind_speed_120m_kmh": round(float(wind_120m_kmh), 1),
            "cloud_cover_pct": round(float(current_data['cloudcover']), 1)
        },
        "generation": {
            "solar_potential_mw": round(float(solar_current_mw), 1),
            "wind_potential_mw": round(float(wind_current_mw), 1),
            "total_renewable_mw": round(float(total_re_mw), 1),
            "installed_solar_mw": solar_mw_cap, "installed_wind_mw": wind_mw_cap,
            "solar_capacity_factor_pct": round(float(max(0, solar_cf) * 100), 1),
            "wind_capacity_factor_pct": round(float(wind_cf * 100), 1)
        },
        "demand": {"estimated_demand_mw": round(float(zone_demand_mw), 1)},
        "grid": {
            "renewable_coverage_pct": round(float(min(100.0, coverage_pct)), 1),
            "deficit_mw": round(float(max(0, zone_demand_mw - total_re_mw)), 1)
        }
    }

def get_live_renewable_pulse(state_abbr):
    state = STATE_MAP.get(state_abbr, "Karnataka")
    state_zones = get_zones_for_state(state)
    
    total_solar_mw = 0.0
    total_wind_mw = 0.0
    total_demand_mw = 0.0
    zone_breakdown = []
    
    for zid, zdata in state_zones.items():
        zpulse = get_zone_live_pulse(zid)
        gen = zpulse.get('generation', {})
        dem = zpulse.get('demand', {})
        
        solar_mw = gen.get('solar_potential_mw', 0)
        wind_mw = gen.get('wind_potential_mw', 0)
        demand_mw = dem.get('estimated_demand_mw', 0)
        
        total_solar_mw += solar_mw
        total_wind_mw += wind_mw
        total_demand_mw += demand_mw
        
        zone_breakdown.append({
            "zone_id": zid, "name": zdata['name'],
            "solar_mw": solar_mw, "wind_mw": wind_mw, "demand_mw": demand_mw
        })
        
    predicted_demand_mu = predict_today_demand(state)
    avg_demand_mw = (predicted_demand_mu * 1000) / 24
    current_demand_mw = max(total_demand_mw, avg_demand_mw)
    
    total_renewable_mw = total_solar_mw + total_wind_mw
    coverage_pct = (total_renewable_mw / current_demand_mw) * 100 if current_demand_mw > 0 else 0

    THERMAL_COST = 4.50
    RENEWABLE_COST = 2.40
    CO2_FACTOR = 0.82

    renewable_kwh = total_renewable_mw * 1000
    daily_renewable_kwh = renewable_kwh * 24

    financial_savings_lakhs = round((THERMAL_COST - RENEWABLE_COST) * daily_renewable_kwh / 1e5, 2)
    financial_savings_cr = round(financial_savings_lakhs / 100, 2)
    carbon_offset_tons = round(daily_renewable_kwh * CO2_FACTOR / 1000, 1)

    deficit_mw = max(0, current_demand_mw - total_renewable_mw)
    blackout_risk = "LOW" if coverage_pct >= 80 else "MODERATE" if coverage_pct >= 50 else "HIGH"

    caps = RENEWABLE_CAPACITY_MW.get(state, {'solar': 9500, 'wind': 6500})

    return {
        "state": state,
        "timestamp": datetime.now().isoformat(),
        "weather": {"temperature_c": 28.5, "solar_ghi_wm2": 480.0, "wind_speed_120m_kmh": 16.5, "cloud_cover_pct": 25.0},
        "generation": {
            "solar_potential_mw": round(float(total_solar_mw), 1),
            "wind_potential_mw": round(float(total_wind_mw), 1),
            "total_renewable_mw": round(float(total_renewable_mw), 1),
            "installed_solar_mw": caps['solar'],
            "installed_wind_mw": caps['wind'],
            "solar_capacity_factor_pct": round((total_solar_mw / caps['solar']) * 100 if caps['solar'] > 0 else 0, 1),
            "wind_capacity_factor_pct": round((total_wind_mw / caps['wind']) * 100 if caps['wind'] > 0 else 0, 1)
        },
        "demand": {
            "predicted_daily_mu": round(float(predicted_demand_mu), 1),
            "current_estimated_mw": round(float(current_demand_mw), 1)
        },
        "grid": {
            "renewable_coverage_pct": round(float(coverage_pct), 1),
            "deficit_mw": round(float(deficit_mw), 1),
            "blackout_risk": blackout_risk,
            "status": "LIVE (Open-Meteo + ML)" if coverage_pct < 100 else "RENEWABLE SURPLUS"
        },
        "policy": {
            "daily_financial_savings_lakhs": financial_savings_lakhs,
            "daily_financial_savings_cr": financial_savings_cr,
            "daily_carbon_offset_tons": carbon_offset_tons,
            "clean_energy_share_pct": round(min(float(coverage_pct), 100), 1)
        },
        "zone_breakdown": zone_breakdown
    }

# =====================================================================
# 6. MARKET SUITABILITY ENGINE & INVESTMENT OPTIMIZER
# =====================================================================

def evaluate_zone_market(zone_data):
    lat, lon = zone_data['lat'], zone_data['lon']
    hourly = fetch_live_weather_by_coords(lat, lon)
    
    if hourly is None or hourly.empty:
        if zone_data['primary_resource'] == 'SOLAR': solar_score, wind_score = 88.5, 32.0
        elif zone_data['primary_resource'] == 'WIND': solar_score, wind_score = 45.0, 91.2
        elif zone_data['primary_resource'] == 'HYBRID': solar_score, wind_score = 89.0, 86.5
        else: solar_score, wind_score = 25.0, 15.0
        avg_ghi, avg_wind_speed = 450.0, 5.2
    else:
        avg_ghi = float(hourly['shortwave_radiation'].mean())
        avg_temp = float(hourly['temperature_2m'].mean())
        avg_cloud = float(hourly['cloudcover'].mean())
        avg_wind_speed = float(hourly['windspeed_120m'].mean())
        
        ghi_factor = min(100.0, (avg_ghi / 300.0) * 50.0)
        cloud_factor = max(0.0, (100.0 - avg_cloud) * 0.3)
        temp_derating_penalty = max(0.0, (avg_temp - 25.0) * 0.8)
        solar_raw = ghi_factor + cloud_factor - temp_derating_penalty
        if zone_data['type'] == 'URBAN_DEMAND': solar_raw *= 0.40
        solar_score = round(min(98.0, max(10.0, solar_raw)), 1)
        
        wind_ms = avg_wind_speed / 3.6
        if wind_ms < 3.0: wind_raw = wind_ms * 10.0
        elif wind_ms < 12.0: wind_raw = 30.0 + ((wind_ms - 3.0) / 9.0) * 65.0
        else: wind_raw = 95.0
        if zone_data['type'] == 'URBAN_DEMAND': wind_raw *= 0.15
        wind_score = round(min(98.0, max(5.0, wind_raw)), 1)
        
    if solar_score > 75 and wind_score > 75: recommendation, best_resource = "PRIME HYBRID (SOLAR + WIND + BESS)", "HYBRID"
    elif solar_score >= wind_score and solar_score > 50: recommendation, best_resource = "UTILITY SOLAR EXPANSION", "SOLAR"
    elif wind_score > solar_score and wind_score > 50: recommendation, best_resource = "HIGH-VELOCITY WIND CORRIDOR", "WIND"
    else: recommendation, best_resource = "DEMAND RESPONSE & ROOFTOP BESS", "BESS"
        
    thermal_displacement_mu_annual = 100 * (0.22 if best_resource == 'SOLAR' else 0.35) * 8760 / 1000
    co2_offset_tons_annual = round(thermal_displacement_mu_annual * 1e6 * 0.82 / 1000, 0)
    financial_savings_cr_annual = round(thermal_displacement_mu_annual * 1e6 * (4.50 - 2.40) / 1e7, 2)
    
    return {
        "zone_id": zone_data.get('zone_id', ''), "name": zone_data['name'], "type": zone_data['type'],
        "lat": zone_data['lat'], "lon": zone_data['lon'], "primary_resource": zone_data['primary_resource'],
        "solar_score": solar_score, "wind_score": wind_score,
        "recommendation": recommendation, "best_resource": best_resource,
        "telemetry": {"avg_ghi_wm2": round(avg_ghi, 1), "avg_wind_kmh": round(avg_wind_speed, 1)},
        "impact_per_100mw": {
            "annual_co2_offset_tons": int(co2_offset_tons_annual),
            "annual_savings_cr": financial_savings_cr_annual,
            "displaced_thermal_mu": round(thermal_displacement_mu_annual, 1)
        }
    }

def get_state_market_analysis(state_name_or_code):
    state_name = STATE_MAP.get(state_name_or_code, state_name_or_code)
    zones = get_zones_for_state(state_name)
    
    evaluated_zones = []
    total_solar_cap = 0
    total_wind_cap = 0
    
    for zid, zdata in zones.items():
        zcopy = zdata.copy()
        zcopy['zone_id'] = zid
        eval_res = evaluate_zone_market(zcopy)
        evaluated_zones.append(eval_res)
        total_solar_cap += zdata['solar_cap_mw']
        total_wind_cap += zdata['wind_cap_mw']
        
    evaluated_zones.sort(key=lambda x: max(x['solar_score'], x['wind_score']), reverse=True)
    top_solar_zone = max(evaluated_zones, key=lambda x: x['solar_score'])
    top_wind_zone = max(evaluated_zones, key=lambda x: x['wind_score'])
    
    return {
        "state": state_name,
        "total_zones": len(evaluated_zones),
        "existing_installed_capacity": {"solar_mw": total_solar_cap, "wind_mw": total_wind_cap},
        "top_solar_market": {"zone_name": top_solar_zone['name'], "score": top_solar_zone['solar_score']},
        "top_wind_market": {"zone_name": top_wind_zone['name'], "score": top_wind_zone['wind_score']},
        "zone_evaluations": evaluated_zones
    }

def optimize_investment_portfolio(state_name_or_code, budget_cr=1000.0):
    state_name = STATE_MAP.get(state_name_or_code, state_name_or_code)
    zones = get_zones_for_state(state_name)
    if not zones: return {"error": f"No zones found for state {state_name}"}
        
    candidates = []
    for zid, zdata in zones.items():
        zcopy = zdata.copy()
        zcopy['zone_id'] = zid
        eval_res = evaluate_zone_market(zcopy)
        
        if eval_res['solar_score'] > 30 and zdata['type'] != 'URBAN_DEMAND':
            roi_pct = ((0.22 * 8760 * 1000 * 2.10 / 1e7) / 0.45) * 100 * (eval_res['solar_score'] / 100)
            candidates.append({"zone_id": zid, "zone_name": zdata['name'], "technology": "SOLAR", "score": eval_res['solar_score'], "capex_per_unit": 0.45, "roi_pct": round(roi_pct, 1), "unit": "MW"})
            
        if eval_res['wind_score'] > 35 and zdata['type'] != 'URBAN_DEMAND':
            roi_pct = ((0.35 * 8760 * 1000 * 2.10 / 1e7) / 0.65) * 100 * (eval_res['wind_score'] / 100)
            candidates.append({"zone_id": zid, "zone_name": zdata['name'], "technology": "WIND", "score": eval_res['wind_score'], "capex_per_unit": 0.65, "roi_pct": round(roi_pct, 1), "unit": "MW"})
            
        if zdata['type'] in ['URBAN_DEMAND', 'MIXED']:
            roi_pct = ((1000 * 365 * (8.50 - 2.40) / 1e7) / 0.85) * 100
            candidates.append({"zone_id": zid, "zone_name": zdata['name'], "technology": "BESS", "score": 85.0, "capex_per_unit": 0.85, "roi_pct": round(roi_pct, 1), "unit": "MWh"})
            
    candidates.sort(key=lambda x: x['roi_pct'], reverse=True)
    
    remaining_budget = float(budget_cr)
    allocations = []
    total_annual_savings_cr = 0.0
    total_co2_reduction_tons = 0
    
    for cand in candidates:
        if remaining_budget <= 5.0: break
        max_spend = min(remaining_budget, budget_cr * 0.25)
        units_added = max_spend / cand['capex_per_unit']
        actual_spend = round(units_added * cand['capex_per_unit'], 2)
        remaining_budget -= actual_spend
        
        annual_savings = actual_spend * (cand['roi_pct'] / 100)
        co2_tons = units_added * (0.22 if cand['technology'] == 'SOLAR' else 0.35 if cand['technology'] == 'WIND' else 1.0) * 8760 * 1000 * 0.82 / 1000
        
        total_annual_savings_cr += annual_savings
        total_co2_reduction_tons += co2_tons
        
        allocations.append({
            "zone_id": cand['zone_id'], "zone_name": cand['zone_name'], "technology": cand['technology'],
            "allocated_capex_cr": actual_spend, "capacity_added": round(units_added, 1), "unit": cand['unit'],
            "projected_roi_pct": cand['roi_pct'], "annual_savings_cr": round(annual_savings, 2)
        })
        
    total_allocated_capex = round(budget_cr - remaining_budget, 2)
    payback_years = round(total_allocated_capex / total_annual_savings_cr, 1) if total_annual_savings_cr > 0 else 0.0
    
    if allocations:
        top_alloc = allocations[0]
        rec_text = (
            f"For optimal impact in {state_name}, allocate ₹{total_allocated_capex} Cr across {len(allocations)} targeted micro-zones. "
            f"Prioritize {top_alloc['technology']} deployment in {top_alloc['zone_name']} (yielding {top_alloc['projected_roi_pct']}% annual ROI). "
            f"This portfolio reduces thermal dependency by displacing ~{int(total_co2_reduction_tons):,} tons of CO₂ annually with a payback of {payback_years} years."
        )
    else:
        rec_text = "Budget insufficient for viable micro-zone deployment."
        
    return {
        "state": state_name, "input_budget_cr": budget_cr, "allocated_capex_cr": total_allocated_capex,
        "unallocated_budget_cr": round(remaining_budget, 2), "total_annual_savings_cr": round(total_annual_savings_cr, 2),
        "total_co2_reduction_tons": int(total_co2_reduction_tons), "payback_years": payback_years,
        "ai_recommendation": rec_text, "allocations": allocations
    }

# =====================================================================
# 7. HOURLY FORECAST, SIMULATION & METRICS
# =====================================================================

def get_hourly_24h_forecast(state_abbr, bess_capacity_mwh=2000):
    state = STATE_MAP.get(state_abbr, "Karnataka")
    state_zones = get_zones_for_state(state)
    
    first_zone_key = list(state_zones.keys())[0] if state_zones else None
    first_zone = state_zones[first_zone_key] if first_zone_key else {"lat": 14.1018, "lon": 77.2721}
    
    hourly_weather = fetch_live_weather_by_coords(first_zone['lat'], first_zone['lon'])
    if hourly_weather is None or hourly_weather.empty:
        return {"error": "Failed to fetch 24h weather"}

    caps = RENEWABLE_CAPACITY_MW.get(state, {'solar': 9500, 'wind': 6500})
    solar_mw_cap = caps['solar']
    wind_mw_cap = caps['wind']

    predicted_demand_mu = predict_today_demand(state)
    avg_demand_mw = (predicted_demand_mu * 1000) / 24

    diurnal_profile = [
        0.75, 0.72, 0.70, 0.68, 0.70, 0.78, 0.88, 1.02, 1.15, 1.18, 1.16, 1.12,
        1.08, 1.05, 1.04, 1.06, 1.12, 1.22, 1.32, 1.35, 1.28, 1.15, 0.95, 0.82
    ]

    max_bess_power_mw = bess_capacity_mwh / 4.0
    current_soc_mwh = bess_capacity_mwh * 0.20
    bess_efficiency = 0.92

    hourly_timeline = []
    peak_deficit_mw = 0
    peak_deficit_hour = "19:00"
    total_bess_arbitrage_savings_cr = 0.0
    total_bess_discharged_mwh = 0.0

    rows = hourly_weather.head(24)

    for i, (_, row) in enumerate(rows.iterrows()):
        dt = pd.to_datetime(row['time'])
        hour_label = dt.strftime('%H:00')
        hour_num = dt.hour

        ghi = float(row['shortwave_radiation'])
        temp = float(row['temperature_2m'])
        wind_speed_120m = float(row['windspeed_120m'])

        temp_derating = 1 - 0.004 * max(0, temp - 25)
        solar_cf = (ghi / 1000) * temp_derating * 0.80
        solar_mw = solar_mw_cap * max(0, solar_cf)

        wind_ms = wind_speed_120m / 3.6
        if wind_ms < 3: wind_cf = 0
        elif wind_ms < 12: wind_cf = min(((wind_ms - 3) / 9.0)**3 * 0.45, 0.45)
        else: wind_cf = 0.45
        wind_mw = wind_mw_cap * wind_cf

        mult = diurnal_profile[hour_num] if hour_num < 24 else 1.0
        demand_mw = avg_demand_mw * mult
        renewable_total_mw = solar_mw + wind_mw
        net_grid_mw = demand_mw - renewable_total_mw

        if net_grid_mw > peak_deficit_mw:
            peak_deficit_mw = net_grid_mw
            peak_deficit_hour = hour_label

        bess_action = "IDLE"
        bess_mw = 0.0

        if (9 <= hour_num <= 15 and solar_mw > demand_mw * 0.3) or net_grid_mw < 0:
            charge_needed = min(max_bess_power_mw, bess_capacity_mwh - current_soc_mwh)
            if charge_needed > 10:
                bess_action = "CHARGING"
                bess_mw = -round(charge_needed, 1)
                current_soc_mwh += charge_needed * bess_efficiency

        elif 18 <= hour_num <= 21 and net_grid_mw > 0 and current_soc_mwh > 50:
            discharge_possible = min(max_bess_power_mw, net_grid_mw, current_soc_mwh)
            if discharge_possible > 10:
                bess_action = "DISCHARGING"
                bess_mw = round(discharge_possible, 1)
                current_soc_mwh -= discharge_possible
                total_bess_discharged_mwh += discharge_possible
                arbitrage_kr = (discharge_possible * 1000 * (8.50 - 2.40)) / 1e7
                total_bess_arbitrage_savings_cr += arbitrage_kr

        current_soc_mwh = min(max(0, current_soc_mwh), bess_capacity_mwh)
        soc_pct = round((current_soc_mwh / bess_capacity_mwh) * 100, 1)

        hourly_timeline.append({
            "hour": hour_label,
            "demand_mw": round(demand_mw, 1),
            "solar_mw": round(solar_mw, 1),
            "wind_mw": round(wind_mw, 1),
            "total_renewable_mw": round(renewable_total_mw, 1),
            "net_deficit_mw": round(max(0, net_grid_mw), 1),
            "bess_mw": bess_mw, "bess_action": bess_action, "bess_soc_pct": soc_pct
        })

    dispatcher_directives = [
        {"time": "06:00 AM", "type": "ROUTINE", "title": "Sunrise Inverter Sync", "action": f"Ramp up solar parks in {state}. Sync 500kV sub-stations.", "impact": "Prepares grid for morning solar ramp."},
        {"time": "10:30 AM", "type": "OPTIMIZATION", "title": "Solar Peak Surplus & BESS Charging", "action": f"Initiate {bess_capacity_mwh} MWh BESS charging. Throttle thermal coal plants to minimum technical load (55%).", "impact": f"Absorbs solar surplus; saves ~₹{(solar_mw_cap * 0.4 * 2.1 / 100):.2f} Cr/hr."},
        {"time": "05:30 PM", "type": "WARNING", "title": "Solar Ramp Collapse Warning", "action": "Solar output declining by >1,200 MW/hr. Arm BESS units and spin up pumped hydro storage.", "impact": "Mitigates sudden grid frequency dip."},
        {"time": f"{peak_deficit_hour}", "type": "CRITICAL", "title": "Peak Evening Grid Deficit Alert", "action": f"Peak demand reached ({round(avg_demand_mw * 1.32):,} MW). Discharge {max_bess_power_mw:.0f} MW BESS + trigger industrial demand-response.", "impact": f"Displaces expensive ₹8.50/kWh thermal peakers; avoids blackout risk."},
        {"time": "22:30 PM", "type": "ROUTINE", "title": "Night Baseload Transition", "action": "Evening peak subsiding. Switch state transmission lines to steady night baseload protocol.", "impact": "Maintains 50.00 Hz grid frequency."}
    ]

    return {
        "state": state, "forecast_24h": hourly_timeline,
        "bess_summary": {
            "capacity_mwh": bess_capacity_mwh, "max_output_mw": max_bess_power_mw,
            "total_discharged_mwh": round(total_bess_discharged_mwh, 1),
            "daily_arbitrage_savings_cr": round(total_bess_arbitrage_savings_cr, 2)
        },
        "peak_alert": {"peak_deficit_mw": round(peak_deficit_mw, 1), "peak_hour": peak_deficit_hour, "solar_collapse_hour": "17:30 - 18:30"},
        "dispatcher_directives": dispatcher_directives
    }

def simulate_capacity_expansion(state_abbr, add_solar_mw, add_wind_mw, add_bess_mwh=1000):
    state = STATE_MAP.get(state_abbr, "Karnataka")
    caps = RENEWABLE_CAPACITY_MW.get(state, {'solar': 9500, 'wind': 6500})

    THERMAL_COST = 4.50
    RENEWABLE_COST = 2.40
    PEAK_THERMAL_COST = 8.50
    CO2_FACTOR = 0.82
    CAPEX_SOLAR_CR_PER_MW = 0.45
    CAPEX_WIND_CR_PER_MW = 0.65
    CAPEX_BESS_CR_PER_MWH = 0.85

    solar_cf_avg = 0.20
    wind_cf_avg = 0.30

    current_solar_mw = caps['solar']
    current_wind_mw = caps['wind']
    new_solar_mw = current_solar_mw + add_solar_mw
    new_wind_mw = current_wind_mw + add_wind_mw

    current_annual_kwh = (current_solar_mw * solar_cf_avg + current_wind_mw * wind_cf_avg) * 8760 * 1000
    new_annual_kwh = (new_solar_mw * solar_cf_avg + new_wind_mw * wind_cf_avg) * 8760 * 1000
    additional_kwh = new_annual_kwh - current_annual_kwh

    annual_re_savings_cr = additional_kwh * (THERMAL_COST - RENEWABLE_COST) / 1e7
    bess_annual_arbitrage_cr = (add_bess_mwh * 1000 * 365 * (PEAK_THERMAL_COST - RENEWABLE_COST)) / 1e7
    total_annual_savings_cr = round(annual_re_savings_cr + bess_annual_arbitrage_cr, 2)

    annual_co2_reduction_tons = round(additional_kwh * CO2_FACTOR / 1000, 0)

    capex_cr = round(add_solar_mw * CAPEX_SOLAR_CR_PER_MW + add_wind_mw * CAPEX_WIND_CR_PER_MW + add_bess_mwh * CAPEX_BESS_CR_PER_MWH, 2)
    payback_years = round(capex_cr / total_annual_savings_cr, 1) if total_annual_savings_cr > 0 else None

    predicted_demand_mu = predict_today_demand(state)
    avg_demand_mw = (predicted_demand_mu * 1000) / 24
    current_coverage_pct = ((current_solar_mw * solar_cf_avg + current_wind_mw * wind_cf_avg) / avg_demand_mw) * 100
    new_coverage_pct = ((new_solar_mw * solar_cf_avg + new_wind_mw * wind_cf_avg + (add_bess_mwh / 4.0)) / avg_demand_mw) * 100

    return {
        "state": state,
        "current_grid": {"solar_mw": current_solar_mw, "wind_mw": current_wind_mw, "bess_mwh": 0, "coverage_pct": round(min(current_coverage_pct, 100), 1)},
        "simulated_grid": {"solar_mw": new_solar_mw, "wind_mw": new_wind_mw, "bess_mwh": add_bess_mwh, "coverage_pct": round(min(new_coverage_pct, 100), 1)},
        "impact": {
            "annual_savings_cr": total_annual_savings_cr, "annual_co2_reduction_tons": int(annual_co2_reduction_tons),
            "capex_cr": capex_cr, "payback_years": payback_years,
            "deficit_reduction_mw": round((additional_kwh / (8760 * 1000)) + (add_bess_mwh / 4.0), 1)
        }
    }

def get_ml_metrics(state_abbr):
    state = STATE_MAP.get(state_abbr, "Karnataka")
    artifacts_dir = os.path.join(settings.BASE_DIR, 'grid_intelligence', 'ml', 'artifacts')
    metrics_path = os.path.join(artifacts_dir, f"{state}_metrics.json")
    
    if os.path.exists(metrics_path):
        with open(metrics_path, 'r') as f:
            data = json.load(f)
            return {"MAPE": round(data.get("MAPE", 0), 2), "MAE": round(data.get("MAE", 0), 2), "R2": round(data.get("R2", 0), 4)}
    return {"MAPE": 0, "MAE": 0, "R2": 0}
