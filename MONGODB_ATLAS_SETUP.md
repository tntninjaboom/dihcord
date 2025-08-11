# MongoDB Atlas Setup Guide

## Step 1: Create MongoDB Atlas Account
1. Go to https://www.mongodb.com/atlas
2. Click "Try Free" and create an account
3. Verify your email address

## Step 2: Create a New Cluster
1. After logging in, click "Build a Database"
2. Choose the **FREE** tier (M0 Sandbox)
3. Select your preferred cloud provider and region (AWS/Google Cloud/Azure)
4. Keep the cluster name as "Cluster0" or choose your own
5. Click "Create Cluster"

## Step 3: Create Database User
1. Go to "Database Access" in the left sidebar
2. Click "Add New Database User"
3. Choose "Password" authentication
4. Create a username and strong password (save these!)
5. Set Database User Privileges to "Atlas admin" for simplicity
6. Click "Add User"

## Step 4: Configure Network Access
1. Go to "Network Access" in the left sidebar
2. Click "Add IP Address"
3. Choose "Allow Access from Anywhere" (0.0.0.0/0) for development
4. Click "Confirm"

## Step 5: Get Connection String
1. Go to "Database" in the left sidebar
2. Click "Connect" on your cluster
3. Choose "Connect your application"
4. Select "Node.js" and version "4.1 or later"
5. Copy the connection string (looks like: `mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`)

## Step 6: Replace Placeholders
In your connection string:
- Replace `<username>` with your database username
- Replace `<password>` with your database password
- Add your database name after the `/` and before `?` (e.g., `/dihcord?retryWrites=true`)

Example final connection string:
```
mongodb+srv://myuser:mypassword@cluster0.xxxxx.mongodb.net/dihcord?retryWrites=true&w=majority
```

## Step 7: Test Connection
Use this connection string as your MONGODB_URI environment variable in your backend deployment.

## Security Notes
- Never commit your MongoDB credentials to version control
- Use environment variables for production deployments
- Consider restricting IP access for production use