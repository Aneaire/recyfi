#!/bin/bash

# Test Mikrotik SSH connection using sshpass
# This script helps verify connectivity to the Mikrotik router

MIKROTIK_HOST="10.56.13.214"
MIKROTIK_USER="admin"
MIKROTIK_PASS="ken"

echo "🔧 Testing Mikrotik connection..."
echo "Host: $MIKROTIK_HOST"
echo "User: $MIKROTIK_USER"
echo ""

# Test basic connectivity
echo "1. Testing ping..."
if ping -c 3 $MIKROTIK_HOST > /dev/null 2>&1; then
    echo "✅ Ping successful"
else
    echo "❌ Ping failed"
    exit 1
fi

# Test SSH connection
echo "2. Testing SSH connection..."
if sshpass -p '$MIKROTIK_PASS' ssh -o StrictHostKeyChecking=no -o ConnectTimeout=10 $MIKROTIK_USER@$MIKROTIK_HOST '/system resource print' > /dev/null 2>&1; then
    echo "✅ SSH connection successful"
else
    echo "❌ SSH connection failed"
    exit 1
fi

# Test hotspot command
echo "3. Testing hotspot command..."
RESULT=$(sshpass -p '$MIKROTIK_PASS' ssh -o StrictHostKeyChecking=no -o ConnectTimeout=10 $MIKROTIK_USER@$MIKROTIK_HOST '/ip hotspot user print count-only' 2>&1)

if [[ $RESULT =~ ^[0-9]+$ ]]; then
    echo "✅ Hotspot command successful"
    echo "   Current hotspot users: $RESULT"
else
    echo "❌ Hotspot command failed"
    echo "   Error: $RESULT"
    exit 1
fi

# Create test user
echo "4. Creating test user..."
TEST_USER="recyfi-test-$(date +%s)"
sshpass -p '$MIKROTIK_PASS' ssh -o StrictHostKeyChecking=no -o ConnectTimeout=10 $MIKROTIK_USER@$MIKROTIK_HOST "/ip hotspot user add name=$TEST_USER password=test123 profile=5min-access comment='Test User' disabled=no" > /dev/null 2>&1

if [ $? -eq 0 ]; then
    echo "✅ Test user created successfully"
    
    # Remove test user
    echo "5. Cleaning up test user..."
    sshpass -p '$MIKROTIK_PASS' ssh -o StrictHostKeyChecking=no -o ConnectTimeout=10 $MIKROTIK_USER@$MIKROTIK_HOST "/ip hotspot user remove [find name=$TEST_USER]" > /dev/null 2>&1
    
    if [ $? -eq 0 ]; then
        echo "✅ Test user removed successfully"
    else
        echo "⚠️  Warning: Could not remove test user"
    fi
else
    echo "❌ Failed to create test user"
    exit 1
fi

echo ""
echo "🎉 All tests passed! Mikrotik connection is working correctly."
echo ""
echo "📋 Connection Summary:"
echo "   Host: $MIKROTIK_HOST"
echo "   User: $MIKROTIK_USER"
echo "   SSH: Working"
echo "   Hotspot Commands: Working"