# 🗺️ Mapa Completo: Base del Juego KartRider Drift

> **Propósito**: Documentar la estructura completa del juego instalado para entender qué componentes deben ser interceptados, simulados o reemplazados para lograr el revival offline/online.

---

## 📊 Resumen Ejecutivo

| Aspecto | Detalle |
|---|---|
| **Motor** | Unreal Engine 4 (build Win64-Shipping) |
| **Tamaño total de assets** | ~27 GB en 28 archivos PAK |
| **Ejecutable principal** | `KartDrift-Win64-Shipping.exe` (49 MB) |
| **Lanzador** | `KartDrift.exe` (333 KB) — launcher/wrapper |
| **Anti-cheat** | Nexon BlackCipher (GameGuard) |
| **Audio** | FMOD Studio (~260 bancos de sonido) |
| **Multiplayer backend** | AWS GameLift |
| **Chat de voz** | Vivox |
| **Autenticación** | Nexon API (no Steam auth) |
| **Físicas** | PhysX 3 (NVIDIA) |
| **Navegador embebido** | Chromium Embedded Framework (CEF3) |

---

## 🏗️ Árbol de Directorios Principal

```
BASE COMPLETA DEL JUEGO/
├── KartDrift.exe                    ← Launcher (333 KB)
├── Manifest_NonUFSFiles_Win64.txt   ← Lista de archivos no empaquetados
├── docs/
│   └── contexto.md                  ← Contexto del proyecto
│
├── Engine/                          ← Motor Unreal Engine 4
│   ├── Binaries/
│   │   ├── Win64/                   ← Ejecutables del motor
│   │   │   ├── CrashReportClient.exe
│   │   │   └── UnrealCEFSubProcess.exe
│   │   └── ThirdParty/              ← Librerías de terceros
│   │       ├── CEF3/                ← Chromium Embedded Framework
│   │       ├── DbgHelp/             ← Debug helpers
│   │       ├── NVIDIA/              ← GeForce NOW + Aftermath
│   │       ├── Ogg/                 ← Codec de audio
│   │       ├── OpenXR/              ← Soporte VR (no usado activamente)
│   │       ├── PhysX3/              ← Motor de físicas (7 DLLs)
│   │       ├── Steamworks/          ← Steam API (steam_api64.dll)
│   │       ├── Vorbis/              ← Codec de audio
│   │       └── Windows/             ← XAudio2 (audio de Windows)
│   ├── Extras/
│   │   └── Redist/                  ← Prerequisitos (UE4 redist)
│   ├── Plugins/
│   │   └── FMODStudio/              ← Plugin de audio FMOD
│   └── Programs/
│       └── CrashReportClient/       ← Cliente de reportes de crash
│
└── KartDrift/                       ← Contenido del juego
    ├── Binaries/Win64/              ← Ejecutable del juego + DLLs
    ├── Content/                     ← Assets del juego
    │   ├── FMOD/Desktop/            ← ~260 bancos de audio
    │   ├── Movies/                  ← Videos del juego
    │   ├── Paks/                    ← 28 archivos PAK (~27 GB)
    │   └── Splash/                  ← Pantallas de carga
    └── Plugins/                     ← Plugins del juego
        ├── GameLiftServerSDK/       ← AWS GameLift (multiplayer)
        └── KdPlugins/
            └── VivoxCoreUE4Plugin/  ← Chat de voz Vivox
```

---

## 🔴 Sistemas Críticos a Interceptar/Reemplazar

### 1. 🔐 Sistema de Autenticación Nexon

Los DLLs de autenticación de Nexon son el **principal bloqueante** para iniciar el juego.

| Archivo | Tamaño | Función |
|---|---|---|
| `nexon_api_x64.dll` | 225 KB | **API principal de Nexon** — autenticación, tokens, sesión |
| `NexonAnalytics64.dll` | 4 MB | Analíticas/telemetría de Nexon |
| `nmcogame64.dll` | 458 KB | Nexon MCO Game — comunicación con servidores de juego |
| `nps64.dll` | 351 KB | Nexon Platform Services — servicios de plataforma |
| `NGClient64.aes` | 11 MB | Nexon GameGuard client (anti-cheat, cifrado AES) |

