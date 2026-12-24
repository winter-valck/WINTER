# Winter Voice of Reason

Aplicación web de conversación por texto y voz, con esfera 3D, cámara, pantalla y archivos.

## Requisitos

Node.js 22.12 o posterior y npm.

## Desarrollo

1. Instala las dependencias con `npm install`.
2. Copia `.env.example` a `.env` y configura `OPENAI_API_KEY` para el chat.
3. Ejecuta `npm run dev` y deja esa terminal abierta mientras usas Winter.
4. Abre <http://localhost:5173/>. El servidor escucha en el puerto 5173 para que el navegador local pueda conectarse; si ese puerto ya está ocupado, Vite mostrará un error en lugar de iniciar en otra dirección.

La voz del navegador funciona como alternativa cuando el servicio de voz no está configurado. Para usar Gemini TTS, configura `GEMINI_API_KEY`. El modelo se puede cambiar mediante `GEMINI_TTS_MODEL`. La voz y el acceso dependen del proveedor.

## Producción

Ejecuta `npm run build` y después `npm start`. En producción configura las variables de entorno en el proceso del servidor.

## Comprobaciones

- `npm test` ejecuta las pruebas.
- `npm run typecheck` comprueba los tipos.
- `npm run lint` analiza el estilo y las reglas de código.

La presentación inicial usa la síntesis del navegador. El audio preparado de la versión anterior estaba referenciado externamente y no venía incluido en el proyecto recibido.

El reconocimiento de voz y la captura de cámara o pantalla dependen del navegador y de sus permisos.
