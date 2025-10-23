# RecyFi System - Current Design Architecture

## 🏗️ System Overview

RecyFi is a plastic recycling WiFi system that provides 5 minutes of free internet access in exchange for plastic deposits. The system integrates hardware sensors, web interfaces, and Mikrotik router management to create a seamless user experience.

## 🎯 Core Functionality

### User Flow
1. **Plastic Deposit**: User inserts plastic bottle into recycling bin
2. **Detection**: ESP32 sensors detect plastic and identify material type
3. **Registration**: System registers MAC address and creates hotspot user
4. **Access Grant**: Mikrotik router grants 5-minute WiFi access
5. **Session Management**: System tracks usage and monitors session timeout

### Business Logic
- **Exchange Rate**: 1 plastic bottle = 5 minutes WiFi access
- **Session Duration**: Fixed 5-minute timeout
- **Idle Timeout**: 2 minutes of inactivity ends session
- **Material Detection**: Spectroscopy sensor identifies plastic type
- **Bin Monitoring**: Ultrasonic sensors prevent overflow

## 🏛️ Architecture Components

### Hardware Layer
```
ESP32 Microcontroller
├── HC-SR04 Ultrasonic Sensors (x2)
│   ├── Top Sensor: Detects plastic insertion
│   └── Bottom Sensor: Monitors bin level
├── AS7265x Spectroscopy Sensor
│   └── Material identification (PET, HDPE, etc.)
├── MG996R Servo Motor
│   └── Sorting mechanism control
└── WiFi Module
    └── HTTP communication with server
```

### Server Layer (Current: Node.js + Hono)
```
Orange Pi Server (10.56.7.100)
├── HTTP API Server (Port 9999)
│   ├── Bottle deposit processing
│   ├── User session management
│   ├── Statistics dashboard
│   └── System health monitoring
├── Database Layer
│   ├── Users collection
│   ├── Bottle logs collection
│   └── System stats collection
└── Mikrotik Integration
    ├── SSH communication
    ├── Hotspot user creation
    └── Session management
```

### Network Layer
```
Mikrotik Router (10.56.13.214)
├── Hotspot Service
│   ├── User authentication
│   ├── Session timeout control
│   └── Bandwidth management
├── DHCP Server
│   └── IP address allocation
└── Firewall Rules
    └── Access control policies
```

## 📊 Data Model

### User Session Schema
```javascript
{
  id: number,                    // Unique session identifier
  mac_address: string,           // Device MAC address
  session_start: string,         // ISO timestamp
  session_end: string,           // ISO timestamp
  bottles_deposited: number,     // Number of bottles deposited
  status: string                 // active, expired, completed
}
```

### Bottle Log Schema
```javascript
{
  id: number,                    // Unique log identifier
  timestamp: string,             // ISO timestamp
  material_confirmed: boolean,   // Material verification status
  mac_address: string,           // Associated device MAC
  weight: number,                // Bottle weight in grams
  size: number,                  // Bottle size in cm
  material_type: string          // PET, HDPE, PP, etc.
}
```

### System Statistics Schema
```javascript
{
  id: number,                    // Unique stat identifier
  date: string,                  // Date in YYYY-MM-DD format
  total_bottles: number,         // Total bottles collected
  total_sessions: number,        // Total WiFi sessions granted
  unique_users: number,          // Unique MAC addresses
  uptime_percentage: number      // System availability
}
```

## 🌐 API Design

### Core Endpoints

#### Plastic Deposit Processing
```
POST /api/bottle/deposit
Purpose: Process plastic deposit and grant WiFi access
Input: MAC address, sensor data
Output: Session ID, access confirmation
```

#### System Status
```
GET /api/bottle/status
Purpose: Check hardware sensor status
Input: None
Output: Sensor availability, system health
```

#### User Session Management
```
GET /api/user/session/:macAddress
Purpose: Retrieve user session information
Input: MAC address
Output: Session details, remaining time
```

#### Statistics Dashboard
```
GET /api/stats/dashboard
Purpose: Retrieve system statistics
Input: None
Output: Usage metrics, collection data
```

### Response Format Standards
```javascript
// Success Response
{
  "success": true,
  "data": { ... },
  "message": "Operation completed successfully"
}

// Error Response
{
  "success": false,
  "error": "Error description",
  "code": "ERROR_CODE",
  "details": { ... }
}
```

## 🎨 User Interface Design

### Web Dashboard Components
```
Main Dashboard
├── Real-time Statistics
│   ├── Today's collections
│   ├── Active sessions
│   └── System uptime
├── Historical Data
│   ├── Daily/Weekly/Monthly trends
│   ├── Material type breakdown
│   └── User activity patterns
├── System Controls
│   ├── Manual user creation
│   ├── Session management
│   └── Configuration settings
└── Monitoring
    ├── Hardware status
    ├── Network connectivity
    └── Error logs
```