> [!CAUTION]
> **Flujo de autenticación actual**: `Steam → KartDrift.exe (launcher) → nexon_api_x64.dll → Servidores Nexon → KartDrift-Win64-Shipping.exe`
> 
> Los servidores de Nexon ya no existen. Este flujo debe ser interceptado y redirigido a un servidor local.

**Estrategia propuesta**:
- Redirigir dominios de Nexon via archivo `hosts` de Windows → `127.0.0.1`
- Crear servidor local que responda los endpoints de autenticación
- Posiblemente reemplazar `nexon_api_x64.dll` con un DLL stub/proxy

---

### 2. 🛡️ Sistema Anti-Cheat: BlackCipher (GameGuard)

Localizado en `KartDrift/Binaries/Win64/BlackCipher/`:

| Archivo | Tamaño | Función |
|---|---|---|
| `BlackCall64.aes` | 41 MB | Módulo de llamadas cifrado |
| `BlackCipher64.aes` | 45 MB | Motor anti-cheat principal cifrado |
| `BlackXchg.aes` | 9 MB | Módulo de intercambio cifrado |
| `config.bc` | 17 KB | Configuración de BlackCipher |
| `CrashReporter.dll` | 1 MB | Reporter de crashes (32-bit) |
| `CrashReporter_64.dll` | 1.4 MB | Reporter de crashes (64-bit) |
| Varios `.log` y `.dmp` | — | Logs y crash dumps históricos |

> [!WARNING]
> BlackCipher/GameGuard es un sistema anti-cheat invasivo que puede impedir la ejecución si no puede conectarse a sus servidores. Los archivos `.aes` están cifrados. Necesita ser **deshabilitado o bypasseado** para que el juego arranque sin conectividad.

**Estrategia propuesta**:
- Investigar si el juego puede iniciar sin BlackCipher
- Si no, crear DLLs stub que simulen las respuestas esperadas
- Alternativamente, parchear el ejecutable para saltarse la verificación anti-cheat

---

### 3. 🌐 Sistema Multiplayer: AWS GameLift

Plugin: `KartDrift/Plugins/GameLiftServerSDK/`

GameLift es el servicio de matchmaking y hosting de servidores de juego de Amazon. Se usa para:
- Crear sesiones de juego
- Matchmaking entre jugadores
- Hosting de servidores dedicados

**Para Fase 1 (offline)**: No es necesario replicarlo — las carreras con bots no necesitan GameLift.
**Para Fase 2 (online)**: Necesitará un reemplazo (servidor propio con matchmaking simple).

---

### 4. 🎤 Sistema de Voz: Vivox

Plugin: `KartDrift/Plugins/KdPlugins/VivoxCoreUE4Plugin/`
DLL: `vivoxsdk.dll`

Chat de voz en tiempo real durante las carreras. 

**Para Fase 1**: No es necesario — funcionalidad prescindible para modo offline.
**Para Fase 2**: Podría reemplazarse con una alternativa open-source o simplemente omitirse.

---

### 5. 🔗 Integración con Steam

DLL: `Engine/Binaries/ThirdParty/Steamworks/Steamv153/Win64/steam_api64.dll`

Steam actúa **solo como lanzador**, la autenticación real es de Nexon. Sin embargo, el juego podría verificar que Steam esté activo. 

**Estrategia**: Mantener Steam instalado como requisito, pero interceptar la cadena de autenticación post-Steam.

---

## 📦 Contenido del Juego (Assets)

### Archivos PAK (Unreal Engine Pak Files)

28 archivos PAK conteniendo **todos los assets del juego** (modelos 3D, texturas, mapas, configuraciones, UI, etc.):

