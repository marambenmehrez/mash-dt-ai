#!/usr/bin/env python3
"""
MASH-DT AI - Initialisation de la base de données MySQL
Compatible avec XAMPP (MySQL par défaut sur localhost:3306)
"""

import mysql.connector
from mysql.connector import Error
import bcrypt
import random
from datetime import datetime

# Configuration XAMPP MySQL (credentials par défaut)
MYSQL_CONFIG = {
    "host": "localhost",
    "user": "root",
    "password": "",  # XAMPP: pas de mot de passe par défaut
    "port": 3306,
    "charset": "utf8mb4",
    "autocommit": False
}

def create_database():
    """Crée la base mash_db si elle n'existe pas."""
    try:
        conn = mysql.connector.connect(**MYSQL_CONFIG)
        cursor = conn.cursor()
        cursor.execute("CREATE DATABASE IF NOT EXISTS mash_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci")
        conn.commit()
        cursor.close()
        conn.close()
        print("✅ Base de données 'mash_db' prête.")
    except Error as e:
        print(f"❌ Erreur MySQL: {e}")
        raise

def get_conn():
    """Retourne une connexion à la base mash_db."""
    config = MYSQL_CONFIG.copy()
    config["database"] = "mash_db"
    return mysql.connector.connect(**config)

