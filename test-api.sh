#!/bin/bash

# Data Pipeline API Test Script
# This script tests the AMA (Ask Me Anything) API endpoints

set -e

API_URL="http://localhost:9200/2015-03-31/functions/function/invocations"
PROPERTY_ID="865fb3ba-7dd8-401e-b11a-a80bc95dfedd"
DEVICE_ID="8CF9574000002CC8"

echo "🧪 Testing Data Pipeline API"
echo "================================"

# Test 1: Get devices
echo "📱 Test 1: Getting devices for property ${PROPERTY_ID}"
curl -s -XPOST "${API_URL}" \
  -H "Accept: application/json" \
  -H "Content-type: application/json" \
  -d "{
    \"query\": \"get-devices\",
    \"parameters\": {
      \"propertyId\": \"${PROPERTY_ID}\"
    }
  }" | jq '.'

echo -e "\n"

# Test 2: Get latest device reading
echo "📊 Test 2: Getting latest reading for device ${DEVICE_ID}"
curl -s -XPOST "${API_URL}" \
  -H "Accept: application/json" \
  -H "Content-type: application/json" \
  -d "{
    \"query\": \"get-device-latest-reading\",
    \"parameters\": {
      \"propertyId\": \"${PROPERTY_ID}\",
      \"deviceId\": \"${DEVICE_ID}\",
      \"readingPaths\": [\"$.readingList[*].type\", \"$.readingList[*].value\", \"$.readingList[*].unit\"]
    }
  }" | jq '.'

echo -e "\n"

# Test 3: Get historic readings  
echo "📈 Test 3: Getting historic readings for device ${DEVICE_ID}"
curl -s -XPOST "${API_URL}" \
  -H "Accept: application/json" \
  -H "Content-type: application/json" \
  -d "{
    \"query\": \"get-device-historic-readings\",
    \"parameters\": {
      \"propertyId\": \"${PROPERTY_ID}\",
      \"deviceId\": \"${DEVICE_ID}\",
      \"readingPaths\": [\"$.readingList[*].value\"],
      \"dateFrom\": \"2024-05-11\",
      \"dateTo\": \"2024-05-15\"
    }
  }" | jq '.'

echo -e "\n"

# Test 4: Error handling - invalid property ID
echo "❌ Test 4: Error handling with invalid property ID"
curl -s -XPOST "${API_URL}" \
  -H "Accept: application/json" \
  -H "Content-type: application/json" \
  -d "{
    \"query\": \"get-devices\",
    \"parameters\": {
      \"propertyId\": \"invalid-uuid\"
    }
  }" | jq '.'

echo -e "\n✅ API tests completed!"