| PAK | Tamaño | Posible Contenido |
|---|---|---|
| `pakchunk0` | 617 MB | Core/Base del juego |
| `pakchunk1` | 259 MB | Assets complementarios |
| `pakchunk2` | 80 MB | Assets menores |
| `pakchunk3` | 308 MB | Assets de contenido |
| `pakchunk4` | 9 MB | Configuraciones/metadata |
| `pakchunk5` | 856 MB | Assets de pistas/tracks |
| `pakchunk6` | 645 MB | Assets de pistas/tracks |
| `pakchunk7` | 1.0 GB | Assets grandes (karts/personajes) |
| `pakchunk8` | 922 MB | Assets grandes |
| `pakchunk9` | 484 MB | Assets medianos |
| `pakchunk10` | 569 MB | Assets de contenido |
| `pakchunk11` | 891 MB | Assets grandes |
| `pakchunk12` | 692 MB | Assets de contenido |
| `pakchunk13` | 674 MB | Assets de contenido |
| `pakchunk14` | **3.1 GB** | **Chunk más grande** — texturas/modelos HD |
| `pakchunk15` | 1.1 GB | Assets grandes |
| `pakchunk16` | 1.8 GB | Assets grandes |
| `pakchunk17` | 271 MB | Assets medianos |
| `pakchunk18` | 394 MB | Assets medianos |
| `pakchunk21` | 1.4 GB | Assets grandes |
| `pakchunk22` | 1.1 GB | Assets grandes |
| `pakchunk26` | 1.3 GB | Assets grandes |
| `pakchunk27` | **3.7 GB** | **Segundo más grande** |
| `pakchunk27optional` | 10 MB | Contenido opcional |
| `pakchunk30` | 1.1 GB | Assets de contenido |
| `pakchunk39` | 1.5 GB | Assets de contenido |
| `pakchunk40` | 994 MB | Assets de contenido |
| `pakchunk41` | 2.1 GB | Assets grandes |

> [!TIP]
> Los archivos PAK contienen los karts, pistas, skins, stickers y todo el contenido visual del juego. Pueden ser extraídos con herramientas como **UnrealPak** o **FModel** para inventariar el contenido disponible.

---

### 🎵 Sistema de Audio FMOD

~260 bancos de sonido organizados por categoría:

| Categoría | Ejemplos | Cantidad |
|---|---|---|
| **Ambient** (ambientes) | Desert, Factory, Forest, Ice, Mine, Moonhill, Village, World | 13 |
| **BGM** (música) | InGame, Lobby, Track_Desert, Track_Forest, Track_Ice, etc. | 25+ |
| **Karts** (sonidos de kart) | Kart.bank | 1 |
| **Characters** (C_XXX) | C_001 a C_059 — sonidos de ~50 personajes | ~50 |
| **Items** (I-XXX) | I-002 a I-036 — sonidos de ~20 items | ~20 |
| **Tracks** (pistas) | Track.bank | 1 |
| **Objetos de pista** | Bat, Bear, Cat, Dog, Dinosaur, Ghost, Robot, etc. | 30+ |
| **Modos de juego** | Mode_1 a Mode_4 | 4 |
| **HUD/UI** | HUD.bank, OutGame.bank, InGame.bank | 3 |
| **Tutorial/License** | Tutorial.bank, License_3 a License_10 | 10 |
| **Skills** | Skill.bank | 1 |
| **Numerados** (genéricos) | 1007, 1014, 2001-2066 | ~70 |
| **Master** | Master.bank, Master.strings.bank | 2 |

---

### 🎬 Videos del Juego

```
Movies/
├── Nexon_Unreal_Logo.mp4            ← Logo de intro
├── Mov_Cinematics/
│   ├── Epilogue/KD_Drift_Epilogue.mp4
│   └── Season/KD_Pirate_OpeningCinematic_Full.mp4
├── Mov_Mode/MP4_Mode/               ← Videos de cada modo de juego
│   ├── Custom_ModeMov_01.mp4
│   ├── Gp_ModeMov_02.mp4
│   ├── Item_ModeMov_01.mp4
│   ├── License_ModeMov_01.mp4
│   ├── ModeLabs_ModeMov_02.mp4
│   ├── Replay_ModeMov_01.mp4
│   ├── Speed_ModeMov_01.mp4
│   ├── TimeAttack_ModeMov_01.mp4
│   └── UnlimitedBooster_ModeMov_01.mp4
├── Mov_Onboarding/MP4_Onboarding/   ← Tutoriales de items
│   ├── Item_Angel.mp4, Item_Banana.mp4, Item_Barricade.mp4
│   ├── Item_Booster.mp4, Item_EMP.mp4, Item_Magnet.mp4
│   ├── Item_Rocket.mp4, Item_Scanner.mp4, Item_Shield.mp4
│   ├── Item_Sirens.mp4, Item_ThunderBolt.mp4, Item_UFO.mp4
│   └── Item_Waterbomb.mp4, Item_Waterfly.mp4
└── Mov_Tutorial/MP4_Tutorial/       ← Tutoriales de gameplay
    ├── Tuto_DriftAssist.mp4
    ├── Tuto_Fallwall.mp4
    ├── Tuto_GuideLine.mp4
    ├── Tuto_Speed_01.mp4
    └── Tuto_Speed_02.mp4
```