### Mobile Responsiveness
- **Primary Design**: Mobile-first approach
- **Breakpoints**: 320px (mobile), 768px (tablet), 1024px (desktop)
- **Touch Interface**: Large buttons, swipe gestures
- **Progressive Enhancement**: Core functionality on all devices

## 🔧 Integration Patterns

### Hardware-Server Communication
```javascript
// Sensor Data Flow
ESP32 → HTTP POST → Orange Pi Server
{
  "macAddress": "ESP32-DEVICE-ID",
  "sensors": {
    "topDistance": 8.5,      // cm
    "bottomDistance": 45.2,  // cm
    "spectralData": [ ... ]  // Material identification
  },
  "timestamp": "2024-01-01T12:00:00Z"
}
```

### Server-Router Communication
```bash
# SSH Command Pattern
ssh admin@10.56.13.214 "/ip hotspot user add name=<MAC> password=recyfi2024 profile=5min-access comment=RecyFi"

# Session Monitoring
ssh admin@10.56.13.214 "/ip hotspot active print where comment~\"RecyFi\""
```

### Database Operations
```javascript
// In-memory JSON storage with file persistence
const database = {
  users: [],           // Active sessions
  bottles: [],         // Deposit logs
  statistics: []       // System metrics
}

// Atomic operations with error handling
function createSession(macAddress) {
  const session = {
    id: generateId(),
    mac_address: macAddress,
    session_start: new Date().toISOString(),
    status: 'active'
  };
  
  database.users.push(session);
  saveToDisk();
  return session;
}
```

## 🛡️ Security Architecture

### Authentication & Authorization
- **Mikrotik**: SSH key-based authentication
- **API**: Input validation and sanitization
- **Sessions**: Automatic timeout after 5 minutes
- **Network**: Firewall rules and access controls

### Data Protection
- **Privacy**: No personal data collection
- **Logging**: Security events and system errors
- **Retention**: Session data cleanup after expiration
- **Backup**: Regular database backups

### Error Handling Strategy
```javascript
// Layered error handling
try {
  // Business logic
} catch (error) {
  // Log error
  console.error(`Operation failed: ${error.message}`);
  
  // Return user-friendly response
  return {
    success: false,
    error: "System temporarily unavailable",
    code: "INTERNAL_ERROR"
  };
}
```

## 📈 Performance Considerations

### Response Time Targets
- **API Endpoints**: < 100ms
- **Mikrotik SSH**: < 500ms
- **Database Operations**: < 50ms
- **Hardware Communication**: < 200ms

### Scalability Design
- **Concurrent Users**: Support 100+ simultaneous sessions
- **Database**: In-memory storage for speed
- **Connection Pooling**: Reuse SSH connections
- **Caching**: Frequently accessed data

### Monitoring Metrics
- **System Uptime**: Target 99.9%
- **Response Times**: Real-time monitoring
- **Error Rates**: < 1% failure rate
- **Resource Usage**: Memory and CPU utilization

## 🔄 State Management

### Session Lifecycle
```
1. Detection → 2. Registration → 3. Active → 4. Timeout → 5. Cleanup
     ↓              ↓              ↓           ↓           ↓
  Sensor API    Create User    WiFi Access   Expire     Remove User
```

### Data Flow Patterns
```
Hardware → Server → Database → Router → Client
    ↓         ↓         ↓        ↓        ↓
  Sensors   API      Storage   SSH     Browser
```

### Error Recovery
- **Hardware**: Sensor timeout and retry mechanisms
- **Network**: Connection pooling and fallback strategies
- **Database**: Transaction rollback and consistency checks
- **User**: Graceful degradation and clear error messages

## 🚀 Deployment Architecture

### Production Environment
```
Orange Pi One
├── Node.js Runtime
├── PM2 Process Manager
├── Systemd Service
└── Log Rotation
```

### Network Configuration
```
Local Network (10.56.x.x)
├── Orange Pi: 10.56.7.100
├── Mikrotik: 10.56.13.214
├── ESP32: DHCP assigned
└── Client Devices: DHCP assigned
```

### Service Dependencies
- **Database**: File-based JSON storage
- **External APIs**: None (offline-first design)
- **Third-party Services**: Mikrotik router integration
- **Monitoring**: Built-in health checks

## 🎯 Design Principles

### Core Values
- **Simplicity**: Minimal dependencies, easy maintenance
- **Reliability**: Robust error handling and recovery
- **Security**: Privacy-first, secure communications
- **Performance**: Fast response times, efficient resource usage

### Technical Decisions
- **Framework**: Hono for lightweight HTTP server
- **Database**: In-memory JSON for speed and simplicity
- **Communication**: SSH for router control, HTTP for APIs
- **Deployment**: Direct server deployment for full control

### Future Considerations
- **Scalability**: Cloud migration path
- **Features**: Mobile app integration
- **Analytics**: Advanced usage metrics
- **Hardware**: Additional sensor types