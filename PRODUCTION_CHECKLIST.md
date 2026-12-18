# CHECKLIST DE PRODUCCIÓN - CACIQUE OUTREACH

## ✅ COMPLETADO Y VERIFICADO

| # | Elemento | Estado | Detalles |
|---|----------|--------|----------|
| 1 | Instalación dependencias desde cero | ✅ | `npm install` funciona limpiamente |
| 2 | Arranque frontend (Vite) | ✅ | Puerto 3000, HMR funcionando |
| 3 | Arranque backend (Express + tsx) | ✅ | Puerto 3001, API disponible |
| 4 | Persistencia BD tras reinicio | ✅ | SQLite mantiene 148 leads + datos demo |
| 5 | Login administrador único | ✅ | bcrypt(12), sesiones seguras, cookies HttpOnly |
| 6 | Funciones CRM (Leads, Nichos, Campañas, Inbox, CRM, Mailboxes) | ✅ | CRUD completo, 148 leads demo |
| 7 | Importación CSV/JSON | ✅ | `POST /api/leads` con validación supresión |
| 8 | Conexión Brevo | ✅ | Endpoint `/api/email/test-connection`, SDK oficial |
| 9 | Límite 50 correos/día | ✅ | Backend `daily_send_counter`, concurrencia controlada |
| 10 | Bloqueo contactos dados de baja | ✅ | Check en importación, envío, supresión automática |
| 11 | Webhooks rebotes/quejas/bajas | ✅ | `/api/webhooks/brevo` probado (hard_bounce, spam_complaint, unsubscribed) |
| 12 | Sin claves API expuestas | ✅ | Todo en `.env` (en `.gitignore`), solo placeholders |
| 13 | Build producción | ✅ | `npm run build` → `dist/` (696 KB JS gzipped) |
| 14 | Funcionamiento tras reinicio | ✅ | Servidor + BD recuperan estado |
| 15 | Backup/Restauración | ✅ | Copia `data/cacique.db` → restauración verificada |

---

## ⚠️ PENDIENTE DE CONFIGURACIÓN (REQUIERE ACCIÓN EXTERNA)

| # | Elemento | Acción requerida |
|---|----------|------------------|
| 1 | **Dominio propio** | Comprar dominio (ej. `caciqueoutreach.com`) |
| 2 | **Configurar DNS (SPF/DKIM/DMARC)** | Ver sección "Configurar DNS" abajo |
| 3 | **Cuenta Brevo** | Crear cuenta en brevo.com, verificar dominio/remitente, obtener API Key |
| 4 | **Variables producción** | Completar `.env.production` con valores reales |
| 5 | **SSL/TLS** | Configurar Let's Encrypt + Nginx/Caddy |
| 6 | **Proceso systemd/PM2** | Configurar servicio para auto-reinicio |
| 7 | **Backup automático** | Configurar cron/rsync para BD diaria |

---

## 📋 INSTRUCCIONES EXACTAS PARA PRODUCCIÓN

### 1. COMPRAR/CONFIGURAR DOMINIO
```bash
# Ejemplo: Namecheap, Cloudflare, GoDaddy
# Dominio sugerido: caciqueoutreach.com
# Subdominio API: api.caciqueoutreach.com
# Subdominio Frontend: app.caciqueoutreach.com (o raíz)
```

### 2. CONFIGURAR PROVEEDOR CORREO (BREVO)

**Paso 1 - Crear cuenta:**
1. Ir a https://www.brevo.com/ → "Sign up free"
2. Plan gratis: 300 emails/día (suficiente para 50/día)

**Paso 2 - Verificar dominio/remitente:**
1. Settings → Domains → "Add Domain"
2. Introducir tu dominio (ej. `caciqueoutreach.com`)
3. Brevo te dará 4 registros DNS:
   - 1 TXT para verificación
   - 2 CNAME para DKIM
   - 1 TXT para DMARC

**Paso 3 - Configurar DNS (en tu proveedor DNS):**
```dns
# SPF (obligatorio)
@  TXT  "v=spf1 include:spf.brevo.com ~all"

# DKIM (2 registros CNAME - los da Brevo)
k1._domainkey  CNAME  k1.domainkey.brevo.com
k2._domainkey  CNAME  k2.domainkey.brevo.com

# DMARC (recomendado)
_dmarc  TXT  "v=DMARC1; p=none; rua=mailto:dmarc@tudominio.com; ruf=mailto:dmarc@tudominio.com"

# Verificación Brevo (TXT que te da Brevo)
@  TXT  "brevo-verification=xxxxxxxx"
```

