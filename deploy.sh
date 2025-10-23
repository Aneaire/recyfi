#!/bin/bash

# RecyFi Deployment Script for Orange Pi
# This script sets up and deploys the RecyFi application on Orange Pi

set -e

echo "🚀 Starting RecyFi deployment..."

# Check if running as root
if [ "$EUID" -ne 0 ]; then
    echo "❌ Please run as root (use sudo)"
    exit 1
fi

# Install system dependencies if not already installed
echo "📦 Installing system dependencies..."
apt-get update
apt-get install -y curl git sqlite3 sshpass

# Install Bun if not already installed
if ! command -v bun &> /dev/null; then
    echo "📦 Installing Bun..."
    curl -fsSL https://bun.sh/install | bash
    export BUN_INSTALL="$HOME/.bun"
    export PATH="$BUN_INSTALL/bin:$PATH"
fi

# Install Node.js dependencies
echo "📦 Installing Node.js dependencies..."
bun install

# Set up environment file
if [ ! -f .env.local ]; then
    echo "⚙️ Setting up environment configuration..."
    cp .env.example .env.local
    echo "✅ Please edit .env.local with your configuration"
fi

# Generate database schema
echo "🗄️ Setting up database..."
bun run db:generate

# Create database directory
mkdir -p data

# Build the application
echo "🔨 Building application..."
bun run build

# Create systemd service
echo "🔧 Creating systemd service..."
cat > /etc/systemd/system/recyfi.service << EOF
[Unit]
Description=RecyFi Plastic Recycling WiFi System
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=$(pwd)
Environment=NODE_ENV=production
EnvironmentFile=$(pwd)/.env.local
ExecPath=$(which bun)
ExecStart=bun run start
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

# Reload systemd and enable service
systemctl daemon-reload
systemctl enable recyfi

# Set up log rotation
echo "📝 Setting up log rotation..."
cat > /etc/logrotate.d/recyfi << EOF
$(pwd)/logs/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    create 644 root root
    postrotate
        systemctl reload recyfi
    endscript
}
EOF

# Create logs directory
mkdir -p logs

echo "✅ Deployment completed successfully!"
echo ""
echo "🎯 Next steps:"
echo "1. Edit .env.local with your configuration"
echo "2. Run: systemctl start recyfi"
echo "3. Check status: systemctl status recyfi"
echo "4. View logs: journalctl -u recyfi -f"
echo ""
echo "🌐 Application will be available at: http://10.56.7.100:9999"