# ⚡ Bangalore Electricity Intelligence System (BEIS)
**AI-driven Decision System & Forecasting for Karnataka Power Grid**

---

## 🏛️ Project Architecture
The BEIS follows a modern, professional **Decoupled Architecture**, separating the intelligence engine from the user interface for maximum scalability and research-grade performance.

### 🧠 Backend (Django + DRF)
The core intelligence layer is built on **Django 4.2+** and **Django REST Framework**. It handles:
- **State-wide Consumption Generation**: Physics-informed synthetic data mirroring actual KPTCL patterns.
- **ML Forecasting Engines**: Ensemble model logic (ARIMA-like, Prophet, LSTM) provided via REST APIs.
- **IOT Pulse Emulator**: Real-time grid health monitoring and scraper fallback logic.

### 🎨 Frontend (React + Vite + Tailwind 4)
A high-performance interactive dashboard featuring:
- **Interactive Geocentric Mapping**: Visualizing load distribution across Bangalore zones.
- **Real-time Metrics**: Live frequency and demand pulse tracking.
- **Forecasting Sandbox**: What-if scenario simulation with temperature anomaly inputs.

---

## 📂 Project Structure (Django Standard)

| Directory | Purpose |
| :--- | :--- |
| `core/` | **Project Core**: Global settings, URL routing, and WSGI/ASGI configs. |
| `grid_intelligence/` | **App Engine**: Models, Views, Serializers, and Prediction logic. |
| `frontend/` | **React Workspace**: Vite-based frontend application. |
| `db.sqlite3` | **Persistence Layer**: Local development database. |
| `.venv/` | **Environment**: Managed Python virtual environment. |

---

## 🚀 Execution Guide

### 1. Backend Setup & Run
```bash
# Start the Django development server
./.venv/bin/python manage.py runserver 0.0.0.0:8000
```
API is served at: `http://localhost:8000/grid/`

### 2. Frontend Setup & Run
```bash
# Navigate to frontend and start Vite
cd frontend
npm run dev -- --host 0.0.0.0
```
UI is served at: `http://localhost:5173/`

---

## 📊 Technical Specs
- **Logic Engine**: `grid_intelligence/services.py`
- **API Serializers**: `grid_intelligence/serializers.py`
- **UI Components**: `frontend/src/components/`
- **Database Schema**: `grid_intelligence/models.py`