---

## 🎮 Modos de Juego Identificados (por videos/audio)

Según los archivos de video y audio, el juego tiene los siguientes modos:

| Modo | Archivo de referencia |
|---|---|
| **Speed** (velocidad) | Speed_ModeMov_01.mp4 |
| **Item** (items) | Item_ModeMov_01.mp4 |
| **Custom** (personalizado) | Custom_ModeMov_01.mp4 |
| **Grand Prix** (GP) | Gp_ModeMov_02.mp4 |
| **License** (licencia/tutorial) | License_ModeMov_01.mp4 |
| **Mode Labs** (experimental) | ModeLabs_ModeMov_02.mp4 |
| **Replay** | Replay_ModeMov_01.mp4 |
| **Time Attack** | TimeAttack_ModeMov_01.mp4 |
| **Unlimited Booster** | UnlimitedBooster_ModeMov_01.mp4 |

---

## 🗺️ Pistas/Tracks Identificados (por audio)

Los bancos de audio FMOD revelan las siguientes pistas/ambientes:

| Tema | Pista identificada |
|---|---|
| **Desert** | Desierto |
| **Factory** | Fábrica |
| **Forest** | Bosque |
| **Ice** | Hielo |
| **Mine** | Mina |
| **Moonhill** | Colina Lunar |
| **SNU** | Seoul National University (real) |
| **SRB** | (pista específica) |
| **Tomb** | Tumba/Templo |
| **Village** | Aldea |
| **WKC** | World Kart Championship |
| **World (I02-I13)** | Pistas del modo mundo (6+) |
| **World (R01-R12)** | Pistas del modo mundo reversed (6+) |

---

## 🐾 Objetos/NPCs en Pistas (por audio)

| Objeto/Animal | Bancos |
|---|---|
| Murciélago, Oso, Gato, Perro | Bat, Bear, Cat, Dog |
| Dinosaurio, Burro, Águila | Dinosaur, Donkey, Eagle |
| Flamenco, Fantasma, Mono | Flamingo, Ghost, Monkey |
| Búho, Panda, Loro, Conejo | Owl, Panda, Parrot, Rabbit |
| Raya, Robot, Tiburón, Serpiente | Ray, Robot, Shark, Snake |
| Gaviota, Paloma, Pulpo, Cangrejo | Seagull, Pigeon, Octopus, Crab |
| Ardilla, Caracol, Tucán | Squirrel, Snail, Toucan |
| Drone, Esqueleto, Humanos (6) | Drone, Skeleton, Human_01-06 |
| Cañón, Cámara, Árbol Bruja | Cannon, Camera, Witchtree |

---

## 🔧 Items del Juego (por videos de onboarding)

| Item | Descripción probable |
|---|---|
| **Angel** | Protección/revive |
| **Banana** | Obstáculo en pista |
| **BigBanana** | Banana gigante |
| **Barricade** | Barrera en pista |
| **Booster** | Impulso de velocidad |
| **EMP** | Pulso electromagnético |
| **Magnet** | Imán (atrae/repele) |
| **Rocket** | Misil dirigido |
| **Scanner** | Escáner (revela posiciones) |
| **Shield** | Escudo protector |
| **Sirens** | Sirena (efecto AoE) |
| **ThunderBolt** | Rayo |
| **UFO** | OVNI (control remoto) |
| **Waterbomb** | Bomba de agua |
| **Waterfly** | Mosca de agua |

