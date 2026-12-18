# Cacique Outreach — CRM Privado de Email Marketing

Sistema completo de prospección B2B para un único administrador con límite de 50 correos diarios.

## 🚀 Inicio Rápido

### Prerrequisitos
- **Node.js** 18+ y **pnpm** 9+
- Cuenta en **Brevo** (gratuita, 300 emails/día) para envíos reales

### Instalación

```bash
# 1. Clonar / entrar al directorio
cd CRM-EMAIL-main

# 2. Instalar dependencias
pnpm install

# 3. Configurar variables de entorno
cp .env.example .env
# Edita .env con tus credenciales (ver sección Configuración)

# 4. Inicializar base de datos
pnpm db:init

# 5. Desarrollo (frontend + backend concurrentes)
pnpm run dev:full
```

### URLs de Desarrollo
- **Frontend (Vite):** http://localhost:3000
- **Backend API:** http://localhost:3001
- **Health Check:** http://localhost:3001/api/health

---

## ⚙️ Configuración

### Variables de Entorno (.env)

| Variable | Requerida | Descripción |
|----------|-----------|-------------|
| `ADMIN_EMAIL` | **Sí** | Email del administrador único |
| `ADMIN_PASSWORD` | **Sí** | Contraseña (mínimo 8 caracteres) |
| `SESSION_SECRET` | **Sí** | Genera con: `openssl rand -base64 32` |
| `BREVO_API_KEY` | Para envíos reales | API Key de Brevo (https://app.brevo.com/settings/keys) |
| `BREVO_SENDER_EMAIL` | Para envíos reales | Email verificado en Brevo como remitente |
| `BREVO_SENDER_NAME` | No | Nombre del remitente |
| `GEMINI_API_KEY` | No | Para IA (https://makersuite.google.com/app/apikey) |
| `DAILY_SEND_LIMIT` | No | Límite diario (default: 50) |
| `NODE_ENV` | No | `development` o `production` |
| `PORT` | No | Puerto del backend (default: 3001) |
| `FRONTEND_URL` | No | URL del frontend para CORS |

### Configurar Brevo (Requerido para envíos reales)

1. Crea cuenta en [Brevo](https://www.brevo.com/) (plan gratis: 300 emails/día)
2. Verifica tu dominio o email remitente en Brevo
3. Obtén API Key en: Settings → API Keys
4. Configura en `.env`:
   ```env
   BREVO_API_KEY=xkeysib-tu-api-key
   BREVO_SENDER_EMAIL=noreply@tudominio.com
   BREVO_SENDER_NAME=Tu Nombre
   ```

---

## 📦 Scripts Disponibles

| Comando | Descripción |
|---------|-------------|
| `pnpm run dev` | Solo frontend (Vite puerto 3000) |
| `pnpm run dev:server` | Solo backend (tsx watch puerto 3001) |
| `pnpm run dev:full` | **Frontend + Backend** concurrentes |
| `pnpm run build` | Build de producción del frontend |
| `pnpm run build:server` | Build del backend (ESBuild) |
| `pnpm run start` | Iniciar versión de producción |
| `pnpm run lint` | TypeScript type-check (`tsc --noEmit`) |
| `pnpm run typecheck` | Alias de lint |
| `pnpm run test` | Ejecutar tests (Vitest) |
| `pnpm run test:watch` | Tests en modo watch |
| `pnpm run clean` | Limpiar `dist/` y `data/` |
| `pnpm db:init` | Poblar BD con datos demo |
| `pnpm db:reset` | Resetear BD y repoblar |

---

## 🗄️ Base de Datos

- **Motor:** SQLite (better-sqlite3)
- **Archivo:** `./data/cacique.db`
- **Tablas principales:**
  - `users` — Administrador único
  - `leads` — Contactos con verificación, nicho, consentimiento
  - `lead_lists` — Listas de segmentación
  - `niches` / `avatars` — Sectores e ICPs dinámicos
  - `services` — Catálogo de ofertas
  - `campaigns` / `sequences` — Campañas y secuencias
  - `email_templates` — Plantillas HTML
  - `inbox_threads` — Conversaciones unificadas
  - `crm_deals` — Pipeline Kanban (5 etapas)
  - `mailboxes` — Configuración de remitentes
  - `suppression_list` — Lista global de exclusión (bajas, rebotes, spam)
  - `integrations` — Configuración Brevo, límites, etc.
  - `email_log` — Auditoría de envíos
  - `daily_send_counter` — Control de límite diario

---

## 🔐 Autenticación

- **Único administrador** — No hay registro público
- **Login seguro** — Contraseña hasheada con bcrypt (12 rounds)
- **Sesiones** — express-session con cookies HttpOnly, Secure (en producción)
- **Protección de endpoints** — Middleware `requireAuth` en todas las rutas `/api/*` excepto `/api/health` y `/api/auth/*`
- **Logout** — Destruye sesión y limpia cookie

### Login
```bash
POST /api/auth/login
Content-Type: application/json

{
  "email": "admin@cacique.local",
  "password": "tu-contraseña"
}
```

### Cambiar contraseña
```bash
POST /api/auth/change-password
Cookie: connect.sid=...
Content-Type: application/json

{
  "currentPassword": "actual",
  "newPassword": "nueva-segura-123"
}
```

---

## 📧 Sistema de Email (Brevo)

### Envío individual
```bash
POST /api/email/send
Cookie: connect.sid=...
Content-Type: application/json

{
  "to": "contacto@empresa.com",
  "subject": "Asunto personalizado",
  "html": "<p>Hola {{firstName}},</p><p>Contenido HTML...</p>",
  "text": "Versión texto plano",
  "campaignId": "camp-123",  // opcional
  "mailboxId": "mb-1"        // opcional
}
```

### Envío por campaña (lote)
```bash
POST /api/campaigns/:id/send-batch
Cookie: connect.sid=...
Content-Type: application/json

{
  "leads": [...],           // array de leads con email, firstName, company, etc.
  "steps": [...],           // pasos de la secuencia (subject, body con variables)
  "mailboxes": [...]        // buzones configurados
}
```

### Variables de personalización
- `{{firstName}}` — Nombre del contacto
- `{{companyName}}` — Nombre de la empresa
- `{{city}}` — Ciudad
- `{{niche}}` — Nicho/sector

### Control de límites (Backend)
- **Límite duro:** 50 correos/día (configurable en `DAILY_SEND_LIMIT`)
- **No saltable desde frontend** — Controlado 100% en backend
- **Prevención de duplicados** — Mismo email no se envía dos veces en una campaña
- **Lista de supresión** — No envía a emails dados de baja, rebotes duros, spam
- **Consentimiento** — Campo `consentGiven` en leads (opcional pero recomendado)

### Endpoints de control
```bash
GET  /api/email/send-status      # { limit: 50, sent: 12, remaining: 38 }
POST /api/email/test-connection  # Verifica API Key Brevo
```

---

## 🛡️ Entregabilidad

### Configuración DNS (En tu proveedor de dominio)

| Registro | Valor | Descripción |
|----------|-------|-------------|
| **SPF** | `v=spf1 include:spf.brevo.com ~all` | Autoriza a Brevo |
| **DKIM** | Ver en Brevo → Settings → Domains | Firma criptográfica |
| **DMARC** | `v=DMARC1; p=none; rua=mailto:dmarc@tudominio.com` | Política de rechazo |

> En Brevo: Settings → Domains → Add Domain → Sigue el asistente para obtener los valores exactos.

### Gestión automática
- **Bajas (unsubscribe):** Webhook Brevo → Agrega a `suppression_list` + marca lead como `suppressed`
- **Rebotes duros (hard bounce):** Webhook Brevo → Agrega a `suppression_list`
- **Quejas spam:** Webhook Brevo → Agrega a `suppression_list`
- **No envía a:** Emails en `suppression_list`, leads con `verificationStatus = 'suppressed'`

### Webhook Brevo
Configura en Brevo: Settings → Webhooks → Add Webhook
- URL: `https://tudominio.com/api/webhooks/brevo`
- Eventos: `hard_bounce`, `soft_bounce`, `spam_complaint`, `unsubscribed`

---

## 🤖 Inteligencia Artificial (Gemini)

### Funciones disponibles
- Generar asuntos y cuerpos de email
- Mejorar textos existentes
- Crear plantillas

### Uso
```bash
POST /api/ai/generate-email
Cookie: connect.sid=...
Content-Type: application/json

{
  "prompt": "Email para ofrecer página web a inmobiliarias",
  "context": { "niche": "Inmobiliarias", "service": "Página web 180 USD" }
}
```

```bash
POST /api/ai/improve-text
Cookie: connect.sid=...
Content-Type: application/json

{
  "text": "Hola, vendo páginas web baratas",
  "instruction": "Hazlo más profesional y persuasivo"
}
```

> Funciona en modo **mock** si no hay `GEMINI_API_KEY` configurado.

---

## 🏭 Producción

### Build
```bash
pnpm run build          # Frontend → dist/
pnpm run build:server   # Backend → dist/server/
```

### Variables de Producción
```env
NODE_ENV=production
PORT=3001
FRONTEND_URL=https://tudominio.com
SESSION_SECRET=clave-muy-segura-generada-con-openssl
BREVO_API_KEY=xkeysib-tu-key-real
BREVO_SENDER_EMAIL=noreply@tudominio.com
ADMIN_EMAIL=admin@tudominio.com
ADMIN_PASSWORD=contraseña-muy-segura
DAILY_SEND_LIMIT=50
```

### Despliegue con PM2 + Nginx (Recomendado)

**ecosystem.config.js:**
```js
module.exports = {
  apps: [{
    name: 'cacique-api',
    script: 'dist/server/server.js',
    env: { NODE_ENV: 'production', PORT: 3001 },
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '500M'
  }]
}
```

**nginx.conf:**
```nginx
server {
    listen 80;
    server_name tudominio.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name tudominio.com;

    ssl_certificate /etc/letsencrypt/live/tudominio.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/tudominio.com/privkey.pem;

    # Frontend estático
    location / {
        root /ruta/a/CRM-EMAIL-main/dist;
        try_files $uri $uri/ /index.html;
    }

    # API Backend
    location /api/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 300s;
        proxy_send_timeout 300s;
    }
}
```

### SSL con Let's Encrypt
```bash
sudo certbot --nginx -d tudominio.com
```

### Backups automáticos
```bash
# Crontab diario a las 3 AM
0 3 * * * cp /ruta/a/CRM-EMAIL-main/data/cacique.db /backups/cacique-$(date +\%F).db
```

---

## 🧪 Pruebas

```bash
# Instalar dependencias
pnpm install

# TypeScript check
pnpm run lint

# Build
pnpm run build

# Tests
pnpm run test
```

### Pruebas manuales de API
```bash
# 1. Health
curl http://localhost:3001/api/health

# 2. Login
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@cacique.local","password":"admin123456"}' \
  -c cookies.txt

# 3. Verificar sesión
curl -b cookies.txt http://localhost:3001/api/auth/me

# 4. Listar leads
curl -b cookies.txt http://localhost:3001/api/leads

# 5. Estado de envíos
curl -b cookies.txt http://localhost:3001/api/email/send-status

# 6. Test Brevo (requiere API key)
curl -b cookies.txt -X POST http://localhost:3001/api/email/test-connection
```

### Pruebas de límite diario
```bash
# Enviar 50 emails de prueba (modo mock si no hay Brevo)
for i in {1..50}; do
  curl -b cookies.txt -X POST http://localhost:3001/api/email/send \
    -H "Content-Type: application/json" \
    -d "{\"to\":\"test$i@example.com\",\"subject\":\"Test $i\",\"html\":\"<p>Test</p>\"}"
done

# El 51 debe fallar con 429
curl -b cookies.txt -X POST http://localhost:3001/api/email/send \
  -H "Content-Type: application/json" \
  -d '{"to":"test51@example.com","subject":"Test 51","html":"<p>Test</p>"}'
```

### Pruebas de duplicados y supresión
```bash
# Agregar a supresión
curl -b cookies.txt -X POST http://localhost:3001/api/suppression \
  -H "Content-Type: application/json" \
  -d '{"email":"duplicate@test.com","reason":"Manual","origin":"Test"}'

# Intentar enviar (debe fallar)
curl -b cookies.txt -X POST http://localhost:3001/api/email/send \
  -H "Content-Type: application/json" \
  -d '{"to":"duplicate@test.com","subject":"Test","html":"<p>Test</p>"}'
```

---

## 📁 Estructura del Proyecto

```
CRM-EMAIL-main/
├── src/
│   ├── components/          # Sidebar, PageHeader, CsvImportModal, ToastContainer, LoginView
│   ├── data/seedData.ts     # Datos demo (148 leads, 4 nichos, 6 avatares...)
│   ├── lib/
│   │   ├── database.ts      # SQLite + helpers (createDefaultAdmin)
│   │   └── database.test.ts # Tests Vitest
│   ├── store/OutreachContext.tsx # Estado global React
│   ├── types/outreach.ts    # Tipos TypeScript
│   ├── views/               # 11 vistas (Dashboard, Leads, Campaigns, CRM, Inbox...)
│   ├── App.tsx              # Wrapper con autenticación
│   ├── main.tsx
│   └── index.css            # Tailwind CSS 4 + tema
├── server.ts                # Backend Express + Auth + Brevo + Límite diario
├── seed-database.ts         # Script siembra datos
├── create-admin.mjs         # Crear admin manual
├── vite.config.ts           # Vite + Tailwind
├── tsconfig.json + tsconfig.node.json
├── package.json
├── .env.example
├── .env                     # (no en git)
├── .gitignore
└── README.md
```

---

## 🔒 Seguridad

- ✅ Credenciales solo en backend (`.env` en `.gitignore`)
- ✅ Contraseña hasheada con bcrypt (12 rounds)
- ✅ Sesiones seguras: HttpOnly, Secure, SameSite=Lax
- ✅ Validación de entrada en todos los endpoints
- ✅ Rate limiting implícito (límite diario 50)
- ✅ HTTPS obligatorio en producción
- ✅ CORS configurado solo para `FRONTEND_URL`
- ✅ Supresión automática ante bajas/rebotes/spam
- ✅ No envía a contactos sin consentimiento (campo `consentGiven`)

---

## 🆘 Solución de Problemas

### Puerto en uso (EADDRINUSE)
```bash
# Windows
netstat -ano | findstr :3001
taskkill /PID <PID> /F

# Linux/Mac
lsof -i :3001
kill -9 <PID>
```

### Error de TypeScript
```bash
pnpm run lint  # Ver errores exactos
```

### Base de datos corrupta
```bash
rm -rf data/
pnpm db:init
```

### Brevo no conecta
1. Verifica `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`
2. Email verificado en Brevo
3. Prueba: `POST /api/email/test-connection`

### SMTP no conecta (alternativa a Brevo)
```env
SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_USER=tu_usuario
SMTP_PASS=tu_password
```

---

## 📄 Licencia

MIT — Uso libre, comercial y modificación permitida.

---

## 📞 Soporte

- **Issues:** GitHub Issues
- **Documentación Brevo:** https://developers.brevo.com/
- **Documentación Gemini:** https://ai.google.dev/

---

**Desarrollado con:** React 19, TypeScript, Vite, Tailwind CSS 4, Express, SQLite, Brevo API, Gemini AI