FROM python:3.13-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY groovemelt ./groovemelt
RUN useradd --uid 1000 app && mkdir /data && chown app /data
USER app
ENV GROOVEMELT_DATA=/data TZ=UTC PYTHONUNBUFFERED=1
VOLUME /data
EXPOSE 8090
HEALTHCHECK --interval=30s --start-period=20s --start-interval=2s CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8090/api/health', timeout=4)"
CMD ["uvicorn", "groovemelt.main:app", "--host", "0.0.0.0", "--port", "8090"]
