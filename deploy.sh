#!/bin/bash

# Dihcord Deployment Helper Script
# This script helps prepare your app for deployment

echo "🚀 Dihcord Deployment Helper"
echo "=========================="

# Check if we're in the right directory
if [ ! -f "DEPLOYMENT_CHECKLIST.md" ]; then
    echo "❌ Please run this script from the dihcord project root directory"
    exit 1
fi

echo "✅ Found project directory"

# Check if client exists and build it
if [ -d "client" ]; then
    echo "📦 Building React frontend..."
    cd client
    if [ ! -f "package.json" ]; then
        echo "❌ No package.json found in client directory"
        exit 1
    fi
    
    echo "Installing dependencies..."
    npm install
    
    echo "Building production version..."
    npm run build
    
    if [ $? -eq 0 ]; then
        echo "✅ Frontend build successful!"
    else
        echo "❌ Frontend build failed!"
        exit 1
    fi
    cd ..
else
    echo "❌ Client directory not found"
    exit 1
fi

# Check server setup
if [ -d "server" ]; then
    echo "🔧 Checking server setup..."
    cd server
    
    if [ ! -f "package.json" ]; then
        echo "❌ Server package.json not found - this was supposed to be created!"
        exit 1
    fi
    
    if [ ! -f "index.js" ]; then
        echo "❌ Server index.js not found"
        exit 1
    fi
    
    echo "✅ Server files look good"
    cd ..
else
    echo "❌ Server directory not found"
    exit 1
fi

echo ""
echo "🎉 Pre-deployment checks complete!"
echo ""
echo "📋 Next Steps:"
echo "1. Push your code to GitHub"
echo "2. Follow the DEPLOYMENT_CHECKLIST.md guide"
echo "3. Start with MongoDB Atlas setup"
echo "4. Deploy backend to Railway"  
echo "5. Deploy frontend to Vercel"
echo ""
echo "📚 Helpful files created:"
echo "- DEPLOYMENT_CHECKLIST.md (main guide)"
echo "- MONGODB_ATLAS_SETUP.md"
echo "- RAILWAY_DEPLOYMENT.md"
echo "- VERCEL_DEPLOYMENT.md"
echo "- FREE_DOMAIN_SETUP.md"
echo ""
echo "Good luck with your deployment! 🚀"