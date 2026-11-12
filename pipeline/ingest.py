"""Download original EEA Parquet files before any transformation."""
import argparse
import hashlib
import json
from datetime import date, datetime, timezone
from pathlib import Path
from urllib.parse import urlparse
from zoneinfo import ZoneInfo

import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

API = "https://eeadmz1-downloads-api-appservice.azurewebsites.net"
STATIONS = "https://air.discomap.eea.europa.eu/arcgis/rest/services/AirQuality/AirQualityDownloadServiceEUMonitoringStations/MapServer/0/query"
SOURCE = "https://www.eea.europa.eu/en/datahub/datahubitem-view/778ef9f5-6293-4846-badd-56a29c70880d"
LOCAL = ZoneInfo("Europe/Bucharest")


def window(start, end):
    first, last = date.fromisoformat(start), date.fromisoformat(end)
    if first >= last:
        raise ValueError("start must precede end (exclusive)")
    return (datetime.combine(d, datetime.min.time(), LOCAL).astimezone(timezone.utc) for d in (first, last))


def session():
    client = requests.Session()
    retry = Retry(total=3, backoff_factor=1, status_forcelist=[429, 500, 502, 503, 504], allowed_methods=["GET", "POST"], respect_retry_after_header=False)
    client.mount("https://", HTTPAdapter(max_retries=retry))
    return client


def download(start, end, root=Path("data/raw"), dataset=1):
    begin, finish = window(start, end)
    now = datetime.now(timezone.utc)
    batch = root / now.strftime("%Y%m%dT%H%M%S%fZ")
    batch.mkdir(parents=True)
    query = {"countries": ["RO"], "cities": ["Iasi"], "pollutants": [f"http://dd.eionet.europa.eu/vocabulary/aq/pollutant/{p}" for p in (5, 6001)], "dataset": dataset, "aggregationType": "hour", "dateTimeStart": begin.isoformat(), "dateTimeEnd": finish.isoformat()}
    client = session()
    listing = client.post(API + "/ParquetFile/urls", json=query, timeout=(15, 90))
    listing.raise_for_status()
    (batch / "urls.csv").write_bytes(listing.content)
    urls = sorted(set(line.strip() for line in listing.content.decode("utf-8-sig").splitlines() if line.startswith("https://")))
    if not urls:
        raise ValueError("EEA returned no files; no manifest or snapshot published")
    meta_query = {"where": "CountryCode='RO' AND AirQualityStationEoICode IN ('RO0083A','RO0084A','RO0085A')", "outFields": "*", "outSR": 4326, "f": "json"}
    metadata = client.get(STATIONS, params=meta_query, timeout=(15, 60))
    metadata.raise_for_status()
    if "error" in metadata.json() or len(metadata.json().get("features", [])) != 3:
        raise ValueError("Station metadata query failed")
    (batch / "stations.json").write_bytes(metadata.content)
    files = []
    for url in urls:
        parsed = urlparse(url)
        if parsed.hostname != "eeadmz1batchservice02.blob.core.windows.net" or not parsed.path.endswith(".parquet"):
            raise ValueError("Unexpected source URL")
        response = client.get(url, timeout=(15, 120))
        response.raise_for_status()
        filename = Path(parsed.path).name
        (batch / filename).write_bytes(response.content)
        files.append({"name": filename, "url": url, "bytes": len(response.content), "sha256": hashlib.sha256(response.content).hexdigest(), "etag": response.headers.get("ETag"), "lastModified": response.headers.get("Last-Modified")})
    manifest = {"batchId": batch.name, "retrievedAt": now.isoformat(), "source": SOURCE, "endpoint": API + "/ParquetFile/urls", "query": query, "window": {"start": start, "endExclusive": end, "timezone": "Europe/Bucharest"}, "sourceTimezone": "+01:00", "metadataQuery": {"url": STATIONS, "params": meta_query}, "fileCount": len(files), "files": files}
    (batch / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    return batch


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--start", required=True, help="First Bucharest date, inclusive")
    parser.add_argument("--end", required=True, help="Last Bucharest date, exclusive")
    parser.add_argument("--raw", type=Path, default=Path("data/raw"))
    parser.add_argument("--dataset", type=int, choices=[1, 2], default=1)
    args = parser.parse_args()
    print(download(args.start, args.end, args.raw, args.dataset))
