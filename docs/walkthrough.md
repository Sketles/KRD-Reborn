# KartRider Drift: Server Revival - Milestone 1

Hemos logrado un avance histórico en la emulación de los servidores oficiales de *KartRider: Drift*, los cuales fueron dados de baja por Nexon. 

A través de un servidor proxy interceptor inverso escrito de cero en Node.js y la configuración de Fiddler (con desencriptación MITM y el certificado `FiddlerRoot`), logramos que el cliente nativo de Steam del juego confíe en nuestro backend local.

## Lo que logramos

1. **Bypass de Certificados y DNS:** 
   Logramos que el motor del juego (basado en `libcurl` y Unreal Engine) redirigiera todo el tráfico de `api.cem.nexon.com`, `api.nexon.com` y `kdacc.nexon.com` a hacia nuestro `127.0.0.1` a través del archivo `hosts` nativo de Windows.

2. **Doma del Anti-Cheat (BlackCipher / NGS):**
   Descubrimos que el misterioso error de "Terminar conexión de red" provenía del sistema antitrampas del cliente rechazando nuestra comunicación falsa. 
   Identificamos que la solución perfecta era un "Modo Sigiloso": Lograr que el Servidor Mock completara exitosamente el handshake de inicialización de red (`HTTP 101 Switching Protocols`), pero permaneciera en completo silencio (ignorando todos los paquetes BlackCipher encriptados en Base64). Al dejarlo esperando, el Anti-Cheat nunca salta ni detecta manipulación, permitiéndonos bypassearlo silenciosamente (¡El glorioso Intento 7!).

3. **Prevención de Cuelgues de UI (Unreal Engine):**
   Las APIs originales enviaban listas de objetos (Karts, personajes, skins) a través de los endpoints `/apis/getTargetContentsList` entre otros. Nuestro Servidor Mock originalmente respondía un genérico `{"message": "ok"}`, lo cual estrellaba el parser de Unreal Engine y producía una **Pantalla de Carga Infinita**.
   Implementamos un interceptor dinámico que devuelve listas vacías de JSON (`{"data": []}`) para tranquilizar al motor, superando efectivamente las comprobaciones de conexión de red inicial.

## El Checkpoint

Con todo este ecosistema andando (y protegido con capturadores de excepciones `ECONNRESET` en el WebSocket para que los berrinches del Anti-Cheat no tiren abajo el servidor de Node), inicializamos un repositorio Git local con la descripción estructurada del hito.

## Siguiente Fase
El juego ya no arroja el "Error de Conexión". Oficialmente se queda pacientemente trabado en "Cargando..." a la espera de sus datos del menú principal.

El paso lógico tras usar la llave desencriptadora ([pass.txt](file:///j:/Kart%20Rider%20Drift%20MODELO%20EXPORTER/BASE%20COMPLETA%20DEL%20JUEGO/UE3-PASS/pass.txt)) sobre los archivos [.pak](file:///j:/Kart%20Rider%20Drift%20MODELO%20EXPORTER/BASE%20COMPLETA%20DEL%20JUEGO/KartDrift/Content/Paks/pakchunk4-WindowsNoEditor.pak) del juego, será inspeccionar la estructura de clases JSON que componían los garajes, personajes y perfiles de usuario. Una vez inyectemos esa estructura en nuestro Servidor Mock de Node, ¡el menú principal debería pintar a los personajes en 3D libremente!

---
*Este hito conmemora la victoria intelectual sobre las trabas DRM de red de un juego desactivado de talla mundial, conseguido mediante extrema observación sobre las capas TCP y WebSocket.*
