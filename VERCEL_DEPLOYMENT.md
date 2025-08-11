# Vercel Frontend Deployment Guide

## Prerequisites
- GitHub account with your project pushed
- Vercel account (free tier available)
- Backend deployed to Railway/Render

## Step 1: Prepare Frontend for Deployment

Your React app is already configured with the config system and ready for deployment.

## Step 2: Create Vercel Account
1. Go to https://vercel.com
2. Sign up with GitHub (recommended)
3. Grant necessary permissions

## Step 3: Deploy from GitHub
1. Click "New Project" in Vercel dashboard
2. Import your GitHub repository
3. Select the repository containing your Dihcord project
4. Configure project settings:
   - **Framework Preset:** Create React App
   - **Root Directory:** `client` (if your React app is in a subfolder)
   - **Build Command:** `npm run build` (auto-detected)
   - **Output Directory:** `build` (auto-detected)

## Step 4: Set Environment Variables
In Vercel project settings, add environment variables:

```env
REACT_APP_NODE_ENV=production
REACT_APP_API_URL=https://your-backend-app.railway.app
REACT_APP_SOCKET_URL=https://your-backend-app.railway.app
```

Replace `your-backend-app.railway.app` with your actual Railway backend URL.

## Step 5: Deploy
1. Click "Deploy"
2. Wait for build process to complete
3. Your app will be available at: `https://your-project-name.vercel.app`

## Step 6: Update Backend CORS
After deployment, update your Railway backend environment variables:
```env
CORS_ORIGIN=https://your-project-name.vercel.app
```

## Step 7: Test Full Stack
1. Visit your Vercel URL
2. Test user registration/login
3. Test real-time messaging
4. Verify file uploads work

## Alternative: Netlify Deployment

If Vercel doesn't work, use Netlify:

1. Go to https://netlify.com
2. Connect GitHub account
3. Choose "New site from Git"
4. Select your repository
5. Configure:
   - **Build Command:** `npm run build`
   - **Publish Directory:** `build`
   - **Base Directory:** `client` (if needed)

## Troubleshooting

### Build Errors
- Check that all dependencies are in package.json
- Ensure no console.log statements in production
- Verify environment variables are set correctly

### CORS Errors  
- Update backend CORS_ORIGIN to match frontend domain
- Ensure credentials are enabled in both frontend and backend

### Socket Connection Issues
- Verify REACT_APP_SOCKET_URL matches backend URL
- Check that backend allows WebSocket connections

## Custom Domain (Optional)
Once deployed, you can add a custom domain:
1. Go to Project Settings → Domains
2. Add your custom domain
3. Configure DNS as instructed