def init_tables(conn):
    """Crée toutes les tables nécessaires."""
    cursor = conn.cursor()

    # Utilisateurs
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id         INT AUTO_INCREMENT PRIMARY KEY,
            username   VARCHAR(50) UNIQUE NOT NULL,
            password   VARCHAR(255) NOT NULL,
            role       VARCHAR(30) DEFAULT 'viewer',
            full_name  VARCHAR(100),
            email      VARCHAR(100),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # Hôpitaux
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS hospitals (
            id              INT AUTO_INCREMENT PRIMARY KEY,
            name            VARCHAR(150) NOT NULL,
            code            VARCHAR(20) UNIQUE NOT NULL,
            city            VARCHAR(80),
            address         TEXT,
            latitude        DOUBLE,
            longitude       DOUBLE,
            level           VARCHAR(30) DEFAULT 'regional',
            is_active       BOOLEAN DEFAULT TRUE,
            created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # Ressources hospitalières
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS hospital_resources (
            id                      INT AUTO_INCREMENT PRIMARY KEY,
            hospital_id             INT REFERENCES hospitals(id),
            total_beds              INT DEFAULT 0,
            available_beds          INT DEFAULT 0,
            icu_total               INT DEFAULT 0,
            icu_available           INT DEFAULT 0,
            operating_rooms_total   INT DEFAULT 0,
            operating_rooms_avail   INT DEFAULT 0,
            doctors_available       INT DEFAULT 0,
            nurses_available        INT DEFAULT 0,
            ventilators_total       INT DEFAULT 0,
            ventilators_available   INT DEFAULT 0,
            blood_stock_units       INT DEFAULT 0,
            updated_at              TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (hospital_id) REFERENCES hospitals(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # Incidents
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS incidents (
            id              INT AUTO_INCREMENT PRIMARY KEY,
            title           VARCHAR(200) NOT NULL,
            type            VARCHAR(50) NOT NULL,
            severity        VARCHAR(20) DEFAULT 'medium',
            status          VARCHAR(30) DEFAULT 'active',
            description     TEXT,
            location        VARCHAR(200),
            latitude        DOUBLE,
            longitude       DOUBLE,
            victims_count   INT DEFAULT 0,
            declared_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            resolved_at     TIMESTAMP NULL,
            declared_by     INT,
            FOREIGN KEY (declared_by) REFERENCES users(id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # Victimes
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS victims (
            id              INT AUTO_INCREMENT PRIMARY KEY,
            incident_id     INT,
            triage_level    VARCHAR(10) DEFAULT 'yellow',
            age             INT,
            gender          VARCHAR(10),
            status          VARCHAR(30) DEFAULT 'waiting',
            hospital_id     INT,
            vehicle_id      INT,
            notes           TEXT,
            registered_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            transported_at  TIMESTAMP NULL,
            FOREIGN KEY (incident_id) REFERENCES incidents(id) ON DELETE CASCADE,
            FOREIGN KEY (hospital_id) REFERENCES hospitals(id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # Véhicules d'urgence
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS emergency_vehicles (
            id              INT AUTO_INCREMENT PRIMARY KEY,
            code            VARCHAR(30) UNIQUE NOT NULL,
            type            VARCHAR(30) NOT NULL,
            unit            VARCHAR(80),
            status          VARCHAR(30) DEFAULT 'available',
            crew_count      INT DEFAULT 2,
            latitude        DOUBLE,
            longitude       DOUBLE,
            incident_id     INT,
            updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (incident_id) REFERENCES incidents(id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # Alertes
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS alerts (
            id              INT AUTO_INCREMENT PRIMARY KEY,
            hospital_id     INT,
            incident_id     INT,
            type            VARCHAR(50) NOT NULL,
            severity        VARCHAR(20) DEFAULT 'warning',
            message         TEXT NOT NULL,
            is_read         BOOLEAN DEFAULT FALSE,
            created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (hospital_id) REFERENCES hospitals(id),
            FOREIGN KEY (incident_id) REFERENCES incidents(id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # Prédictions
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS predictions (
            id              INT AUTO_INCREMENT PRIMARY KEY,
            hospital_id     INT,
            incident_id     INT,
            model_name      VARCHAR(50),
            prediction_type VARCHAR(50),
            value           DOUBLE,
            confidence      DOUBLE,
            details         JSON,
            created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (hospital_id) REFERENCES hospitals(id),
            FOREIGN KEY (incident_id) REFERENCES incidents(id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # Chat IA
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS ai_chat_history (
            id          INT AUTO_INCREMENT PRIMARY KEY,
            user_id     INT,
            role        VARCHAR(10) NOT NULL,
            message     TEXT NOT NULL,
            created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    conn.commit()
    cursor.close()
    print("✅ Tables créées.")

def seed_users(conn):
    """Insère les utilisateurs de base."""
    cursor = conn.cursor()
    users = [
        ('admin',   'admin123',   'admin',   'Administrateur Système',      'admin@mash.tn'),
        ('crise',   'crise123',   'crise',   'Cellule de Crise Nationale',  'crise@mash.tn'),
        ('hopital', 'hopital123', 'hopital', 'Gestionnaire Hospitalier',    'hopital@mash.tn'),
        ('samu',    'samu123',    'samu',    'Coordinateur SAMU',           'samu@mash.tn'),
    ]
    
    for uname, upw, urole, full_name, email in users:
        hashed = bcrypt.hashpw(upw.encode(), bcrypt.gensalt()).decode()
        try:
            cursor.execute("""
                INSERT INTO users (username, password, role, full_name, email)
                VALUES (%s, %s, %s, %s, %s)
            """, (uname, hashed, urole, full_name, email))
            conn.commit()
            print(f"  ✅ Utilisateur '{uname}' ({urole}) créé.")
        except Error as e:
            conn.rollback()
            if "Duplicate entry" in str(e):
                print(f"  ℹ️  Utilisateur '{uname}' déjà existant.")
            else:
                print(f"  ⚠️  {uname}: {e}")
    
    cursor.close()

def seed_hospitals(conn):
    """Insère les hôpitaux de Tunisie."""
    cursor = conn.cursor()
    hospitals = [
        ('Hôpital Charles Nicolle',       'HCN-001', 'Tunis',    'Bd 9 Avril, Tunis',      36.8190, 10.1658, 'national'),
        ('Hôpital La Rabta',              'HLR-001', 'Tunis',    'Rue Jabbari, Tunis',     36.8285, 10.1722, 'national'),
        ('Hôpital Mongi Slim',            'HMS-001', 'La Marsa', 'La Marsa, Tunis',        36.8789, 10.3258, 'regional'),
        ('Hôpital Régional de Bizerte',   'HRB-001', 'Bizerte',  'Av. Habib Bourguiba',    37.2745, 9.8660,  'regional'),
        ('Hôpital Régional de Sousse',    'HRS-001', 'Sousse',   'Av. Farhat Hached',      35.8256, 10.6369, 'regional'),
        ('Hôpital Régional de Sfax',      'HRF-001', 'Sfax',     'Av. de l\'Hôpital',      34.7391, 10.7603, 'regional'),
        ('Hôpital Régional de Gabès',     'HRG-001', 'Gabès',    'Av. de la République',   33.8811, 10.0982, 'regional'),
        ('Hôpital Sahloul',               'HSH-001', 'Sousse',   'Sahloul, Sousse',        35.8400, 10.6100, 'national'),
    ]
    
    for h in hospitals:
        try:
            cursor.execute("""
                INSERT INTO hospitals (name, code, city, address, latitude, longitude, level)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
            """, h)
        except Error as e:
            if "Duplicate entry" in str(e):
                pass
            else:
                print(f"  ⚠️  {h[0]}: {e}")
    
    conn.commit()
    print(f"  ✅ {len(hospitals)} hôpitaux insérés.")

    # Ressources hospitalières
    cursor.execute("SELECT id FROM hospitals ORDER BY id")
    hospital_ids = [row[0] for row in cursor.fetchall()]

    resources_templates = [
        (450, 180, 40, 12, 12, 5, 85, 210, 30, 8,  200),  # Charles Nicolle
        (380, 150, 35, 10, 10, 4, 72, 180, 25, 7,  150),  # La Rabta
        (220, 110, 20,  8,  6, 3, 45, 120, 15, 5,  100),  # Mongi Slim
        (280, 130, 22,  7,  7, 3, 55, 140, 18, 5,  120),  # Bizerte
        (320, 145, 28,  9,  8, 3, 62, 155, 20, 6,  130),  # Sousse
        (350, 160, 30, 11,  9, 4, 68, 170, 22, 7,  140),  # Sfax
        (180,  90, 15,  5,  5, 2, 38, 100, 12, 4,   80),  # Gabès
        (400, 170, 38, 14, 11, 5, 80, 200, 28, 9,  180),  # Sahloul
    ]

    for i, h_id in enumerate(hospital_ids):
        if i < len(resources_templates):
            res = resources_templates[i]
            try:
                cursor.execute("""
                    INSERT INTO hospital_resources
                    (hospital_id, total_beds, available_beds, icu_total, icu_available,
                     operating_rooms_total, operating_rooms_avail, doctors_available,
                     nurses_available, ventilators_total, ventilators_available, blood_stock_units)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                """, (h_id,) + res)
            except Error as e:
                print(f"  ⚠️  Ressources: {e}")
    
    conn.commit()
    print("  ✅ Ressources hospitalières insérées.")
    cursor.close()

def seed_vehicles(conn):
    """Insère les véhicules d'urgence."""
    cursor = conn.cursor()
    vehicles = [
        ('SMUR-01', 'SMUR',             'SAMU Tunis',          'available',  2, 36.8190, 10.1658),
        ('SMUR-02', 'SMUR',             'SAMU Tunis',          'available',  2, 36.8200, 10.1700),
        ('AMB-01',  'Ambulance',        'Protection Civile',   'available',  2, 36.8300, 10.1500),
        ('AMB-02',  'Ambulance',        'Protection Civile',   'dispatched', 2, 36.8100, 10.1800),
        ('AMB-03',  'Ambulance',        'Croissant Rouge',     'available',  2, 36.8250, 10.1600),
        ('SMUR-03', 'SMUR',             'SAMU Sousse',         'available',  2, 35.8256, 10.6369),
        ('AMB-04',  'Ambulance',        'Protection Civile',   'available',  2, 35.8300, 10.6400),
        ('SMUR-04', 'SMUR',             'SAMU Sfax',           'available',  2, 34.7391, 10.7603),
        ('AMB-05',  'Ambulance Médicalisée', 'SAMU Bizerte',   'available',  3, 37.2745, 9.8660),
        ('HEL-01',  'Hélicoptère SAMU', 'SAMU National',       'standby',   4, 36.8190, 10.1658),
    ]
    
    for v in vehicles:
        try:
            cursor.execute("""
                INSERT INTO emergency_vehicles (code, type, unit, status, crew_count, latitude, longitude)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
            """, v)
        except Error as e:
            if "Duplicate entry" not in str(e):
                print(f"  ⚠️  {v[0]}: {e}")
    
    conn.commit()
    print(f"  ✅ {len(vehicles)} véhicules d'urgence insérés.")
    cursor.close()

def seed_demo_incident(conn):
    """Crée un incident de démonstration."""
    cursor = conn.cursor()
    
    cursor.execute("SELECT id FROM users WHERE username='crise'")
    crise = cursor.fetchone()
    crise_id = crise[0] if crise else None

    cursor.execute("SELECT COUNT(*) FROM incidents")
    count = cursor.fetchone()[0]
    
    if count == 0:
        cursor.execute("""
            INSERT INTO incidents (title, type, severity, status, description, location, latitude, longitude, victims_count, declared_by)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """, (
            'Accident de la route massif - Autoroute A1',
            'accident_route',
            'critical',
            'active',
            'Carambolage impliquant 3 camions et 8 véhicules légers.',
            'Autoroute A1, Manouba',
            36.8050,
            10.0870,
            23,
            crise_id
        ))
        conn.commit()
        
        cursor.execute("SELECT LAST_INSERT_ID()")
        incident_id = cursor.fetchone()[0]
        print(f"  ✅ Incident de démonstration créé (id={incident_id}).")

        # Victimes
        cursor.execute("SELECT id FROM hospitals LIMIT 3")
        h_ids = [row[0] for row in cursor.fetchall()]
        
        triage_levels = ['red', 'red', 'red', 'yellow', 'yellow', 'yellow', 'yellow', 'green', 'green', 'green',
                         'red', 'yellow', 'green', 'yellow', 'red', 'green', 'yellow', 'green', 'yellow', 'green',
                         'black', 'red', 'yellow']
        
        for i, triage in enumerate(triage_levels):
            h_id = h_ids[i % len(h_ids)] if h_ids else None
            cursor.execute("""
                INSERT INTO victims (incident_id, triage_level, age, gender, status, hospital_id)
                VALUES (%s, %s, %s, %s, %s, %s)
            """, (
                incident_id,
                triage,
                random.randint(18, 75),
                'M' if random.random() > 0.5 else 'F',
                'transported' if i < 10 else 'waiting',
                h_id
            ))
        
        conn.commit()
        print(f"  ✅ 23 victimes de démonstration créées.")

        # Alertes
        if h_ids:
            alerts = [
                (h_ids[0], incident_id, 'saturation_lits', 'critical', 'Saturation critique des lits'),
                (h_ids[0], incident_id, 'saturation_rea', 'warning', 'Réanimation en tension'),
                (h_ids[1], incident_id, 'personnel', 'warning', 'Manque de personnel chirurgical'),
                (None,     incident_id, 'coordination', 'info', 'Activation du Plan MASH'),
            ]
            for al in alerts:
                cursor.execute("""
                    INSERT INTO alerts (hospital_id, incident_id, type, severity, message)
                    VALUES (%s, %s, %s, %s, %s)
                """, al)
            conn.commit()
            print("  ✅ Alertes de démonstration créées.")
    else:
        print(f"  ℹ️  Incidents déjà présents ({count}).")
    
    cursor.close()

def main():
    print("\n" + "="*60)
    print("MASH-DT AI — Initialisation Base de Données MySQL/XAMPP")
    print("="*60)
    
    try:
        print("\n[1/6] Création de la base mash_db...")
        create_database()
        
        print("\n[2/6] Connexion à mash_db...")
        conn = get_conn()
        
        print("\n[3/6] Création des tables...")
        init_tables(conn)
        
        print("\n[4/6] Insertion des utilisateurs...")
        seed_users(conn)
        
        print("\n[5/6] Insertion des hôpitaux...")
        seed_hospitals(conn)
        
        print("\n[6/6] Configuration de démonstration...")
        seed_vehicles(conn)
        seed_demo_incident(conn)
        
        conn.close()
        
        print("\n" + "="*60)
        print("✅ BASE DE DONNEES MASH-DT AI INITIALISEE AVEC SUCCES !")
        print("="*60)
        print("\n📊 Comptes disponibles:")
        print("   admin   / admin123   → Administrateur")
        print("   crise   / crise123   → Cellule de crise")
        print("   hopital / hopital123 → Gestionnaire Hôpital")
        print("   samu    / samu123    → SAMU / Coordinateur")
        print("\n🔗 Accès:")
        print("   Frontend:  http://localhost:5173")
        print("   Backend:   http://localhost:5000")
        print("   phpMyAdmin: http://localhost/phpmyadmin")
        print("\n")
        
    except Exception as e:
        print(f"\n❌ ERREUR: {e}")
        import traceback
        traceback.print_exc()
        return 1
    
    return 0

if __name__ == "__main__":
    exit(main())
