# 🚀 Dihcord Cloud Deployment Guide

Deploy your Dihcord app completely FREE using cloud services!

## 📋 Prerequisites

1. GitHub account (to store your code)
2. Railway account (for backend hosting)
3. Vercel account (for frontend hosting)  
4. MongoDB Atlas account (for database)

---

## 🗄️ Step 1: Set up MongoDB Atlas (Database)

1. **Sign up**: Go to [MongoDB Atlas](https://www.mongodb.com/atlas) and create free account
2. **Create Cluster**: 
   - Choose "Build a Database"
   - Select "M0 Sandbox" (FREE tier)
   - Choose any cloud provider/region
   - Name your cluster (e.g., "dihcord-cluster")
3. **Create Database User**:
   - Go to "Database Access" → "Add New Database User"
   - Choose "Password" authentication
   - Create username/password (save these!)
   - Give "Read and write to any database" permissions
4. **Configure Network Access**:
   - Go to "Network Access" → "Add IP Address"
   - Click "Allow Access from Anywhere" (0.0.0.0/0)
5. **Get Connection String**:
   - Go to "Database" → Click "Connect" on your cluster
   - Choose "Connect your application"
   - Copy the connection string
   - Replace `<password>` with your actual password

---

## 🚂 Step 2: Deploy Backend to Railway

1. **Sign up**: Go to [Railway](https://railway.app) and sign up with GitHub
2. **Create Project**:
   - Click "New Project" → "Deploy from GitHub repo"
   - Connect your GitHub account and select your Dihcord repository
3. **Configure Environment Variables**:
   - In your Railway dashboard, go to your project
   - Click "Variables" tab
   - Add these variables:
     ```
     MONGODB_URI=your-mongodb-connection-string-here
     JWT_SECRET=your-super-secret-random-string-here
     NODE_ENV=production
     CORS_ORIGIN=https://your-app-name.vercel.app
     ```
4. **Deploy**: Railway will automatically deploy your backend
5. **Get URL**: Copy your Railway app URL (e.g., `https://dihcord-backend.railway.app`)

---

## 🔗 Step 3: Deploy Frontend to Vercel

1. **Sign up**: Go to [Vercel](https://vercel.com) and sign up with GitHub
2. **Import Project**:
   - Click "New Project"
   - Import your GitHub repository
   - Vercel will detect it's a React app
3. **Configure Build Settings**:
   - Root Directory: `client`
   - Build Command: `npm run build`
   - Output Directory: `build`
4. **Add Environment Variables**:
   - In project settings → Environment Variables
   - Add:
     ```
     REACT_APP_API_URL=https://your-railway-url.railway.app
     REACT_APP_SOCKET_URL=https://your-railway-url.railway.app
     ```
5. **Deploy**: Click "Deploy" - Vercel will build and deploy your frontend
6. **Get URL**: Copy your Vercel app URL (e.g., `https://dihcord.vercel.app`)

---

## 🌐 Step 4: Get Free Domain (Optional)

### Option A: Use Freenom (Free .tk, .ml, .ga domains)
1. Go to [Freenom](https://www.freenom.com)
2. Search for "dihcord" + extension (.tk, .ml, .ga)
3. Register for free (12 months)
4. Point domain to your Vercel deployment

### Option B: Use Railway/Vercel subdomains (Easiest)
- Railway: `your-app.railway.app`
- Vercel: `your-app.vercel.app`

---

## 🔧 Step 5: Update CORS Settings

1. **Update Railway Environment**:
   - Go to Railway project → Variables
   - Update `CORS_ORIGIN` to your actual Vercel URL
   - Example: `CORS_ORIGIN=https://dihcord-abc123.vercel.app`

2. **Update Vercel Environment**:
   - Go to Vercel project → Settings → Environment Variables
   - Update API URLs to your actual Railway URL

---

## ✅ Step 6: Test Your Deployment

1. Visit your Vercel URL
2. Try creating an account
3. Test messaging, friend system, servers
4. Check both desktop and mobile

---

## 🔄 Making Updates

### Backend Updates:
```bash
# Push to GitHub - Railway auto-deploys
git add .
git commit -m "Update backend"
git push origin main
```

### Frontend Updates:
```bash
# Push to GitHub - Vercel auto-deploys
git add .
git commit -m "Update frontend"  
git push origin main
```

---

## 💡 Free Tier Limits

- **Railway**: 500 hours/month, $5 credit monthly
- **Vercel**: 100GB bandwidth, 6000 build minutes
- **MongoDB Atlas**: 512MB storage, 100 connections
- **Freenom**: Free domains for 12 months

---

## 🛠️ Troubleshooting

### Common Issues:
1. **CORS Errors**: Check CORS_ORIGIN matches your frontend URL
2. **Database Connection**: Verify MongoDB connection string
3. **Build Failures**: Check all dependencies are in package.json
4. **Socket.io Issues**: Ensure both URLs use HTTPS in production

### Useful Commands:
```bash
# Check Railway logs
railway logs

# Check Vercel logs  
vercel logs

# Local development
npm run dev
```

---

## 🎉 You're Live!

Your Dihcord app is now running in the cloud completely FREE! 

**Share your app**: Send friends your Vercel URL to try it out!

**Costs**: $0/month for small usage
**Scalability**: Can handle hundreds of concurrent users
**Reliability**: 99.9% uptime with professional hosting