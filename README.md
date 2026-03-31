# Chat-System

Dieses Projekt ist ein einfaches Chat-System, das moderne Technologien wie MongoDB, Express, React und Socket.IO verwendet. Es bietet Funktionen wie Direktnachrichten, Gruppenchats, Echtzeit-Kommunikation, Benutzerverwaltung und mehr.
Ein Projekt von:
 - Philipp Rottenbiller
 - Quirin Bengel
 - Ida Tobuschat

## Schnellstart
Mit Docker und Docker Compose ist das Projekt am einfachsten zu starten, da alle Abhängigkeiten (Backend, Frontend, MongoDB) automatisch konfiguriert und gestartet werden. 

Alternativ kann das Backend und Frontend auch manuell gestartet werden, wobei in beiden Fällen eine MongoDB-Instanz erforderlich ist (weiteres hierzu im Kapitel _Projekt starten_ > _Manuell ausführen_).

Im Root-Verzeichnis einfach folgenden Befehl ausführen:
```bash
  docker compose up -d
```

### Voraussetzungen
- Node.js 18+
- npm 9+
- MongoDB 6/7 (lokal oder Docker)
- Optional: Docker + Docker Compose

### Installation
Das Repository klonen und in das Projektverzeichnis wechseln:
```bash
git clone <repo-url>
cd NeueDatenbankkonzepte
```
Installiere die Abhängigkeiten für Backend und Frontend:

```bash
cd backend
npm install

cd ../frontend
npm install
```

## Projekt starten
### Mit Docker starten (empfohlen)

Voraussetzung:
- Docker + Docker-Compose
- `.env` Datei vorhanden

Container bauen und starten:
```bash
docker-compose up -d
```

Logs anzeigen:
```bash
docker compose logs chat-mongodb
docker compose logs chat-backend
docker compose logs chat-frontend
```

Container stoppen:
```bash
docker compose down
```

## Zugriff


Das Backend läuft dann auf `http://localhost:3000` (Health-Check: `http://localhost:3000/health`). Eine Swagger-Dokumentation ist unter `http://localhost:3000/api-docs` verfügbar.
Das Frontend ist unter `http://localhost:5173` erreichbar.



### Manuell ausführen

#### Voraussetzungen für manuelle Ausführung
- Node.js 18+
- npm 9+
- MongoDB 6/7 (mit Docker)
- Optional: Docker + Docker Compose

Auch bei einer manuellen Ausführung des Front- und Backends ist eine Datenbank erforderlich. Hierfür bitte ebenfalls den Datenbank-Container mit Docker starten:
```bash
docker-compose up -d mongodb
```

Anschließend können Backend und Frontend in separaten Terminals gestartet werden:

Achtung: Die NPM-Packages müssen vor dem Starten installiert sein (siehe Installation oben).

```bash
# Terminal 1
cd backend
npm run build
npm run start

# Terminal 2
cd frontend
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend Health: `http://localhost:3000/health`
- Swagger: `http://localhost:3000/api/docs`

## Architekturüberblick

### Backend

```text
backend/src/
  models/        Mongoose-Modelle (User, Conversation, Message, RefreshToken)
  routes/        Express-Routen
  controllers/   HTTP-Controller
  services/      Business-Logik
  middlewares/   Auth, Validation, Error-Handling
  realtime/      Socket.IO-Server
  utils/         Config, Logger, DB-Verbindung
```

### Frontend

```text
frontend/src/
  pages/         Login/Register/Chat
  components/    UI-Komponenten
  api/           Axios-Client + API-Module
  socket/        Socket-Hook
  store/         Zustand-Stores
  hooks/         Custom Hooks
  utils/         Hilfsfunktionen
```

## REST API

Alle Endpunkte außer `/api/auth/*` sind geschützt (Bearer Token erforderlich).

### Auth
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/refresh`
- `POST /api/auth/logout`
- `GET /api/auth/me`

### Conversations
- `GET /api/conversations`
- `POST /api/conversations/direct`
- `POST /api/conversations/group`
- `PATCH /api/conversations/:id`
- `POST /api/conversations/:id/archive`
- `POST /api/conversations/:id/unarchive`
- `POST /api/conversations/:id/members`
- `DELETE /api/conversations/:id/members/:userId`
- `POST /api/conversations/:id/admins/:userId`
- `DELETE /api/conversations/:id/admins/:userId`

### Messages
- `GET /api/messages/byConversation/:id`
- `PATCH /api/messages/:id`

### Search
- `GET /api/search/users?q=...`
- `GET /api/search/messages?q=...`

### Upload
- `POST /api/upload/image` (Form-Field: `image`)

### User
- `GET /api/users/:id`
- `POST /api/users/batch`

## Socket.IO Events

### Client -> Server
- `conversation:join` (`conversationId`)
- `message:send` (`{ conversationId, kind, content, replyToMessageId? }`)
- `message:delivered` (`{ conversationId, messageIds }`)
- `message:read` (`{ conversationId, messageIds }`)
- `message:edit` (`{ messageId, content }`)
- `typing:start` / `typing:stop` (`conversationId`)

### Server -> Client
- `message:new` (neue Nachricht)
- `message:status` (Status-Update: sent/delivered/read)
- `message:edited`
- `conversation:updated`
- `conversation:unread-updated`
- `typing:start` / `typing:stop`


## Sicherheit

- Passwort-Hashing mit `bcrypt`
- JWT Auth (Access + Refresh)
- Zod-Validierung in den Routen
- `helmet` für HTTP-Security-Header
- Rate-Limit auf Auth-Endpunkten
- CORS-Whitelist mit dynamischer Origin-Prüfung

## Performance-Hinweise

- Socket-Rooms pro Conversation
- Textindex für Nachrichtensuche
- Status-Updates werden zusammengefasst
- Unread-Berechnung wird debounced
- Log-Drosselung über `LOG_LEVEL` und `SOCKET_VERBOSE_LOGS` (Optional)
```

