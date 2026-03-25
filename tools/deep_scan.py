import os
import re

GAME_BASE = r"j:\Kart Rider Drift MODELO EXPORTER\BASE COMPLETA DEL JUEGO"
OUTPUT = os.path.join(GAME_BASE, "tools", "deep_scan_results.txt")

BINARIES = [
    os.path.join(GAME_BASE, "KartDrift", "Binaries", "Win64", "KartDrift-Win64-Shipping.exe"),
    os.path.join(GAME_BASE, "KartDrift", "Binaries", "Win64", "nexon_api_x64.dll"),
    os.path.join(GAME_BASE, "KartDrift", "Binaries", "Win64", "NexonAnalytics64.dll"),
    os.path.join(GAME_BASE, "KartDrift", "Binaries", "Win64", "nmcogame64.dll"),
    os.path.join(GAME_BASE, "KartDrift", "Binaries", "Win64", "nps64.dll"),
    os.path.join(GAME_BASE, "KartDrift", "Binaries", "Win64", "blackvari.dll"),
    os.path.join(GAME_BASE, "KartDrift", "Binaries", "Win64", "NGClient64.aes"),
]

# Keywords to search for in ASCII and UTF-16LE strings
keywords = [
    b'nexon', b'kartdrift', b'kartrider', b'auth', b'login', b'token',
    b'session', b'account', b'profile', b'inventory', b'matchmak', b'lobby',
    b'gamelift', b'vivox', b'ngservice', b'nprotect', b'wellbia',
    b'api.', b'gateway', b'/api/', b'/v1/', b'/v2/', b'amazonaws',
    b'playnexon', b'.nexon.', b'nxfs', b'nmgs', b'launcher',
    b'server_url', b'server_host', b'endpoint', b'base_url',
    b'connect', b'signin', b'signup', b'register',
]

lines = []

for bp in BINARIES:
    name = os.path.basename(bp)
    if not os.path.exists(bp):
        continue
    
    sz = os.path.getsize(bp)
    lines.append(f"\n{'='*60}")
    lines.append(f"FILE: {name} ({sz/1024/1024:.1f} MB)")
    lines.append('='*60)
    
    with open(bp, 'rb') as f:
        data = f.read()
    
    found = set()
    
    for kw in keywords:
        # Search ASCII
        idx = 0
        while True:
            idx = data.find(kw, idx)
            if idx == -1:
                break
            start = max(0, idx - 40)
            end = min(len(data), idx + 120)
            chunk = data[start:end]
            # Extract printable ASCII strings
            strings = re.findall(rb'[\x20-\x7e]{10,}', chunk)
            for s in strings:
                decoded = s.decode('ascii', errors='ignore').strip()
                if kw.decode('ascii', errors='ignore').lower() in decoded.lower():
                    found.add(decoded)
            idx += 1
        
        # Search UTF-16LE (wide strings)
        kw_wide = kw.replace(b'.', b'\x00.').replace(b'/', b'\x00/')
        # Simple approach: look for null-interleaved version
        kw_utf16 = b''.join(bytes([b, 0]) for b in kw)
        idx = 0
        while True:
            idx = data.find(kw_utf16, idx)
            if idx == -1:
                break
            start = max(0, idx - 80)
            end = min(len(data), idx + 240)
            chunk = data[start:end]
            # Decode as UTF-16LE
            try:
                decoded_wide = chunk.decode('utf-16-le', errors='ignore')
                # Extract printable portions
                parts = re.findall(r'[\x20-\x7e]{10,}', decoded_wide)
                for p in parts:
                    if kw.decode('ascii', errors='ignore').lower() in p.lower():
                        found.add(f"[WIDE] {p}")
            except:
                pass
            idx += 2
    
    if found:
        for s in sorted(found):
            lines.append(f"  {s}")
    else:
        lines.append("  (nothing found)")

output = "\n".join(lines)
with open(OUTPUT, "w", encoding='utf-8') as f:
    f.write(output)
print(output[:5000])
print(f"\n... Full results in: {OUTPUT}")
