# RecyFi API Endpoints Documentation

## 📡 Overview

The RecyFi system exposes RESTful API endpoints for plastic deposit processing, user session management, system monitoring, and statistics. All endpoints return JSON responses with consistent success/error formatting.

## 🏗️ Base Configuration

- **Base URL**: `http://10.56.7.100:9999`
- **Content-Type**: `application/json`
- **Authentication**: None required (MAC-based identification)
- **Rate Limiting**: Basic protection against abuse

## 🔄 Response Format Standards

### Success Response
```json
{
  "success": true,
  "data": {
    // Response-specific data
  },
  "message": "Operation completed successfully",
  "timestamp": "2024-01-01T12:00:00Z"
}
```

### Error Response
```json
{
  "success": false,
  "error": "Human-readable error description",
  "code": "ERROR_CODE",
  "details": {
    // Additional error context
  },
  "timestamp": "2024-01-01T12:00:00Z"
}
```

## 🍾 Bottle Management Endpoints

### POST /api/bottle/deposit
**Purpose**: Process plastic bottle deposit and grant WiFi access

**Request Body**:
```json
{
  "macAddress": "00:11:22:33:44:55",
  "weight": 25.5,
  "size": 20.0,
  "material": "PET"
}
```

**Success Response**:
```json
{
  "success": true,
  "data": {
    "sessionId": 12345,
    "macAddress": "00:11:22:33:44:55",
    "sessionDuration": 300,
    "grantedAt": "2024-01-01T12:00:00Z"
  },
  "message": "WiFi access granted for 5 minutes"
}
```

**Error Codes**:
- `INVALID_MAC_ADDRESS`: Malformed MAC address
- `MIKROTIK_CONNECTION_FAILED`: Cannot connect to router
- `USER_CREATION_FAILED`: Failed to create hotspot user
- `SESSION_LIMIT_REACHED`: Maximum concurrent users exceeded

**Use Cases**:
- ESP32 hardware sends deposit data
- Manual user creation for testing
- Bulk processing multiple deposits

---

### GET /api/bottle/status
**Purpose**: Check system and hardware sensor status

**Success Response**:
```json
{
  "success": true,
  "data": {
    "systemStatus": "online",
    "sensors": {
      "topSensor": "active",
      "bottomSensor": "active",
      "spectroscopy": "active"
    },
    "mikrotik": {
      "connected": true,
      "lastCheck": "2024-01-01T12:00:00Z"
    },
    "database": {
      "status": "healthy",
      "totalRecords": 1500
    }
  },
  "message": "All systems operational"
}
```

**Error Codes**:
- `SENSOR_OFFLINE`: One or more sensors not responding
- `MIKROTIK_OFFLINE`: Cannot connect to Mikrotik router
- `DATABASE_ERROR`: Database access issues

**Use Cases**:
- System health monitoring
- Diagnostic troubleshooting
- Automated health checks

---

## 👤 User Session Endpoints

### GET /api/user/session/:macAddress
**Purpose**: Retrieve user session information and remaining time

**URL Parameters**:
- `macAddress`: Device MAC address (format: XX:XX:XX:XX:XX:XX)

**Success Response**:
```json
{
  "success": true,
  "data": {
    "sessionId": 12345,
    "macAddress": "00:11:22:33:44:55",
    "sessionStart": "2024-01-01T12:00:00Z",
    "sessionEnd": "2024-01-01T12:05:00Z",
    "remainingTime": 180,
    "status": "active",
    "bottlesDeposited": 1
  },
  "message": "Session information retrieved"
}
```

**Error Codes**:
- `SESSION_NOT_FOUND`: No active session for MAC address
- `INVALID_MAC_ADDRESS`: Malformed MAC address
- `SESSION_EXPIRED`: Session has ended

**Use Cases**:
- User checking remaining time
- Session status verification
- Support ticket investigation

---

### POST /api/user/session/extend
**Purpose**: Extend user session with additional deposit

**Request Body**:
```json
{
  "macAddress": "00:11:22:33:44:55",
  "additionalBottles": 1
}
```

