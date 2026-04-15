.PHONY: run-backend run-frontend run-all migrate shell clean

# Default: Start both servers (requires multiple terminals or backgrounding)
run-all:
	@echo "Starting BEIS Full-Stack System..."
	./.venv/bin/python manage.py runserver 0.0.0.0:8000 & \
	cd frontend && npm run dev -- --host 0.0.0.0

# Start only the Django Backend
run-backend:
	./.venv/bin/python manage.py runserver 0.0.0.0:8000

# Start only the React Frontend
run-frontend:
	cd frontend && npm run dev -- --host 0.0.0.0

# Database operations
migrate:
	./.venv/bin/python manage.py makemigrations
	./.venv/bin/python manage.py migrate

shell:
	./.venv/bin/python manage.py shell

# Cleanup temporary files
clean:
	find . -type d -name "__pycache__" -exec rm -rf {} +
	rm -f *.log
	@echo "Cleanup complete."