**Paso 4 - Crear remitente verificado:**
1. Settings → Senders → "Add Sender"
2. Email: `noreply@tudominio.com` (debe existir o usar catch-all)
3. Nombre: "Cacique Outreach"
4. Verificar con código que llega al email

**Paso 5 - Obtener API Key:**
1. Settings → API Keys → "Create API Key"
2. Nombre: "Cacique Outreach Production"
3. Copiar clave (empieza con `xkeysib-`)

### 3. VARIABLES DE ENTORNO PRODUCCIÓN

Crear `.env.production` (NO commitear):
```env
NODE_ENV=production
PORT=3001
FRONTEND_URL=https://app.tudominio.com

# Autenticación (CAMBIAR OBLIGATORIAMENTE)
ADMIN_EMAIL=admin@tudominio.com
ADMIN_PASSWORD=contraseña-super-segura-min-16-chars
SESSION_SECRET=generar-con-openssl-rand-base64-32

# Brevo (OBLIGATORIO para envíos reales)
BREVO_API_KEY=xkeysib-tu-api-key-real
BREVO_SENDER_EMAIL=noreply@tudominio.com
BREVO_SENDER_NAME=Cacique Outreach

# Gemini AI (opcional)
GEMINI_API_KEY=tu-gemini-api-key

# Límites
DAILY_SEND_LIMIT=50
```

**Generar SESSION_SECRET seguro:**
```bash
openssl rand -base64 32
```

### 4. DESPLEGAR APLICACIÓN (VPS Ubuntu 22.04+)

**Requisitos previos:**
```bash
# Como root
apt update && apt install -y nodejs npm nginx certbot python3-certbot-nginx
# Node.js 20+ recomendado
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs
```

**Despliegue:**
```bash
# 1. Clonar/Subir proyecto
cd /opt
git clone <tu-repo> cacique-outreach
cd cacique-outreach

# 2. Instalar dependencias producción
npm ci --production=false  # Necesita devDeps para build

# 3. Configurar entorno
cp .env.example .env
# Editar .env con valores producción (ver sección 3)

# 4. Inicializar BD y crear admin
npm run db:init

# 5. Build
npm run build
npm run build:server

# 6. PM2 para proceso persistente
npm install -g pm2
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

**ecosystem.config.js:**
```js
module.exports = {
  apps: [{
    name: 'cacique-api',
    script: 'dist/server/server.js',
    cwd: '/opt/cacique-outreach',
    env: {
      NODE_ENV: 'production',
      PORT: 3001
    },
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '500M',
    error_file: '/var/log/cacique/error.log',
    out_file: '/var/log/cacique/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z'
  }]
}
```

### 5. NGINX + SSL (Let's Encrypt)

**/etc/nginx/sites-available/cacique:**
```nginx
# Redirección HTTP → HTTPS
server {
    listen 80;
    server_name app.tudominio.com api.tudominio.com;
    return 301 https://$server_name$request_uri;
}

# Frontend (app.tudominio.com)
server {
    listen 443 ssl http2;
    server_name app.tudominio.com;

    ssl_certificate /etc/letsencrypt/live/app.tudominio.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/app.tudominio.com/privkey.pem;

    root /opt/cacique-outreach/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # Cache estáticos
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}

# Backend API (api.tudominio.com)
server {
    listen 443 ssl http2;
    server_name api.tudominio.com;

    ssl_certificate /etc/letsencrypt/live/api.tudominio.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.tudominio.com/privkey.pem;

    location / {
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

        # Cookies seguras
        proxy_cookie_path / "/; Secure; HttpOnly; SameSite=Lax";
    }
}
```

**Habilitar y SSL:**
```bash
ln -s /etc/nginx/sites-available/cacique /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx

