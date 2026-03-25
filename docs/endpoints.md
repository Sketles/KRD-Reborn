# Endpoints y Dominios Descubiertos — KartRider Drift

> Resultado del escaneo de binarios del juego (deep string analysis)

## Dominios Nexon encontrados

### Críticos (Autenticación y API)

| Dominio | Archivo fuente | Función probable |
|---|---|---|
| `api.nexon.com` | NexonAnalytics64.dll | API principal de Nexon |
| `public.api.nexon.com` | NexonAnalytics64.dll | API pública de Nexon |
| `sso.nexon.com` | nmcogame64.dll | Single Sign-On (autenticación) |
| `platform.nexon.com` | nmcogame64.dll | Plataforma Nexon (auth/messenger/config) |
| `api.cem.nexon.com` | nps64.dll | CEM API (Customer Experience Management) |

### Secundarios (Logging/Config)

| Dominio | Archivo fuente | Función probable |
|---|---|---|
| `config.livelog.nexon.com` | NexonAnalytics64.dll | Configuración del sistema de logging |
| `livelog.nexon.com` | NexonAnalytics64.dll | Servidor de logging/telemetría |
| `jp.livelog.nexon.com` | NexonAnalytics64.dll | Logging región Japón |
| `ngm.nexon.net` | nmcogame64.dll | Nexon Game Manager |
| `ngm.nexoneu.com` | nmcogame64.dll | Nexon Game Manager (Europa) |
| `note.nexon.com` | nmcogame64.dll | Sistema de notas/notificaciones |
| `pfrpt.nexon.com` | nmcogame64.dll | Performance Report |
| `platform.nexon.co.jp` | nmcogame64.dll | Plataforma Nexon (Japón) |
| `stage-api.cem.nexon.com` | nps64.dll | API CEM de staging |
| `auth.tiancity.com` | nmcogame64.dll | Auth para región China |
| `sso.auth.tiancity.com` | nmcogame64.dll | SSO China |

## Rutas/Endpoints específicos

| Ruta | Contexto |
|---|---|
| `/toy/v2/country` | Detectar país del jugador |
| `/v2/configurations/na_grclist_query` | Configuraciones GRC (Game Rating) |
| `/v2/configurations/na_time_sync` | Sincronización de tiempo |
| `/Messenger/version.xml` | Versión del messenger |
| `/Auth/Messenger503/version.xml` | Auth messenger v503 |
| `/Auth/Messenger506/version.xml` | Auth messenger v506 |
| `/Auth/Messenger508/version.xml` | Auth messenger v508 |
| `/common/pfrpt_config.xml` | Config de performance report |
| `/ngm` | Nexon Game Manager endpoint |

## Parámetros de autenticación descubiertos

Del JSON encontrado en `NexonAnalytics64.dll`:

```json
{
  "execution-type": "<int>",
  "service-id": "<string>",
  "account-no": "<string>",
  "nexon-sn": "<string>",
  "session-id": "<string>",
  "config-server": {
    "default-protocol": "http",
    "address-list": ["<url>"]
  },
  "log-server": {
    "default-protocol": "..."
  }
}
```

**Funciones clave de `nexon_api_x64.dll`:**
- `nxapi_get_client_token` — obtiene token de autenticación del cliente
- Busca ejecutables: `nexon_client.exe`, `nexon_runtime.exe`
- SDK: "Nexon API SDK for Arena"

## Clases de conexión (NexonAnalytics64.dll)

- `HttpConnection` / `HttpsConnection`
- `TcpConnection` / `TcpSslConnection`
- `ProxyHttpConnection` / `ProxyHttpsConnection`

## Para el archivo hosts

Todos los dominios que deben redirigirse a `127.0.0.1`:

```
127.0.0.1 api.nexon.com
127.0.0.1 public.api.nexon.com
127.0.0.1 sso.nexon.com
127.0.0.1 platform.nexon.com
127.0.0.1 api.cem.nexon.com
127.0.0.1 config.livelog.nexon.com
127.0.0.1 livelog.nexon.com
127.0.0.1 ngm.nexon.net
127.0.0.1 note.nexon.com
127.0.0.1 pfrpt.nexon.com
127.0.0.1 platform.nexon.co.jp
127.0.0.1 jp.livelog.nexon.com
127.0.0.1 ngm.nexoneu.com
127.0.0.1 stage-api.cem.nexon.com
```
