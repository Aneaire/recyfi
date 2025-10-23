# RecyFi System - Infrastructure Notes

## 🌐 Network Configuration

### Production System IP Addresses
- **Orange Pi Server**: `10.56.7.100`
  - SSH Access: `ssh root@10.56.7.100` (password: ken)
  - Web Interface: `http://10.56.7.100:9999`
  - Role: Main application server, handles API endpoints and database

- **Mikrotik Router**: `10.56.13.214`
  - WinBox Access: `10.56.13.214` (admin/ken)
  - SSH Access: `ssh admin@10.56.13.214`
  - Role: Network management, hotspot user creation, WiFi access control

## 🔧 Orange Pi Setup Requirements

### System Configuration
```bash
# SSH into Orange Pi
ssh root@10.56.7.100

# Required packages
npm install nodejs npm
npm install -g pm2

# Application directory
cd /root
git clone <repository-url>
cd ecowifi-server
npm install
npm start
```

### Service Management
```bash
# Systemd service setup
sudo systemctl enable recyfi
sudo systemctl start recyfi
sudo systemctl status recyfi

# Log monitoring
sudo journalctl -u recyfi -f
```

### Environment Variables
```bash
# .env configuration
MIKROTIK_IP=10.56.13.214
MIKROTIK_USER=admin
MIKROTIK_PASSWORD=ken
SERVER_PORT=9999
DATABASE_PATH=/root/recyfi.db
```

## 🎛️ Mikrotik Router Setup

### Hotspot Configuration
```bash
# SSH into Mikrotik
ssh admin@10.56.13.214

# Create hotspot profile
/ip hotspot profile add name="5min-access" session-timeout=5m idle-timeout=2m

# Create user group for RecyFi
/ip hotspot user group add name=recyfi-users shared-users=100
```

### Firewall Rules
```bash
# Allow access to Orange Pi server
/ip firewall filter add chain=forward src-address=10.56.7.100 action=accept

# Allow hotspot users to access internet
/ip firewall filter add chain=forward src-address-type=hotspot action=accept
```

## 🔄 Communication Architecture

### Current Communication Flow
1. **ESP32/Hardware** → **Orange Pi Server** (HTTP POST)
   - Plastic deposit detection
   - Sensor data transmission
   - MAC address identification

2. **Orange Pi Server** → **Mikrotik Router** (SSH)
   - Hotspot user creation
   - Session management
   - Access control

3. **Client Devices** → **Orange Pi Server** (HTTP)
   - Web interface access
   - Status checking
   - Statistics viewing

4. **Client Devices** → **Mikrotik Router** (WiFi)
   - Internet access after deposit
   - Session authentication
   - Bandwidth management

### API Communication Protocol
```javascript
// Hardware to Server
POST /api/bottle/deposit
{
  "macAddress": "ESP32-DEVICE-ID",
  "weight": 25.5,
  "size": 20.0,
  "material": "PET"
}

// Server to Mikrotik (SSH Commands)
ssh admin@10.56.13.214 "/ip hotspot user add name=<MAC> password=recyfi2024 profile=5min-access comment=RecyFi"
```

## 📡 Network Topology

```
Internet
    ↓
Mikrotik Router (10.56.13.214)
    ↓ WiFi Hotspot
Client Devices (Laptops/Phones)
    ↓
Orange Pi Server (10.56.7.100)
    ↓
ESP32 Hardware Sensors
```

## 🔐 Security Considerations

### SSH Key Authentication (Recommended)
```bash
# Generate SSH key on Orange Pi
ssh-keygen -t rsa -b 4096

# Copy to Mikrotik
ssh-copy-id admin@10.56.13.214

# Update server configuration to use SSH keys
```

### Network Security
- **Firewall**: Restrict access to necessary ports only
- **SSH**: Use key-based authentication instead of passwords
- **API**: Input validation and rate limiting
- **Database**: Regular backups and access controls

## 🚀 Deployment Checklist

### Orange Pi Deployment
- [ ] Node.js and npm installed
- [ ] Application code deployed
- [ ] Environment variables configured
- [ ] Systemd service created
- [ ] Firewall rules configured
- [ ] Database initialized
- [ ] Log rotation setup

### Mikrotik Configuration
- [ ] Hotspot service enabled
- [ ] User profiles created
- [ ] Firewall rules configured
- [ ] SSH access verified
- [ ] Network interfaces configured
- [ ] DHCP server setup

### Integration Testing
- [ ] Hardware sensor connectivity
- [ ] API endpoint functionality
- [ ] Mikrotik SSH communication
- [ ] Hotspot user creation
- [ ] WiFi access verification
- [ ] Session timeout testing

## 📊 Monitoring & Maintenance

### Health Checks
```bash
# Server status
curl http://10.56.7.100:9999/health

# Mikrotik connectivity
ssh admin@10.56.13.214 "/system resource print"

# Hardware connectivity
curl -X POST http://10.56.7.100:9999/api/bottle/status
```

### Log Locations
- **Application Logs**: `/var/log/recyfi.log`
- **System Logs**: `sudo journalctl -u recyfi`
- **Mikrotik Logs**: `/log print` via SSH

## 🔄 Next.js Migration Considerations

### API Changes Needed
- Current server runs on Node.js with Hono framework
- Next.js will need API routes to replace current endpoints
- Mikrotik SSH communication logic needs to be preserved
- Database operations need to be adapted for Next.js environment

### Deployment Strategy
- Orange Pi can run Next.js in production mode
- Vercel deployment for global availability
- Keep Mikrotik integration logic separate
- Maintain current IP addressing scheme

### Communication Preservation
- Hardware → Server communication remains HTTP
- Server → Mikrotik communication remains SSH
- Client → Server communication will be Next.js API routes
- Database operations need to be adapted for serverless environment