# StyleUp

## Desarrollo local

Instala las dependencias de la interfaz y del servidor:

```sh
npm install
npm --prefix server install
```

Configura `server/.env` con `DATABASE_URL`, `DIRECT_URL` y `JWT_SECRET`. Después ejecuta desde la raíz:

```sh
npm run dev
```

Este comando inicia la interfaz de Vite y la API en el puerto 3000. Ambos deben estar activos para registrar usuarios e iniciar sesión. Al detener el comando, se cierran ambos procesos.

Para iniciarlos en terminales separadas, usa `npm run dev:client` y `npm run dev:server`.

Si una base existente falla al registrar barberías por un ID duplicado, ejecuta `npm --prefix server run db:sync-barberias-sequence`. Este comando ajusta el contador sin modificar las cuentas. El seed también sincroniza ese contador después de insertar IDs explícitos.

## Producción y Render

Usa Node.js 24. Instala ambas aplicaciones, compila y arranca el servidor:

```sh
npm ci --include=dev
npm --prefix server ci --include=dev
npm run build
npm start
```

Express sirve la interfaz compilada y la API desde el mismo dominio. No hace falta configurar `VITE_API_URL` para este despliegue. Las rutas del navegador, como `/login` o `/barbero/reportes`, sirven la aplicación React. `/api/health` comprueba que el servidor responde.

`render.yaml` define un servicio Node.js en Oregon, próximo a la base Supabase existente en us-west-2. Configura `DATABASE_URL`, `DIRECT_URL` y `JWT_SECRET` como variables privadas del servicio. Usa `server/.env.example` como referencia; nunca subas las credenciales al repositorio. El despliegue no ejecuta el seed ni modifica los datos de prueba.

El plan gratuito de Render se suspende después de 15 minutos sin tráfico y puede tardar aproximadamente un minuto en volver a arrancar. Antes de una demostración, abre la página con antelación. Un plan de pago evita esa suspensión; el proyecto no contrata uno automáticamente.

## Rendimiento y verificación

```sh
npm test
npm run build
```

La conexión de Prisma distingue el pooler de sesión de Supabase (puerto 5432) del modo transacción (6543). Solo el segundo conserva la opción `pgbouncer=true`, evitando operaciones de compatibilidad innecesarias en el modo sesión.

La interfaz carga cada pantalla cuando se necesita, comparte lecturas simultáneas y conserva brevemente los catálogos. Las citas y los horarios siempre se vuelven a consultar. Las escrituras invalidan la caché y los cambios de sesión aíslan los datos entre cuentas. Las confirmaciones esperan la respuesta real del servidor y redirigen sin pausas artificiales.
