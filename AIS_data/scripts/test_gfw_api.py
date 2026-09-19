import os
import requests
from dotenv import load_dotenv

load_dotenv()

TOKEN = os.getenv("GFW_API_TOKEN")

if not TOKEN:
    raise ValueError("GFW_API_TOKEN not found in .env")

url = "https://gateway.api.globalfishingwatch.org/v3/vessels/search"

params = {
    "query": "7831410",
    "datasets[0]": "public-global-vessel-identity:latest"
}

headers = {
    "Authorization": f"Bearer {TOKEN}"
}

response = requests.get(
    url,
    params=params,
    headers=headers,
    timeout=30
)

print("HTTP Status:", response.status_code)

if response.ok:
    data = response.json()

    print("API connection successful!")
    print("Total matches:", data.get("total"))

    for vessel in data.get("entries", []):
        print(vessel)

else:
    print("API request failed")
    print(response.text)