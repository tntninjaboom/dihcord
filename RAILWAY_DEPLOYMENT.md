# Railway Backend Deployment Guide

## Prerequisites
- GitHub account
- Railway account (free tier available)
- MongoDB Atlas database set up

## Step 1: Prepare Repository for Railway

### Option A: Deploy from GitHub (Recommended)
1. Create a GitHub repository for your project
2. Push your code to GitHub
3. Ensure your `server` folder is in the root or create a proper structure

### Option B: Deploy directly from Railway CLI
1. Install Railway CLI: `npm install -g @railway/cli`
2. Login: `railway login`
3. Initialize: `railway init`

## Step 2: Create Railway Account & Project
1. Go to https://railway.app
2. Sign up/login with GitHub
3. Click "New Project"
4. Choose "Deploy from GitHub repo" (if using Option A)
5. Select your repository
6. Choose the `server` directory as root (if needed)

## Step 3: Configure Environment Variables
In your Railway dashboard, go to Variables tab and add:

```env
NODE_ENV=production
MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/dihcord?retryWrites=true&w=majority
JWT_SECRET=your-super-secret-jwt-key-here-make-it-long-and-random
CORS_ORIGIN=https://your-frontend-domain.vercel.app
PORT=5000
```

## Step 4: Configure Build Settings
Railway should auto-detect your Node.js app. If needed, configure:
- **Build Command:** `npm install`
- **Start Command:** `npm start` (or `node index.js`)
- **Root Directory:** `/server` (if your server code is in a subfolder)

## Step 5: Deploy
1. Click "Deploy" in Railway dashboard
2. Wait for build and deployment to complete
3. Your backend will be available at: `https://your-app-name.railway.app`

## Step 6: Test Deployment
Test your deployed backend:
```bash
curl https://your-app-name.railway.app/api/test
```

## Alternative: Render Deployment
If Railway doesn't work, use Render.com:

1. Go to https://render.com
2. Create account and connect GitHub
3. Create "Web Service"
4. Select your repository
5. Configure:
   - **Environment:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Root Directory:** `server` (if applicable)

## Important Notes
- Railway free tier includes 500 hours/month
- Render free tier has some limitations but works well
- Make sure your package.json has a proper "start" script
- Set NODE_ENV=production for optimizations