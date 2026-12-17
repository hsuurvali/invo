FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY finance.py model_router.py orchestration.py agent_api.py api.py db.py lab.py sync.py worker.py schema.sql ./
USER 10001
CMD ["uvicorn","api:app","--host","0.0.0.0","--port","8000","--no-access-log"]