**Success Response**:
```json
{
  "success": true,
  "data": {
    "sessionId": 12345,
    "newEndTime": "2024-01-01T12:10:00Z",
    "additionalTime": 300,
    "totalBottles": 2
  },
  "message": "Session extended by 5 minutes"
}
```

**Error Codes**:
- `SESSION_NOT_FOUND`: No active session to extend
- `MAX_EXTENSION_REACHED`: Session limit exceeded
- `INVALID_BOTTLE_COUNT`: Invalid bottle quantity

**Use Cases**:
- Multiple deposits in single session
- Premium service extensions
- Promotional time bonuses

---

## 📊 Statistics Endpoints

### GET /api/stats/dashboard
**Purpose**: Retrieve system statistics and metrics

**Success Response**:
```json
{
  "success": true,
  "data": {
    "today": {
      "bottlesCollected": 45,
      "sessionsGranted": 38,
      "uniqueUsers": 25,
      "uptime": "99.8%"
    },
    "weekly": {
      "bottlesCollected": 280,
      "sessionsGranted": 245,
      "uniqueUsers": 180,
      "averageSessionTime": 4.2
    },
    "monthly": {
      "bottlesCollected": 1200,
      "sessionsGranted": 1050,
      "uniqueUsers": 650,
      "recyclingRate": 85.5
    },
    "system": {
      "totalBottles": 15420,
      "totalSessions": 13200,
      "activeUsers": 12,
      "systemUptime": "99.9%"
    }
  },
  "message": "Statistics retrieved successfully"
}
```

**Use Cases**:
- Dashboard data display
- Performance monitoring
- Business intelligence

---

### GET /api/stats/history
**Purpose**: Retrieve historical data with date range filtering

**Query Parameters**:
- `startDate`: YYYY-MM-DD format (optional)
- `endDate`: YYYY-MM-DD format (optional)
- `granularity`: daily|weekly|monthly (default: daily)

**Success Response**:
```json
{
  "success": true,
  "data": {
    "period": {
      "startDate": "2024-01-01",
      "endDate": "2024-01-07",
      "granularity": "daily"
    },
    "records": [
      {
        "date": "2024-01-01",
        "bottlesCollected": 45,
        "sessionsGranted": 38,
        "uniqueUsers": 25,
        "materialBreakdown": {
          "PET": 30,
          "HDPE": 10,
          "PP": 5
        }
      }
    ],
    "summary": {
      "totalBottles": 280,
      "totalSessions": 245,
      "averageDailyUsers": 35
    }
  },
  "message": "Historical data retrieved"
}
```

**Use Cases**:
- Trend analysis
- Report generation
- Data export

---

## 🔧 System Management Endpoints

### GET /api/system/health
**Purpose**: Comprehensive system health check

