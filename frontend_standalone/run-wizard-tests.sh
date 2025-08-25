#!/bin/bash
# Script to run wizard tests with proper environment configuration

echo "==============================================="
echo "JSON Policy Builder Wizard Testing Environment"
echo "==============================================="

# Set required environment variables
export NODE_OPTIONS=--openssl-legacy-provider

# Fix linting issues
echo "Fixing linting issues..."
node fix-lint-issues.js

# Build the application
echo "Building the application..."
npm run build

# Check if build was successful
if [ $? -ne 0 ]; then
  echo "Build failed. Exiting."
  exit 1
fi

# Start simple HTTP server for testing built files
echo "Starting HTTP server for testing..."
cd dist/spa
python -m http.server 8080 &
SERVER_PID=$!

# Wait for server to start
echo "Waiting for server to start..."
sleep 5

# Run basic UI tests
echo "Running basic UI tests..."
cd ../../
node basic-ui-test.js

# Run Playwright tests
echo "Running Playwright tests..."
PLAYWRIGHT_TEST_BASE_URL=http://localhost:8080 npx playwright test

# Clean up
echo "Cleaning up..."
kill $SERVER_PID

echo "Testing completed!"