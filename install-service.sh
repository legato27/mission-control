#!/bin/bash
# Install Mission Control as a systemd service

set -e

echo "Installing Mission Control service..."

# Copy service file
sudo cp mission-control.service /etc/systemd/system/

# Reload systemd
sudo systemctl daemon-reload

# Enable to start on boot
sudo systemctl enable mission-control

# Start the service
sudo systemctl start mission-control

# Check status
sudo systemctl status mission-control --no-pager -l

echo ""
echo "✅ Mission Control is now running on http://$(hostname):3001/"
echo "   To stop:  sudo systemctl stop mission-control"
echo "   To view logs: sudo journalctl -u mission-control -f"
