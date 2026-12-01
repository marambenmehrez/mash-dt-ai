"""
MASH-DT AI — Backend Flask
==========================
Deux objectifs :

  1. DESCRIPTIF  — Indicateurs de saturation hospitalière
     (capacité totale vs occupation, évolution historique)

  2. PRÉDICTIF   — Estimation du nombre de victimes attendues
     (type d'événement, données historiques similaires, météo)
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
import mysql.connector
from mysql.connector import Error
import bcrypt
import os
import joblib
import pandas as pd
from datetime import datetime
import traceback
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}}, supports_credentials=True)


@app.after_request
def after_request(response):
    response.headers['Access-Control-Allow-Origin'] = '*'
    response.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS, PATCH'
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization, Accept'
    return response


# ─── Config MySQL (XAMPP) ────────────────────────────────────────────────────
DB_CONFIG = {
    "host":     os.getenv("DB_HOST",     "localhost"),
    "user":     os.getenv("DB_USER",     "root"),
    "password": os.getenv("DB_PASSWORD", ""),
    "database": os.getenv("DB_NAME",     "mash_db"),
    "port":     int(os.getenv("DB_PORT", 3306)),
    "charset":  "utf8mb4",
}

MODELS_DIR = os.getenv(
    "MODELS_DIR",
    r"C:\Users\MSI\Downloads\Mash-dt-ai-main\models"
)


# ─── Helpers DB ─────────────────────────────────────────────────────────────
def get_db():
    return mysql.connector.connect(**DB_CONFIG)


def fetch_rows(query, params=None):
    conn = get_db()
    try:
        cur = conn.cursor(dictionary=True)
        cur.execute(query, params or ())
        rows = cur.fetchall()
        cur.close()
        return rows
    except Error as e:
        print(f"SQL Error: {e}")
        return []
    finally:
        conn.close()


def fetch_one(query, params=None):
    rows = fetch_rows(query, params)
    return rows[0] if rows else None


def serialize(rows):
    """Convertit dates/Decimal en types JSON-sérialisables."""
    import decimal
    for r in rows:
        for k, v in r.items():
            if hasattr(v, "isoformat"):
                r[k] = v.isoformat()
            elif isinstance(v, decimal.Decimal):
                r[k] = float(v)
    return rows


# ─── Chargement des modèles ML ───────────────────────────────────────────────
#
#  model_victims.pkl         — Pipeline sklearn
#    features (14) : Year, Month, Day, Season, Disaster_Group, Disaster_Subgroup,
#                    Disaster_Type, Disaster_Subtype, Event_Type_Code,
#                    Temperature_C, Humidity_Pct, Rainfall_mm, Wind_Speed_kmh,
#                    Disaster_Severity_Score
#    target : Victims_Expected
#
#  model_hospital_pressure.pkl — Pipeline sklearn
#    features (26) : Data_Year, Month, Hour, Day_Of_Week, Season, Total_Beds,
#                    Occupied_Beds, Available_Beds, Bed_Occupancy_Rate,
#                    ER_Waiting_Patients, ER_Arrivals_Hour, Doctors_Available,
#                    Nurses_Available, Staff_Shortage, Operating_Rooms_Total,
#                    Operating_Rooms_Occupied, Operating_Rooms_Planned,
#                    Ventilators_Total, Ventilators_Occupied, Ambulances_Available,
#                    Ambulance_Arrivals, Victims_Expected,
#                    Temperature_C, Humidity_Pct, Rainfall_mm, Wind_Speed_kmh
#    target : Resource_Pressure_Score

models = {}
for name, filename in [
    ("victims",  "model_victims.pkl"),
    ("pressure", "model_hospital_pressure.pkl"),
]:
    path = os.path.join(MODELS_DIR, filename)
    try:
        models[name] = joblib.load(path)
        print(f"✅ Modèle '{name}' chargé : {path}")
    except Exception as e:
        models[name] = None
        print(f"⚠️  Modèle '{name}' non chargé ({path}) : {e}")


# ════════════════════════════════════════════════════════════════════════════
# ROUTES GÉNÉRALES
# ════════════════════════════════════════════════════════════════════════════

@app.route('/')
def welcome():
    return jsonify({
        "service": "MASH-DT AI — Backend",
        "objectifs": {
            "descriptif":  "Indicateurs de saturation hospitalière",
            "predictif":   "Estimation du nombre de victimes attendues",
        },
        "endpoints": {
            "health":                  "GET  /api/health",
            "login":                   "POST /api/auth/login",
            # ── Objectif Descriptif ──
            "saturation_actuelle":     "GET  /api/saturation",
            "saturation_historique":   "GET  /api/saturation/history",
            "saturation_dashboard":    "GET  /api/saturation/dashboard",
            # ── Objectif Prédictif ──
            "disasters_historiques":   "GET  /api/disasters",
            "predict_victims":         "POST /api/predict/victims",
            "predict_pressure":        "POST /api/predict/pressure",
            "predict_features":        "GET  /api/predict/features",
            "historique_predictions":  "GET  /api/predictions/history",
        }
    })


@app.route('/api/health')
def health():
    # Vérifie aussi la connexion DB
    db_ok = True
    try:
        conn = get_db()
        conn.close()
    except Exception:
        db_ok = False

    return jsonify({
        "status":        "ok",
        "timestamp":     datetime.now().isoformat(),
        "database":      "connected" if db_ok else "unreachable",
        "models_loaded": {k: (v is not None) for k, v in models.items()},
    })


# ─── Authentification ────────────────────────────────────────────────────────
@app.route('/api/auth/login', methods=['POST'])
def login():
    data     = request.get_json() or {}
    username = (data.get('username') or '').strip()
    password = (data.get('password') or '').strip()

    if not username or not password:
        return jsonify({"error": "Identifiants manquants"}), 400

    user = fetch_one("SELECT * FROM users WHERE username = %s", [username])
    if not user:
        return jsonify({"error": "Identifiants incorrects"}), 401

    try:
        if not bcrypt.checkpw(password.encode(), user['password'].encode()):
            return jsonify({"error": "Identifiants incorrects"}), 401
    except Exception:
        return jsonify({"error": "Erreur d'authentification"}), 500

    return jsonify({
        "success": True,
        "user": {
            "id":        user['id'],
            "username":  user['username'],
            "role":      user['role'],
            "full_name": user['full_name'],
            "email":     user['email'],
        }
    })


# ════════════════════════════════════════════════════════════════════════════
# OBJECTIF DESCRIPTIF — INDICATEURS DE SATURATION
# ════════════════════════════════════════════════════════════════════════════

@app.route('/api/saturation')
def get_saturation():
    """
    Dernier enregistrement hospitalier disponible.
    Retourne les indicateurs clés : lits, occupation, personnel, urgences,
    score de pression et niveau de saturation.
    """
    row = fetch_one("""
        SELECT
            Hospital_ID, Hospital_Name, City, Governorate,
            Record_Date, Hour, Day_Of_Week, Season, Data_Year,
            Total_Beds, Occupied_Beds, Available_Beds,
            Bed_Occupancy_Rate, Bed_Saturation_Level,
            ER_Waiting_Patients, ER_Arrivals_Hour,
            Doctors_Available, Nurses_Available, Staff_Shortage,
            Operating_Rooms_Total, Operating_Rooms_Occupied, Operating_Rooms_Planned,
            Ventilators_Total, Ventilators_Occupied,
            Ambulances_Available, Ambulance_Arrivals,
            Resource_Pressure_Score,
            Temperature_C, Humidity_Pct, Rainfall_mm, Wind_Speed_kmh
        FROM hospitals
        ORDER BY Record_Date DESC, Hour DESC
        LIMIT 1
    """)
    if not row:
        return jsonify({"error": "Aucune donnée hospitalière trouvée"}), 404

    row = serialize([row])[0]

    # Indicateur enrichi : pourcentage d'occupation des blocs opératoires
    if row.get('Operating_Rooms_Total') and row['Operating_Rooms_Total'] > 0:
        row['OR_Occupancy_Rate'] = round(
            row['Operating_Rooms_Occupied'] / row['Operating_Rooms_Total'] * 100, 1
        )
    else:
        row['OR_Occupancy_Rate'] = None

    # Niveau de criticité calculé côté API (pour cohérence)
    occ = row.get('Bed_Occupancy_Rate') or 0
    if occ >= 90:
        row['criticality'] = 'critique'
    elif occ >= 75:
        row['criticality'] = 'tension'
    elif occ >= 50:
        row['criticality'] = 'modere'
    else:
        row['criticality'] = 'normal'

    return jsonify(row)


@app.route('/api/saturation/history')
def get_saturation_history():
    """
    Historique des indicateurs de saturation.
    Paramètres :
      - limit  (int, défaut 100) : nombre de lignes
      - hospital (str, optionnel) : filtrer par Hospital_ID
    Utilisé pour tracer l'évolution du taux d'occupation dans le temps.
    """
    limit      = min(int(request.args.get('limit', 100)), 1000)
    hospital   = request.args.get('hospital')

    if hospital:
        rows = fetch_rows("""
            SELECT Record_Date, Hour, Day_Of_Week, Season,
                   Hospital_ID, Hospital_Name,
                   Total_Beds, Occupied_Beds, Available_Beds,
                   Bed_Occupancy_Rate, Bed_Saturation_Level,
                   ER_Waiting_Patients, Doctors_Available,
                   Resource_Pressure_Score
            FROM hospitals
            WHERE Hospital_ID = %s
            ORDER BY Record_Date ASC, Hour ASC
            LIMIT %s
        """, [hospital, limit])
    else:
        rows = fetch_rows("""
            SELECT Record_Date, Hour, Day_Of_Week, Season,
                   Hospital_ID, Hospital_Name,
                   Total_Beds, Occupied_Beds, Available_Beds,
                   Bed_Occupancy_Rate, Bed_Saturation_Level,
                   ER_Waiting_Patients, Doctors_Available,
                   Resource_Pressure_Score
            FROM hospitals
            ORDER BY Record_Date ASC, Hour ASC
            LIMIT %s
        """, [limit])

    return jsonify(serialize(rows))


@app.route('/api/saturation/dashboard')
def get_saturation_dashboard():
    """
    Vue résumée pour le dashboard :
      - KPIs moyens sur les 30 derniers enregistrements
      - Répartition par niveau de saturation (Bed_Saturation_Level)
      - Top 5 heures les plus chargées
      - Évolution récente (24 derniers points)
    """
    # KPIs moyens
    kpis = fetch_one("""
        SELECT
            ROUND(AVG(Bed_Occupancy_Rate), 2)    AS avg_occupancy_rate,
            ROUND(AVG(Available_Beds), 1)        AS avg_available_beds,
            ROUND(AVG(Occupied_Beds), 1)         AS avg_occupied_beds,
            ROUND(AVG(Total_Beds), 1)            AS avg_total_beds,
            ROUND(AVG(ER_Waiting_Patients), 1)   AS avg_er_waiting,
            ROUND(AVG(Resource_Pressure_Score), 4) AS avg_pressure_score,
            MAX(Bed_Occupancy_Rate)              AS max_occupancy_rate,
            MIN(Available_Beds)                  AS min_available_beds
        FROM (
            SELECT * FROM hospitals ORDER BY Record_Date DESC, Hour DESC LIMIT 30
        ) sub
    """)

    # Répartition par niveau de saturation
    distribution = fetch_rows("""
        SELECT Bed_Saturation_Level, COUNT(*) AS count
        FROM hospitals
        GROUP BY Bed_Saturation_Level
        ORDER BY count DESC
    """)

    # Top 5 heures les plus chargées (taux moyen le plus haut)
    peak_hours = fetch_rows("""
        SELECT Hour,
               ROUND(AVG(Bed_Occupancy_Rate), 2) AS avg_rate,
               ROUND(AVG(ER_Waiting_Patients), 1) AS avg_er
        FROM hospitals
        GROUP BY Hour
        ORDER BY avg_rate DESC
        LIMIT 5
    """)

    # Évolution récente (24 derniers points pour graphique)
    recent = fetch_rows("""
        SELECT Record_Date, Hour,
               Bed_Occupancy_Rate, Available_Beds,
               ER_Waiting_Patients, Resource_Pressure_Score,
               Bed_Saturation_Level
        FROM hospitals
        ORDER BY Record_Date DESC, Hour DESC
        LIMIT 24
    """)
    recent.reverse()  # ordre chronologique pour le graphique

    return jsonify({
        "kpis":         serialize([kpis])[0] if kpis else {},
        "distribution": serialize(distribution),
        "peak_hours":   serialize(peak_hours),
        "recent":       serialize(recent),
    })


# ════════════════════════════════════════════════════════════════════════════
# OBJECTIF PRÉDICTIF — VICTIMES ATTENDUES
# ════════════════════════════════════════════════════════════════════════════

@app.route('/api/disasters')
def get_disasters():
    """
    Historique des catastrophes (données d'entraînement du modèle).
    Paramètres :
      - type    (str, optionnel) : filtrer par Disaster_Type
      - country (str, optionnel) : filtrer par Country
      - season  (str, optionnel) : filtrer par Season
      - limit   (int, défaut 100)
    """
    dtype   = request.args.get('type')
    country = request.args.get('country')
    season  = request.args.get('season')
    limit   = min(int(request.args.get('limit', 100)), 2000)

    conditions = []
    params     = []
    if dtype:
        conditions.append("Disaster_Type = %s")
        params.append(dtype)
    if country:
        conditions.append("Country = %s")
        params.append(country)
    if season:
        conditions.append("Season = %s")
        params.append(season)

    where = ("WHERE " + " AND ".join(conditions)) if conditions else ""
    params.append(limit)

    rows = fetch_rows(f"""
        SELECT Record_ID, Country, Year, Month, Day, Season,
               Disaster_Group, Disaster_Subgroup, Disaster_Type, Disaster_Subtype,
               Event_Name, Location, Region, Continent,
               Total_Deaths, Injured, Affected, Total_Affected,
               Victims_Expected, Victims_Arrived,
               Temperature_C, Humidity_Pct, Rainfall_mm, Wind_Speed_kmh,
               Disaster_Severity_Score, High_Impact_Event
        FROM disasters
        {where}
        ORDER BY Year DESC, Month DESC
        LIMIT %s
    """, params)

    return jsonify(serialize(rows))


@app.route('/api/disasters/stats')
def get_disasters_stats():
    """
    Statistiques agrégées sur les catastrophes historiques.
    Utile pour contextualiser une prédiction.
    """
    # Par type de catastrophe
    by_type = fetch_rows("""
        SELECT Disaster_Type,
               COUNT(*) AS nb_events,
               ROUND(AVG(Victims_Expected), 1) AS avg_victims,
               ROUND(AVG(Disaster_Severity_Score), 3) AS avg_severity,
               ROUND(AVG(Temperature_C), 1) AS avg_temp,
               ROUND(AVG(Rainfall_mm), 2) AS avg_rain
        FROM disasters
        WHERE Disaster_Type IS NOT NULL
        GROUP BY Disaster_Type
        ORDER BY nb_events DESC
    """)

    # Par saison
    by_season = fetch_rows("""
        SELECT Season,
               COUNT(*) AS nb_events,
               ROUND(AVG(Victims_Expected), 1) AS avg_victims
        FROM disasters
        WHERE Season IS NOT NULL
        GROUP BY Season
        ORDER BY avg_victims DESC
    """)

    # Corrélation météo / victimes (moyennes par quartile de température)
    weather_impact = fetch_rows("""
        SELECT
            CASE
                WHEN Temperature_C < 10 THEN 'Froid (<10°C)'
                WHEN Temperature_C < 20 THEN 'Frais (10-20°C)'
                WHEN Temperature_C < 30 THEN 'Chaud (20-30°C)'
                ELSE 'Très chaud (>30°C)'
            END AS temp_range,
            COUNT(*) AS nb_events,
            ROUND(AVG(Victims_Expected), 1) AS avg_victims
        FROM disasters
        WHERE Temperature_C IS NOT NULL
        GROUP BY temp_range
        ORDER BY avg_victims DESC
    """)

    return jsonify({
        "by_type":        serialize(by_type),
        "by_season":      serialize(by_season),
        "weather_impact": serialize(weather_impact),
    })


@app.route('/api/predict/victims', methods=['POST'])
def predict_victims():
    """
    OBJECTIF PRÉDICTIF — Estimation du nombre de victimes attendues.

    Body JSON (14 features du modèle) :
    {
        "Year":                   2024,
        "Month":                  6,
        "Day":                    15,
        "Season":                 "Summer",
        "Disaster_Group":         "Natural",
        "Disaster_Subgroup":      "Meteorological",
        "Disaster_Type":          "Flood",
        "Disaster_Subtype":       "Flash flood",
        "Event_Type_Code":        4,
        "Temperature_C":          35.0,
        "Humidity_Pct":           80.0,
        "Rainfall_mm":            120.0,
        "Wind_Speed_kmh":         45.0,
        "Disaster_Severity_Score": 0.72
    }

    Valeurs valides de Event_Type_Code (entier) :
      1 = Météorologique, 3 = Hydrologique, 4 = Géophysique,
      6 = Technologique, 8 = Biologique

    Retourne :
    - victims_expected_predicted  : nombre de victimes estimé
    - confidence_interval         : intervalle [min, max] ±20%
    - context                     : données historiques similaires (même type + saison)
    - generated_at                : horodatage
    """
    data  = request.get_json() or {}
    model = models.get('victims')

    if model is None:
        return jsonify({
            "error":   "Modèle 'victims' non disponible",
            "detail":  f"Fichier attendu : {os.path.join(MODELS_DIR, 'model_victims.pkl')}"
        }), 503

    # Validation des features requises
    required = [
        'Year', 'Month', 'Day', 'Season',
        'Disaster_Group', 'Disaster_Subgroup', 'Disaster_Type', 'Disaster_Subtype',
        'Event_Type_Code', 'Temperature_C', 'Humidity_Pct',
        'Rainfall_mm', 'Wind_Speed_kmh', 'Disaster_Severity_Score'
    ]
    missing = [f for f in required if f not in data]
    if missing:
        return jsonify({
            "error":   "Champs manquants",
            "missing": missing,
            "required": required
        }), 400

    input_df = pd.DataFrame([{f: data[f] for f in required}])

    try:
        prediction = model.predict(input_df)[0]
    except Exception as e:
        traceback.print_exc()
        return jsonify({"error": f"Erreur de prédiction : {e}"}), 400

    prediction = max(0, round(float(prediction)))

    # Intervalle de confiance simple ±20%
    margin = max(1, round(prediction * 0.20))

    # Contexte historique : 5 événements similaires en DB
    context_rows = fetch_rows("""
        SELECT Year, Country, Disaster_Type, Season,
               Victims_Expected, Temperature_C, Rainfall_mm,
               Disaster_Severity_Score
        FROM disasters
        WHERE Disaster_Type = %s AND Season = %s
        ORDER BY ABS(Disaster_Severity_Score - %s) ASC
        LIMIT 5
    """, [
        data.get('Disaster_Type'),
        data.get('Season'),
        data.get('Disaster_Severity_Score', 0)
    ])

    # Enregistrement en base
    _log_prediction("victims_expected", prediction,
                    extra={"Disaster_Type": data.get("Disaster_Type"),
                           "Season": data.get("Season")})

    return jsonify({
        "victims_expected_predicted": prediction,
        "confidence_interval": {
            "min": max(0, prediction - margin),
            "max": prediction + margin,
        },
        "inputs_used":  {f: data[f] for f in required},
        "context_similar_events": serialize(context_rows),
        "generated_at": datetime.now().isoformat(),
    })


@app.route('/api/predict/pressure', methods=['POST'])
def predict_pressure():
    """
    Estimation du score de pression hospitalière (Resource_Pressure_Score).

    Body JSON (26 features du modèle) :
    {
        "Data_Year": 2024, "Month": 6, "Hour": 14, "Day_Of_Week": "Monday",
        "Season": "Summer", "Total_Beds": 320, "Occupied_Beds": 280,
        "Available_Beds": 40, "Bed_Occupancy_Rate": 87.5,
        "ER_Waiting_Patients": 25, "ER_Arrivals_Hour": 8,
        "Doctors_Available": 12, "Nurses_Available": 30,
        "Staff_Shortage": "No",
        "Operating_Rooms_Total": 8, "Operating_Rooms_Occupied": 6,
        "Operating_Rooms_Planned": 2, "Ventilators_Total": 20,
        "Ventilators_Occupied": 15, "Ambulances_Available": 5,
        "Ambulance_Arrivals": 3, "Victims_Expected": 10,
        "Temperature_C": 35.0, "Humidity_Pct": 70.0,
        "Rainfall_mm": 0.0, "Wind_Speed_kmh": 15.0
    }
    """
    data  = request.get_json() or {}
    model = models.get('pressure')

    if model is None:
        return jsonify({
            "error":  "Modèle 'pressure' non disponible",
            "detail": f"Fichier attendu : {os.path.join(MODELS_DIR, 'model_hospital_pressure.pkl')}"
        }), 503

    required = [
        'Data_Year', 'Month', 'Hour', 'Day_Of_Week', 'Season',
        'Total_Beds', 'Occupied_Beds', 'Available_Beds', 'Bed_Occupancy_Rate',
        'ER_Waiting_Patients', 'ER_Arrivals_Hour',
        'Doctors_Available', 'Nurses_Available', 'Staff_Shortage',
        'Operating_Rooms_Total', 'Operating_Rooms_Occupied', 'Operating_Rooms_Planned',
        'Ventilators_Total', 'Ventilators_Occupied',
        'Ambulances_Available', 'Ambulance_Arrivals', 'Victims_Expected',
        'Temperature_C', 'Humidity_Pct', 'Rainfall_mm', 'Wind_Speed_kmh'
    ]
    missing = [f for f in required if f not in data]
    if missing:
        return jsonify({"error": "Champs manquants", "missing": missing, "required": required}), 400

    input_df = pd.DataFrame([{f: data[f] for f in required}])

    try:
        prediction = model.predict(input_df)[0]
    except Exception as e:
        traceback.print_exc()
        return jsonify({"error": f"Erreur de prédiction : {e}"}), 400

    prediction = round(float(prediction), 4)

    # Niveau de pression interprété
    if prediction >= 0.85:
        level = "critique"
    elif prediction >= 0.65:
        level = "eleve"
    elif prediction >= 0.40:
        level = "modere"
    else:
        level = "faible"

    _log_prediction("resource_pressure_score", prediction)

    return jsonify({
        "resource_pressure_score_predicted": prediction,
        "pressure_level":  level,
        "inputs_used":     {f: data[f] for f in required},
        "generated_at":    datetime.now().isoformat(),
    })


@app.route('/api/predict/features')
def get_predict_features():
    """
    Retourne les features attendues par chaque modèle + les valeurs
    possibles des champs catégoriels (extraites de la base de données).
    Utile pour construire un formulaire frontend dynamique.
    """
    # Valeurs catégorielles du modèle victimes
    disaster_types    = fetch_rows("SELECT DISTINCT Disaster_Type    FROM disasters WHERE Disaster_Type    IS NOT NULL ORDER BY 1")
    disaster_groups   = fetch_rows("SELECT DISTINCT Disaster_Group   FROM disasters WHERE Disaster_Group   IS NOT NULL ORDER BY 1")
    disaster_subgroups= fetch_rows("SELECT DISTINCT Disaster_Subgroup FROM disasters WHERE Disaster_Subgroup IS NOT NULL ORDER BY 1")
    disaster_subtypes = fetch_rows("SELECT DISTINCT Disaster_Subtype  FROM disasters WHERE Disaster_Subtype  IS NOT NULL ORDER BY 1")
    event_type_codes  = [
        {"code": 1, "label": "Météorologique"},
        {"code": 3, "label": "Hydrologique"},
        {"code": 4, "label": "Géophysique"},
        {"code": 6, "label": "Technologique"},
        {"code": 8, "label": "Biologique"},
    ]
    seasons_d         = fetch_rows("SELECT DISTINCT Season           FROM disasters WHERE Season           IS NOT NULL ORDER BY 1")

    # Valeurs catégorielles du modèle pression
    days_of_week = fetch_rows("SELECT DISTINCT Day_Of_Week  FROM hospitals WHERE Day_Of_Week  IS NOT NULL ORDER BY 1")
    seasons_h    = fetch_rows("SELECT DISTINCT Season       FROM hospitals WHERE Season       IS NOT NULL ORDER BY 1")
    staff_shortage= fetch_rows("SELECT DISTINCT Staff_Shortage FROM hospitals WHERE Staff_Shortage IS NOT NULL ORDER BY 1")

    return jsonify({
        "model_victims": {
            "features": [
                "Year", "Month", "Day", "Season",
                "Disaster_Group", "Disaster_Subgroup", "Disaster_Type", "Disaster_Subtype",
                "Event_Type_Code", "Temperature_C", "Humidity_Pct",
                "Rainfall_mm", "Wind_Speed_kmh", "Disaster_Severity_Score"
            ],
            "target": "Victims_Expected",
            "categorical_values": {
                "Disaster_Type":    [r["Disaster_Type"]    for r in disaster_types],
                "Disaster_Group":   [r["Disaster_Group"]   for r in disaster_groups],
                "Disaster_Subgroup":[r["Disaster_Subgroup"] for r in disaster_subgroups],
                "Disaster_Subtype": [r["Disaster_Subtype"]  for r in disaster_subtypes],
                "Event_Type_Code":  event_type_codes,                "Season":           [r["Season"]             for r in seasons_d],
            }
        },
        "model_pressure": {
            "features": [
                "Data_Year", "Month", "Hour", "Day_Of_Week", "Season",
                "Total_Beds", "Occupied_Beds", "Available_Beds", "Bed_Occupancy_Rate",
                "ER_Waiting_Patients", "ER_Arrivals_Hour",
                "Doctors_Available", "Nurses_Available", "Staff_Shortage",
                "Operating_Rooms_Total", "Operating_Rooms_Occupied", "Operating_Rooms_Planned",
                "Ventilators_Total", "Ventilators_Occupied",
                "Ambulances_Available", "Ambulance_Arrivals", "Victims_Expected",
                "Temperature_C", "Humidity_Pct", "Rainfall_mm", "Wind_Speed_kmh"
            ],
            "target": "Resource_Pressure_Score",
            "categorical_values": {
                "Day_Of_Week":    [r["Day_Of_Week"]    for r in days_of_week],
                "Season":         [r["Season"]         for r in seasons_h],
                "Staff_Shortage": [r["Staff_Shortage"] for r in staff_shortage],
            }
        }
    })


@app.route('/api/predictions/history')
def get_predictions_history():
    """
    Historique des prédictions enregistrées en base.
    Paramètres :
      - type  (str, optionnel) : 'victims_expected' ou 'resource_pressure_score'
      - limit (int, défaut 50)
    """
    pred_type = request.args.get('type')
    limit     = min(int(request.args.get('limit', 50)), 500)
    params    = []

    if pred_type:
        where = "WHERE prediction_type = %s"
        params.append(pred_type)
    else:
        where = ""
    params.append(limit)

    rows = fetch_rows(f"""
        SELECT id, prediction_type, predicted_value, created_at
        FROM predictions
        {where}
        ORDER BY created_at DESC
        LIMIT %s
    """, params)

    return jsonify(serialize(rows))


# ─── Helper : enregistrement des prédictions ────────────────────────────────
def _log_prediction(prediction_type, value, extra=None):
    """Enregistre une prédiction dans la table `predictions`."""
    try:
        conn = get_db()
        cur  = conn.cursor()
        cur.execute("""
            INSERT INTO predictions (prediction_type, predicted_value)
            VALUES (%s, %s)
        """, [prediction_type, value])
        conn.commit()
        cur.close()
        conn.close()
    except Exception as e:
        print(f"⚠️  Log prediction failed: {e}")


# ════════════════════════════════════════════════════════════════════════════
# ASSISTANT IA — /api/ai/chat  (OpenRouter)
# ════════════════════════════════════════════════════════════════════════════

import requests as http_requests

OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY", "")
OPENROUTER_MODEL   = os.getenv("OPENROUTER_MODEL", "mistralai/mistral-7b-instruct")


def _build_context():
    """
    Construit un résumé de la situation actuelle depuis la base de données.
    Injecté dans le system prompt pour que l'IA réponde avec des données réelles.
    """
    lines = ["Tu es l'Assistant IA du système MASH-DT (Jumeau Numérique de Gestion des Catastrophes en Tunisie)."]
    lines.append("Réponds toujours en français, de façon claire et concise.")
    lines.append("")

    # Saturation hospitalière
    sat = fetch_one("""
        SELECT Hospital_Name, City, Total_Beds, Occupied_Beds, Available_Beds,
               Bed_Occupancy_Rate, Bed_Saturation_Level, Doctors_Available,
               Nurses_Available, ER_Waiting_Patients, Resource_Pressure_Score,
               Record_Date, Hour
        FROM hospitals
        ORDER BY Record_Date DESC, Hour DESC LIMIT 1
    """)
    if sat:
        occ = round(float(sat['Bed_Occupancy_Rate']) * 100, 1) if sat['Bed_Occupancy_Rate'] <= 1 else round(float(sat['Bed_Occupancy_Rate']), 1)
        lines.append(f"## Saturation Hospitalière (dernière mise à jour : {sat['Record_Date']} à {sat['Hour']}h)")
        lines.append(f"- Hôpital : {sat['Hospital_Name']} ({sat['City']})")
        lines.append(f"- Lits totaux : {sat['Total_Beds']} | Occupés : {sat['Occupied_Beds']} | Disponibles : {sat['Available_Beds']}")
        lines.append(f"- Taux d'occupation : {occ}% — Niveau : {sat['Bed_Saturation_Level']}")
        lines.append(f"- Médecins disponibles : {sat['Doctors_Available']} | Infirmiers : {sat['Nurses_Available']}")
        lines.append(f"- Patients aux urgences : {sat['ER_Waiting_Patients']}")
        lines.append(f"- Score de pression : {sat['Resource_Pressure_Score']}")
        lines.append("")

    # Statistiques catastrophes
    stats = fetch_rows("""
        SELECT Disaster_Type, COUNT(*) as nb,
               ROUND(AVG(Victims_Expected), 1) as avg_victims
        FROM disasters
        GROUP BY Disaster_Type
        ORDER BY nb DESC LIMIT 5
    """)
    if stats:
        lines.append("## Statistiques Catastrophes Historiques (Top 5)")
        for s in stats:
            lines.append(f"- {s['Disaster_Type']} : {s['nb']} événements, moyenne {s['avg_victims']} victimes")
        lines.append("")

    # Dernières prédictions
    preds = fetch_rows("""
        SELECT prediction_type, predicted_value, created_at
        FROM predictions
        ORDER BY created_at DESC LIMIT 3
    """)
    if preds:
        lines.append("## Dernières Prédictions IA")
        for p in serialize(preds):
            lines.append(f"- {p['prediction_type']} : {p['predicted_value']} (le {p['created_at']})")
        lines.append("")

    lines.append("Réponds aux questions de l'utilisateur en te basant sur ces données. Si une information n'est pas disponible, dis-le clairement.")
    return "\n".join(lines)


@app.route('/api/ai/chat', methods=['POST'])
def ai_chat():
    """
    Endpoint chatbot IA via OpenRouter.
    Body : { "message": "...", "user_id": 1 }
    Retour : { "response": "..." }
    """
    if not OPENROUTER_API_KEY or OPENROUTER_API_KEY == "sk-or-v1-REMPLACE_PAR_TA_CLE":
        return jsonify({
            "response": "⚠️ Clé OpenRouter non configurée. Ajoutez OPENROUTER_API_KEY dans le fichier backend/.env"
        }), 200

    data    = request.get_json() or {}
    message = (data.get('message') or '').strip()
    user_id = data.get('user_id')

    if not message:
        return jsonify({"error": "Message vide"}), 400

    # Construction du contexte avec données réelles
    system_prompt = _build_context()

    try:
        resp = http_requests.post(
            "https://openrouter.ai/api/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {OPENROUTER_API_KEY}",
                "Content-Type":  "application/json",
                "HTTP-Referer":  "http://localhost:5173",
                "X-Title":       "MASH-DT AI",
            },
            json={
                "model": OPENROUTER_MODEL,
                "messages": [
                    {"role": "system",  "content": system_prompt},
                    {"role": "user",    "content": message},
                ],
                "max_tokens": 600,
                "temperature": 0.4,
            },
            timeout=30,
        )
        resp.raise_for_status()
        answer = resp.json()["choices"][0]["message"]["content"].strip()
    except http_requests.exceptions.Timeout:
        return jsonify({"response": "⏳ Le serveur IA met trop de temps à répondre. Réessayez."}), 200
    except http_requests.exceptions.HTTPError as e:
        status = e.response.status_code if e.response else 0
        if status == 401:
            return jsonify({"response": "❌ Clé OpenRouter invalide. Vérifiez OPENROUTER_API_KEY dans .env"}), 200
        if status == 402:
            return jsonify({"response": "❌ Crédit OpenRouter insuffisant. Rechargez votre compte."}), 200
        return jsonify({"response": f"❌ Erreur OpenRouter ({status}). Réessayez."}), 200
    except Exception as e:
        print(f"AI chat error: {e}")
        return jsonify({"response": "❌ Erreur inattendue. Vérifiez les logs du backend."}), 200

    # Sauvegarde dans l'historique (si table existe)
    try:
        conn = get_db()
        cur  = conn.cursor()
        cur.execute(
            "INSERT INTO ai_chat_history (user_id, role, message) VALUES (%s, %s, %s)",
            [user_id, 'user', message]
        )
        cur.execute(
            "INSERT INTO ai_chat_history (user_id, role, message) VALUES (%s, %s, %s)",
            [user_id, 'assistant', answer]
        )
        conn.commit()
        cur.close()
        conn.close()
    except Exception:
        pass  # La table peut ne pas exister, on ignore

    return jsonify({"response": answer})


# ════════════════════════════════════════════════════════════════════════════
if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
