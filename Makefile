up:
	docker compose up --build

down:
	docker compose down -v

lint:
	python -m compileall services/api/app services/worker services/ml

install:
	pip install -r services/api/requirements.txt
	pip install -r services/ml/requirements.txt