**Success Response**:
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "checks": {
      "database": {
        "status": "healthy",
        "responseTime": 12,
        "size": "2.4MB"
      },
      "mikrotik": {
        "status": "connected",
        "responseTime": 45,
        "activeUsers": 8
      },
      "hardware": {
        "status": "online",
        "lastPing": "2024-01-01T12:00:00Z",
        "sensorCount": 3
      },
      "network": {
        "status": "connected",
        "bandwidth": "45.2 Mbps",
        "latency": "12ms"
      }
    },
    "uptime": "15 days, 7 hours, 23 minutes"
  },
  "message": "System is healthy"
}
```

**Use Cases**:
- Automated monitoring
- Health dashboards
- Alert systems

---

### POST /api/system/config
**Purpose**: Update system configuration (admin only)

**Request Body**:
```json
{
  "sessionDuration": 300,
  "idleTimeout": 120,
  "maxConcurrentUsers": 100,
  "maintenanceMode": false
}
```

**Success Response**:
```json
{
  "success": true,
  "data": {
    "updatedFields": ["sessionDuration", "idleTimeout"],
    "previousConfig": {
      "sessionDuration": 300,
      "idleTimeout": 120
    },
    "newConfig": {
      "sessionDuration": 600,
      "idleTimeout": 180
    }
  },
  "message": "Configuration updated successfully"
}
```

**Error Codes**:
- `UNAUTHORIZED`: Admin access required
- `INVALID_CONFIG`: Invalid configuration values
- `CONFIG_LOCKED`: Configuration is locked

**Use Cases**:
- System tuning
- Feature flags
- Emergency settings

---

## 📝 Logging Endpoints

### GET /api/logs/recent
**Purpose**: Retrieve recent system logs

**Query Parameters**:
- `limit`: Number of entries (default: 50, max: 200)
- `level`: error|warn|info|debug (optional)
- `component`: api|database|mikrotik|hardware (optional)

**Success Response**:
```json
{
  "success": true,
  "data": {
    "logs": [
      {
        "timestamp": "2024-01-01T12:00:00Z",
        "level": "info",
        "component": "api",
        "message": "WiFi access granted to MAC: 00:11:22:33:44:55",
        "context": {
          "sessionId": 12345,
          "duration": 300
        }
      }
    ],
    "total": 50,
    "filtered": true
  },
  "message": "Logs retrieved successfully"
}
```

**Use Cases**:
- Debugging issues
- Audit trails
- Performance analysis

---

## 🔍 Search and Filter Endpoints

### GET /api/search/sessions
**Purpose**: Search and filter user sessions

**Query Parameters**:
- `macAddress`: Partial MAC address match
- `status`: active|expired|completed
- `dateFrom`: YYYY-MM-DD format
- `dateTo`: YYYY-MM-DD format
- `limit`: Results per page (default: 20)
- `offset`: Pagination offset

**Success Response**:
```json
{
  "success": true,
  "data": {
    "sessions": [
      {
        "sessionId": 12345,
        "macAddress": "00:11:22:33:44:55",
        "sessionStart": "2024-01-01T12:00:00Z",
        "sessionEnd": "2024-01-01T12:05:00Z",
        "status": "completed",
        "bottlesDeposited": 1
      }
    ],
    "pagination": {
      "total": 150,
      "limit": 20,
      "offset": 0,
      "hasMore": true
    }
  },
  "message": "Sessions retrieved successfully"
}
```

**Use Cases**:
- User session lookup
- Administrative searches
- Data analysis

---

## 🚨 Error Handling Reference

### Common Error Codes
- `BAD_REQUEST`: Invalid request format
- `UNAUTHORIZED`: Authentication required
- `FORBIDDEN`: Insufficient permissions
- `NOT_FOUND`: Resource not found
- `INTERNAL_ERROR`: Server error
- `SERVICE_UNAVAILABLE`: External service down
- `RATE_LIMIT_EXCEEDED`: Too many requests

### HTTP Status Codes
- `200`: Success
- `201`: Created
- `400`: Bad Request
- `401`: Unauthorized
- `403`: Forbidden
- `404`: Not Found
- `429`: Too Many Requests
- `500`: Internal Server Error
- `503`: Service Unavailable

## 🔐 Security Considerations

### Input Validation
- MAC address format validation
- Numeric range checking
- SQL injection prevention
- XSS protection

### Rate Limiting
- 100 requests per minute per IP
- 10 deposit requests per minute per MAC
- Burst protection for DDoS mitigation

### Access Control
- Admin endpoints require authentication
- Sensitive operations logged
- IP whitelisting for management

## 📈 Performance Metrics

### Response Time Targets
- **Health Checks**: < 50ms
- **Session Queries**: < 100ms
- **Deposit Processing**: < 500ms
- **Statistics**: < 200ms
- **Log Retrieval**: < 300ms

### Caching Strategy
- Statistics cached for 5 minutes
- Session data cached in memory
- Configuration cached until change
- Health status cached for 30 seconds

## 🔄 Next.js Migration Notes

### API Route Adaptation
- Current endpoints will become Next.js API routes
- File-based routing: `pages/api/bottle/deposit.ts`
- Middleware for authentication and validation
- Error handling with Next.js error pages

### Deployment Considerations
- Vercel serverless functions for API routes
- Edge functions for global distribution
- Database migration to serverless-compatible solution
- Mikrotik SSH integration via serverless functions

### Compatibility Preservation
- Maintain current endpoint URLs
- Preserve response formats
- Keep error code consistency
- Ensure backward compatibility