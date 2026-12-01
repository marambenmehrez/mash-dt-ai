# MASH-DT AI 🚨

**Jumeau Numérique Intelligent pour la Gestion des Catastrophes et des Afflux Massifs de Victimes**

Projet de stage — ESPRIT 4ème année BI

---

## 🚀 Démarrage Rapide

### Prérequis
- Python 3.9+
- Node.js 18+
- PostgreSQL (démarré)

### 1. Lancer le Backend
Double-cliquer sur `start_backend.bat`

**OU** manuellement :
```cmd
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python init_db.py
python server.py
```
➡️ API disponible sur **http://localhost:5000**

### 2. Lancer le Frontend
Double-cliquer sur `start_frontend.bat`

**OU** manuellement :
```cmd
cd frontend
npm install
npm run dev
```
➡️ Interface sur **http://localhost:5173**

---

## 👥 Comptes Utilisateurs

| Identifiant | Mot de passe | Rôle | Dashboard |
|------------|-------------|------|-----------|
| `admin` | `admin123` | Administrateur | Vue globale, gestion complète |
| `crise` | `crise123` | Cellule de Crise | Commandement, alertes, IA |
| `hopital` | `hopital123` | Hôpital | Ressources, patients |
| `samu` | `samu123` | SAMU/SMUR | Flotte, coordination terrain |

---

## 🏗️ Architecture

```
MASH-DT-AI/
├── backend/
│   ├── server.py        ← API Flask (port 5000)
│   ├── init_db.py       ← Initialisation base de données
│   ├── requirements.txt ← Dépendances Python
│   └── .env             ← Configuration (PostgreSQL)
├── frontend/
│   └── src/
│       ├── pages/       ← 4 Dashboards (Admin, Crise, Hôpital, SAMU)
│       ├── components/  ← Composants (AIAssistant, etc.)
│       └── App.jsx      ← Routing par rôle
├── start_backend.bat    ← Script démarrage backend
└── start_frontend.bat   ← Script démarrage frontend
```

---

## 🔌 API Endpoints Principaux

| Méthode | Route | Description |
|---------|-------|-------------|
| POST | `/api/auth/login` | Authentification |
| GET | `/api/dashboard/stats` | KPIs globaux |
| GET | `/api/hospitals` | Liste hôpitaux + ressources |
| PUT | `/api/hospitals/:id/resources` | Màj ressources hôpital |
| GET | `/api/incidents` | Liste incidents |
| POST | `/api/incidents` | Créer incident |
| GET | `/api/victims` | Liste victimes |
| POST | `/api/victims` | Ajouter victime |
| GET | `/api/vehicles` | Véhicules SAMU |
| POST | `/api/vehicles/:id/dispatch` | Dépêcher véhicule |
| GET | `/api/alerts` | Alertes de saturation |
| POST | `/api/ai/predict` | Prédiction IA saturation |
| POST | `/api/ai/chat` | Assistant IA conversationnel |
| GET | `/api/ai/recommend` | Recommandations automatiques |

---

## 🛠️ Stack Technique

- **Backend** : Flask · PostgreSQL · bcrypt · pandas · numpy
- **Frontend** : React 18 · Vite · Recharts · react-router-dom
- **Design** : Dark mode · Glassmorphism · CSS Vanilla

---

> 🎓 **Projet réalisé dans le cadre du stage ESPRIT — 4ème année BI**
