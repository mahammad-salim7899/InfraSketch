# InfraSketch Sample Payloads

These files are ready-made request bodies for `POST /generate`.

## Files

```text
web-api-db-docker.json
full-stack-kubernetes.json
storage-heavy-docker.json
```

## Use With PowerShell

Start the backend:

```powershell
cd E:\InfraSketch
python -m uvicorn backend.app.main:app --reload --host 127.0.0.1 --port 8000
```

In another terminal, send a sample:

```powershell
$body = Get-Content -Raw samples\web-api-db-docker.json
Invoke-WebRequest -UseBasicParsing http://127.0.0.1:8000/generate -Method POST -ContentType "application/json" -Body $body
```

## Use In Frontend

Frontend can use the JSON shape directly:

```js
await fetch(`${apiUrl}/generate`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload),
})
```

## Notes

Edges mean:

```text
source depends on target
```

So this:

```json
{
  "source": "api-1",
  "target": "db-1"
}
```

means the API depends on the database.