---

## 🔄 Mapa de Dependencias para el Revival

```mermaid
graph TD
    A[Steam<br/>Launcher] --> B[KartDrift.exe<br/>Wrapper/Launcher]
    B --> C{nexon_api_x64.dll<br/>Autenticación Nexon}
    C -->|Conecta a| D[Servidores Nexon<br/>❌ MUERTOS]
    
    B --> E{BlackCipher<br/>Anti-cheat}
    E -->|Verifica con| F[Servidores GameGuard<br/>❌ MUERTOS]
    
    C -->|Si pasa auth| G[KartDrift-Win64-Shipping.exe<br/>Juego Principal]
    
    G --> H[FMOD Studio<br/>Audio ✅]
    G --> I[PhysX3<br/>Físicas ✅]
    G --> J[CEF3<br/>UI Web ✅]
    G --> K[Content/Paks<br/>Assets ✅]
    G --> L[GameLift SDK<br/>Matchmaking 🔶]
    G --> M[Vivox<br/>Chat de Voz 🔶]
    G --> N[steam_api64.dll<br/>Steam API 🔶]
    
    style D fill:#ff4444,color:#fff
    style F fill:#ff4444,color:#fff
    style H fill:#44aa44,color:#fff
    style I fill:#44aa44,color:#fff
    style J fill:#44aa44,color:#fff
    style K fill:#44aa44,color:#fff
    style L fill:#ffaa00,color:#000
    style M fill:#ffaa00,color:#000
    style N fill:#ffaa00,color:#000
```

**Leyenda**: ✅ Funciona localmente | 🔶 Necesita trabajo en Fase 2 | ❌ Bloqueante

---

## 🎯 Puntos de Intervención para Fase 1

### Prioridad Alta (Bloqueantes)

| # | Acción | Archivos involucrados | Dificultad |
|---|---|---|---|
| 1 | **Bypass de autenticación Nexon** | `nexon_api_x64.dll`, `nps64.dll`, archivo `hosts` | ⭐⭐⭐⭐ |
| 2 | **Deshabilitar BlackCipher** | `BlackCipher/`, `NGClient64.aes`, `blackvari.dll` | ⭐⭐⭐⭐⭐ |
| 3 | **Servidor local falso** | Nuevo proyecto Node.js/Python | ⭐⭐⭐ |
| 4 | **Base de datos de perfil** | Nuevo: SQLite con inventario/progreso | ⭐⭐ |

### Prioridad Media (Funcionalidad)

| # | Acción | Detalle |
|---|---|---|
| 5 | Desbloquear todo el contenido | Inventariar PAK files, simular inventario completo |
| 6 | Carreras con bots | Verificar si la IA de bots funciona offline |
| 7 | Persistencia de progreso | SQLite guardando sesiones entre partidas |

### Prioridad Baja (Fase 2)

| # | Acción | Detalle |
|---|---|---|
| 8 | Reemplazar GameLift | Servidor propio de matchmaking |
| 9 | Funcionalidad de voz | Opcional: reemplazar Vivox |
| 10 | VPS público | Deploy para juego online con amigos |

---

## 🔍 Próximos Pasos Recomendados

1. **Capturar tráfico con Fiddler** — Ejecutar el juego y capturar qué endpoints exactos intenta contactar
2. **Extraer PAK files** con UnrealPak/FModel — Inventariar assets, buscar archivos de configuración, tablas de datos
3. **Analizar ejecutable** con x64dbg/Ghidra — Entender el flujo de autenticación dentro del binario
4. **Estudiar proyecto GoKart** (GitHub) — Referencia técnica de revival del KartRider clásico
5. **Identificar endpoints** — Documentar cada URL/dominio al que el cliente intenta conectarse
6. **Crear servidor mock** — Empezar con respuestas mínimas para pasar el login

---

> [!IMPORTANT]
> Este documento sirve como **mapa de referencia** para todas las futuras sesiones de trabajo. Debe actualizarse a medida que se descubran nuevos detalles sobre la estructura interna del juego (especialmente al extraer los PAK files y al analizar el tráfico de red).
