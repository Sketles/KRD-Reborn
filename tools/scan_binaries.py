import os
import re

GAME_BASE = r"j:\Kart Rider Drift MODELO EXPORTER\BASE COMPLETA DEL JUEGO"
OUTPUT_FILE = os.path.join(GAME_BASE, "tools", "scan_results.txt")

BINARIES = [
    os.path.join(GAME_BASE, "KartDrift", "Binaries", "Win64", "KartDrift-Win64-Shipping.exe"),
    os.path.join(GAME_BASE, "KartDrift", "Binaries", "Win64", "nexon_api_x64.dll"),
    os.path.join(GAME_BASE, "KartDrift", "Binaries", "Win64", "NexonAnalytics64.dll"),
    os.path.join(GAME_BASE, "KartDrift", "Binaries", "Win64", "nmcogame64.dll"),
    os.path.join(GAME_BASE, "KartDrift", "Binaries", "Win64", "nps64.dll"),
    os.path.join(GAME_BASE, "KartDrift", "Binaries", "Win64", "blackvari.dll"),
]

URL_RE = re.compile(rb'https?://[a-zA-Z0-9\-_.]+\.[a-zA-Z]{2,}[/a-zA-Z0-9\-_.%?&=]*')
DOMAIN_RE = re.compile(rb'[a-zA-Z0-9\-]+\.(nexon\.[a-z.]+|playnexon\.[a-z]+|nxfs\.[a-z]+|ngameservice\.[a-z]+|nmgs\.[a-z]+|nprotect\.[a-z]+|wellbia\.[a-z]+|amazonaws\.com|gamelift\.[a-z]+|vivox\.com)')

skip_domains = ['w3.org', 'schema.org', 'openssl.org', 'example.com', 'curl.se', 'microsoft.com/crt']

lines = []

for bp in BINARIES:
    name = os.path.basename(bp)
    if not os.path.exists(bp):
        lines.append(f"\n=== {name} === [NOT FOUND]")
        continue
    
    sz = os.path.getsize(bp)
    lines.append(f"\n=== {name} ({sz/1024/1024:.1f} MB) ===")
    
    with open(bp, 'rb') as f:
        data = f.read()
    
    urls = set()
    for m in URL_RE.finditer(data):
        u = m.group(0).decode('utf-8', errors='ignore').strip()
        if not any(s in u.lower() for s in skip_domains) and len(u) > 12:
            urls.add(u)
    
    domains = set()
    for m in DOMAIN_RE.finditer(data):
        d = m.group(0).decode('utf-8', errors='ignore').strip()
        domains.add(d)
    
    if urls:
        lines.append("  URLs:")
        for u in sorted(urls):
            lines.append(f"    {u}")
    
    if domains:
        lines.append("  Domains:")
        for d in sorted(domains):
            lines.append(f"    {d}")
    
    if not urls and not domains:
        lines.append("  (no URLs or relevant domains found)")

output = "\n".join(lines)
with open(OUTPUT_FILE, "w", encoding='utf-8') as f:
    f.write(output)
print(output)
print(f"\nSaved to: {OUTPUT_FILE}")
