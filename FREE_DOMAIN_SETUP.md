# Free Domain Setup Guide

## Option 1: Freenom (Free Domains)
**Note:** Freenom has become increasingly unreliable and may suspend domains without notice. Consider this a temporary solution.

### Step 1: Get Free Domain from Freenom
1. Go to https://freenom.com
2. Search for available domains with extensions: .tk, .ml, .ga, .cf
3. Try variations like:
   - dihcord.tk
   - dihcord.ml
   - dihcord.ga
   - dihcord.cf
   - mydihcord.tk
   - chatdihcord.ml
4. Select available domain and register for free (up to 12 months)

### Step 2: Configure DNS
After getting your domain:
1. Go to "My Domains" in Freenom
2. Click "Manage Domain"
3. Go to "Management Tools" → "Nameservers"
4. Choose "Use custom nameservers"
5. Add Vercel's nameservers:
   - ns1.vercel-dns.com
   - ns2.vercel-dns.com

### Step 3: Add Domain to Vercel
1. Go to your Vercel project dashboard
2. Go to Settings → Domains
3. Add your new domain (e.g., dihcord.tk)
4. Wait for DNS propagation (can take up to 48 hours)

## Option 2: Alternative Free Domain Services

### GitHub Pages + Custom Subdomain
- Use your GitHub username: `yourusername.github.io/dihcord`
- Free and reliable

### Netlify Subdomain
- Get free subdomain: `your-app-name.netlify.app`
- More reliable than Freenom

### Vercel Subdomain
- Use default Vercel domain: `your-project.vercel.app`
- Fast and reliable

## Option 3: Cheap Paid Domains (Recommended)
Consider these affordable options:
- **Namecheap**: .com domains ~$10/year
- **Cloudflare Registrar**: At-cost pricing
- **Porkbun**: Competitive pricing
- **Google Domains**: Simple interface

## Step 4: Update Your App Configuration

### For Custom Domain:
Update your environment variables:

**Backend (Railway):**
```env
CORS_ORIGIN=https://dihcord.tk
```

**Frontend (Vercel):**
```env
REACT_APP_API_URL=https://your-backend.railway.app
REACT_APP_SOCKET_URL=https://your-backend.railway.app
```

### Test Your Setup
1. Visit your custom domain
2. Test all functionality:
   - User registration/login
   - Real-time messaging
   - File uploads
   - Server creation
   - Friend requests

## Important Notes

### Freenom Limitations:
- Domains may be suspended without notice
- Limited to 12-month free periods
- Not suitable for production/business use
- DNS changes can take 24-48 hours

### Security Considerations:
- Always use HTTPS (automatic with Vercel/Railway)
- Keep your domain registration active
- Monitor domain expiration dates

### Backup Plan:
Always keep your Vercel default domain as backup:
- `your-project.vercel.app`
- Update bookmarks if custom domain fails

## Troubleshooting

### Domain Not Working:
1. Check DNS propagation: https://www.whatsmydns.net/
2. Verify nameservers are set correctly
3. Wait 24-48 hours for full propagation
4. Clear browser cache and try incognito mode

### SSL Certificate Issues:
1. Vercel handles SSL automatically
2. May take a few hours after domain addition
3. Force HTTPS in Vercel settings if needed