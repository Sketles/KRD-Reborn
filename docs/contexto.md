# Contexto del Proyecto: KartRider Drift Revival

## ¿Qué es KartRider: Drift?

KartRider: Drift es un juego de carreras de karts online desarrollado por Nexon (compañía coreana). Fue un juego multijugador online que cerró sus servidores oficiales globales el **27 de febrero de 2025**, y los servidores coreanos/taiwaneses cerraron definitivamente en **octubre de 2025**. La empresa desarrolladora interna (Nitro Studio) declaró quiebra. El juego estaba disponible en Steam.

---

## ¿Qué quiere lograr el usuario?

El usuario tiene el juego instalado en Steam y quiere **revivirlo de forma no oficial** para poder jugarlo offline/local y eventualmente con amigos online. El juego actualmente no puede iniciarse porque intenta conectarse a los servidores de Nexon, que ya no existen, y falla con un error de conexión.

El objetivo tiene dos fases:

### Fase 1 — Local (prioridad actual)
- Hacer un **bypass de la autenticación de Nexon** para que el cliente del juego pueda iniciar sin conectarse al servidor oficial
- Montar un **servidor local falso** que responda a las peticiones del cliente simulando ser Nexon
- Crear una **base de datos local** (SQLite) que guarde el perfil del jugador, nombre, inventario de autos, personalizaciones (stickers, skins, etc.)
- Poder jugar **carreras con bots (IA)** de forma offline
- Desbloquear todos los autos y pistas disponibles en los archivos del juego (el contenido está en los archivos locales; solo el inventario del jugador venía de la nube de Nexon)

### Fase 2 — Online (posterior)
- Subir el servidor a un **VPS** para que amigos en otras partes del mundo puedan conectarse
- Crear un **repositorio en GitHub** con solo los archivos de parche/modificación (no los archivos del juego, para no violar copyright) para que otros usuarios con el juego instalado puedan conectarse al servidor

---

## Contexto técnico relevante

- El juego está en Steam pero la autenticación real es de **Nexon**, no de Steam — Steam solo actúa como lanzador
- El flujo de autenticación es: Steam → Launcher Nexon → Auth Nexon → Cliente del juego
- El progreso, nombre, ID, inventario y skins del jugador **se guardaban en la nube de Nexon** — esos datos ya no existen
- El contenido del juego (autos, pistas, assets) **sí está en los archivos locales** del juego
- No existe ningún proyecto público de revival de KartRider: Drift hasta la fecha — sería pionero
- Existe un proyecto similar para el KartRider clásico llamado **GoKart** en GitHub que puede servir como referencia técnica

---

## Herramientas y stack contemplado

- **Fiddler Classic** — para capturar y analizar el tráfico HTTP/HTTPS del cliente del juego e identificar los endpoints de Nexon
- **Archivo hosts de Windows** — para redirigir los dominios de Nexon a localhost
- **Node.js o Python** — para montar el servidor local falso
- **SQLite** — base de datos local para perfiles y progreso
- **Claude Code** — para análisis de archivos del juego y desarrollo del servidor
- **x64dbg / Ghidra** — opcionales, para análisis del ejecutable si el bypass de servidor no es suficiente

---

## Metodología de trabajo

1. Capturar tráfico con Fiddler mientras el cliente intenta conectarse y falla
2. Identificar exactamente qué endpoints llama el cliente (auth, perfil, inventario, etc.)
3. Redirigir esos dominios a localhost vía archivo hosts
4. Montar servidor local que responda con datos válidos mínimos para que el cliente pase el login
5. Crear base de datos SQLite que simule el almacenamiento de Nexon
6. Verificar que el juego inicia, permite crear perfil y jugar con bots
7. Verificar que el progreso persiste entre sesiones
8. Recién después escalar a servidor online en VPS

---

## Aclaraciones importantes

- El objetivo es **preservación y uso personal** de un juego abandonado cuyos servidores oficiales ya no existen
- No se van a distribuir archivos del juego, solo parches y configuraciones
- El usuario tiene el juego legalmente instalado via Steam
- La comunidad de juegos muertos hace esto regularmente como preservación de videojuegos