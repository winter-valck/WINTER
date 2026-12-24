# Distribución de Winter

## Página de descargas

La ruta es `/descargas`. Para ejecutarla localmente, inicia el proyecto con `npm run dev` o compila con `npm run build` y ejecuta `npm start`.

## Windows

El archivo `downloads/Winter-Windows-x64.zip` contiene el servidor web, el entorno de ejecución y el iniciador. Extrae el ZIP y abre `Iniciar Winter.cmd`. La ventana de consola mantiene el servidor local en ejecución.

Para regenerar el paquete en Windows x64, ejecuta `npm run package:windows`. El archivo de licencia incluido corresponde a Node.js v24.19.0.

El chat con IA requiere un servidor de modelo configurado. El paquete no incluye credenciales.

## Android

Winter se instala como aplicación web progresiva desde un navegador compatible. La página debe estar alojada en una dirección HTTPS accesible desde el teléfono. En Chrome, abre el menú y selecciona Instalar aplicación o Añadir a pantalla de inicio.

La aplicación web necesita acceso al servidor para las respuestas de IA. Sin conexión muestra una página informativa.

## Comprobación

Después de compilar y generar el ZIP, `node scripts/verify-downloads.mjs` comprueba la página y la descarga.