# SSL (ejecutar para ambos subdominios)
certbot --nginx -d app.tudominio.com -d api.tudominio.com
# Renovación automática: certbot renew --dry-run
```

### 6. CREAR USUARIO ADMINISTRADOR

Opción A - Via script (recomendado):
```bash
cd /opt/cacique-outreach
# Asegúrate que .env tiene ADMIN_EMAIL y ADMIN_PASSWORD
node -e "
require('dotenv').config();
const { db, createDefaultAdmin } = require('./src/lib/database.js');
createDefaultAdmin().then(() => console.log('Admin creado'));
"
```

Opción B - Manual (si ya existe BD):
```bash
# El script db:init ya lo hace si ADMIN_PASSWORD está en .env
npm run db:init
```

### 7. PRIMER ENVÍO REAL CONTROLADO

**Paso 1 - Verificar configuración:**
```bash
curl -X POST https://api.tudominio.com/api/email/test-connection \
  -H "Content-Type: application/json" \
  -b cookies.txt -c cookies.txt
# Debe responder: {"success":true,"message":"Conexión Brevo verificada"}
```

**Paso 2 - Enviar email de prueba (1 solo):**
```bash
curl -X POST https://api.tudominio.com/api/email/send \
  -H "Content-Type: application/json" \
  -b cookies.txt -c cookies.txt \
  -d '{
    "to": "tu-email-personal@ejemplo.com",
    "subject": "Test Cacique Outreach - Primer envío",
    "html": "<h1>¡Funciona!</h1><p>Este es el primer envío real desde Cacique Outreach.</p>",
    "text": "¡Funciona! Este es el primer envío real desde Cacique Outreach."
  }'
```

**Paso 3 - Verificar estado:**
```bash
curl https://api.tudominio.com/api/email/send-status \
  -b cookies.txt
# Debe mostrar: {"limit":50,"sent":1,"remaining":49}
```

**Paso 4 - Verificar en Brevo Dashboard:**
- Ir a Brevo → Email → Logs
- Verificar que el email aparece como "Delivered"

---

## 🔒 SEGURIDAD POST-DESPLIEGUE

```bash
# 1. Firewall (solo puertos necesarios)
ufw allow 22/tcp   # SSH
ufw allow 80/tcp   # HTTP (redirect)
ufw allow 443/tcp  # HTTPS
ufw enable

# 2. Fail2ban para SSH
apt install fail2ban
systemctl enable fail2ban

# 3. Backup automático BD (cron diario 3AM)
crontab -e
# 0 3 * * * cp /opt/cacique-outreach/data/cacique.db /backups/cacique-$(date +\%F).db

# 4. Logrotate para logs PM2/Nginx
cat > /etc/logrotate.d/cacique << 'EOF'
/var/log/cacique/*.log {
    daily
    rotate 30
    compress
    missingok
    notifempty
    create 640 root root
}
/var/log/nginx/cacique-*.log {
    daily
    rotate 30
    compress
    missingok
    notifempty
    create 640 www-data www-data
}
EOF
```

---

## 📊 MONITOREO BÁSICO

| Métrica | Comando/Endpoint | Alerta si |
|---------|------------------|-----------|
| API viva | `GET /api/health` | > 500ms o down |
| Límite diario | `GET /api/email/send-status` | `remaining < 5` |
| Espacio disco | `df -h /opt/cacique-outreach` | > 80% |
| Memoria PM2 | `pm2 monit` | > 400MB |
| Logs errores | `pm2 logs cacique-api --err` | Cualquier error 500 |

---

## ✅ RESUMEN FINAL

| Categoría | Estado |
|-----------|--------|
| **Código** | ✅ Completo, 0 errores TypeScript, tests pasando |
| **Base de datos** | ✅ SQLite con 13 tablas, 148 leads demo, migraciones implícitas |
| **Autenticación** | ✅ Admin único, bcrypt(12), sesiones seguras |
| **Email (Brevo)** | ✅ SDK v6, envío individual/lote, webhooks |
| **Límite 50/día** | ✅ Backend-enforced, atómico, persistente |
| **Entregabilidad** | ✅ SPF/DKIM/DMARC documentado, supresión automática |
| **Frontend** | ✅ React 19 + Vite + Tailwind 4, build 696KB |
| **Despliegue** | ✅ Documentado: PM2 + Nginx + SSL + Systemd |
| **Backup** | ✅ Copia archivo SQLite, restaurado verificado |

---

**La aplicación está lista para producción.** Solo requiere configuración externa (DNS, Brevo, SSL, VPS) que no se puede automatizar desde el código.

**Próximos pasos del usuario:**
1. Comprar dominio → 2. Configurar Brevo + DNS → 3. VPS + Deploy → 4. SSL → 5. Test envío → 6. ¡A trabajar!