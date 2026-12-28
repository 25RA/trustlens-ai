.PHONY: help api-install api-test ml-install ml-test extension-test web-install web-lint web-build test

help:
	@echo "Available targets:"
	@echo "  api-install     Install FastAPI backend dependencies"
	@echo "  api-test        Run backend pytest suite"
	@echo "  ml-install      Install ML pipeline dependencies"
	@echo "  ml-test         Run synthetic-data ML pipeline tests"
	@echo "  extension-test  Validate manifest, JS syntax, and extension unit tests"
	@echo "  web-install     Install Next.js frontend dependencies (npm ci)"
	@echo "  web-lint        Run Next.js ESLint check"
	@echo "  web-build       Run Next.js production build"
	@echo "  test            Run all backend, ML, and extension tests"

api-install:
	python -m pip install -r services/api/requirements.txt

api-test:
	cd services/api && python -m pytest -v

ml-install:
	python -m pip install -r services/ml/requirements.txt

ml-test:
	python -m pytest services/ml/tests -v

extension-test:
	cd apps/extension && node -e "JSON.parse(require('fs').readFileSync('manifest.json','utf8'))"
	cd apps/extension && node --check src/shared/logic.js && node --check src/content/content.js && node --check src/background/service-worker.js && node --check src/popup/popup.js && node --check src/sidepanel/sidepanel.js
	cd apps/extension && node --test tests/extension.test.mjs

web-install:
	cd apps/web && npm ci

web-lint:
	cd apps/web && npm run lint

web-build:
	cd apps/web && npm run build

test: api-test ml-test extension-test
