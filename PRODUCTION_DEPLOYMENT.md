# Production Deployment Guide - AWS Lightsail

## Prerequisites

**Required Accounts:**
- AWS Account (for Lightsail, S3, SES)
- MongoDB Atlas Account (cloud.mongodb.com)
- Judge0 Cloud API Key (judge0.com or RapidAPI)
- Hugging Face API Key (huggingface.co)
- OpenAI API Key (openai.com)

---

## Step 1: Create Lightsail Instance

1. Go to AWS Lightsail Console
2. Click "Create instance"
3. Select:
   - **Platform**: Linux/Unix
   - **Blueprint**: Node.js
   - **Instance plan**: At least 2GB RAM ($10/month minimum)
4. Name your instance: `assessment-platform`
5. Click "Create instance"

---

## Step 2: Setup MongoDB Atlas

1. Go to cloud.mongodb.com
2. Create a new cluster (Free tier: M0)
3. Set cluster name: `assessment-cluster`
4. Choose cloud provider and region (match Lightsail region)
5. Create database user:
   - Username: `assessment-admin`
   - Password: Generate secure password (save it)
6. Configure Network Access:
   - Add IP: `0.0.0.0/0` (allow all, or add Lightsail static IP)
7. Click "Connect" → "Connect your application"
8. Copy connection string (looks like: `mongodb+srv://user:pass@cluster.mongodb.net/`)

---

## Step 3: Configure AWS Services

### S3 Bucket for Audio Storage
1. Go to AWS S3 Console
2. Create bucket: `assessment-audio-responses-[your-name]`
3. Set region (match Lightsail region)
4. Enable versioning (optional)
5. Block public access: ON

### SES for Email
1. Go to AWS SES Console
2. Verify sender email: `noreply@yourdomain.com`
3. Request production access (if needed)
4. Create IAM user for SES/S3 access:
   - Create IAM user: `assessment-platform`
   - Attach policies: `AmazonS3FullAccess`, `AmazonSESFullAccess`
   - Create access keys (save Access Key ID and Secret)

---

## Step 4: Get API Keys

### Judge0 Cloud API
- Option A: Sign up at judge0.com → Get API key
- Option B: RapidAPI → Subscribe to Judge0 → Get API key

### Hugging Face API
- Go to huggingface.co → Settings → Access Tokens → Create token

### OpenAI API
- Go to platform.openai.com → API Keys → Create new secret key

---

## Step 5: Connect to Lightsail Instance

1. In Lightsail, click your instance → "Connect using SSH"
2. Or use SSH:
```bash
ssh -i ~/.ssh/lightsail-key.pem bitnami@[YOUR_IP]
```

---

## Step 6: Install Node.js and Dependencies

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 20.x
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Install PM2 (process manager)
sudo npm install -g pm2

# Install Git
sudo apt install -y git
```

---

## Step 7: Clone and Setup Application

```bash
# Clone repository
cd /home/bitnami
git clone [YOUR_REPO_URL] assessment-platform
cd assessment-platform

# Install dependencies
npm install --production

# Build application
npm run build
```

---

## Step 8: Create Production .env File

```bash
# Create .env file
nano .env
```

**Paste this template and fill in your values:**

```env
# Database - MongoDB Atlas
MONGODB_URI=mongodb+srv://assessment-admin:[PASSWORD]@cluster.mongodb.net/assessment-platform?retryWrites=true&w=majority

# NextAuth
NEXTAUTH_SECRET=[GENERATE_32_CHAR_RANDOM_STRING]
NEXTAUTH_URL=https://yourdomain.com

# AWS Configuration
AWS_ACCESS_KEY_ID=[IAM_USER_ACCESS_KEY]
AWS_SECRET_ACCESS_KEY=[IAM_USER_SECRET_KEY]
AWS_REGION=us-east-1
AWS_SES_FROM_EMAIL=noreply@yourdomain.com
AWS_S3_BUCKET=assessment-audio-responses-[your-name]

# Judge0 Cloud API
JUDGE0_API_KEY=[YOUR_JUDGE0_API_KEY]
JUDGE0_API_BASE_URL=https://api.judge0.com

# Hugging Face API
HUGGINGFACE_API_KEY=[YOUR_HF_TOKEN]
HUGGINGFACE_MODEL=moonshotai/Kimi-K2-Instruct

# OpenAI API
OPENAI_API_KEY=[YOUR_OPENAI_KEY]

# Environment
NODE_ENV=production
```

**Generate NEXTAUTH_SECRET:**
```bash
openssl rand -base64 32
```

**Save file:** `Ctrl+X`, `Y`, `Enter`

---

## Step 9: Setup PM2 Process Manager

```bash
# Create PM2 ecosystem file
nano ecosystem.config.js
```

**Paste:**
```javascript
module.exports = {
  apps: [{
    name: 'assessment-platform',
    script: 'npm',
    args: 'start',
    cwd: '/home/bitnami/assessment-platform',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    instances: 1,
    exec_mode: 'fork',
    autorestart: true,
    watch: false,
    max_memory_restart: '1G'
  }]
}
```

**Start application:**
```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup
# Run the command PM2 outputs to enable auto-start on reboot
```

---

## Step 10: Configure Nginx Reverse Proxy

```bash
# Install Nginx
sudo apt install -y nginx

# Create Nginx config
sudo nano /etc/nginx/sites-available/assessment-platform
```

**Paste:**
```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

**Enable site:**
```bash
sudo ln -s /etc/nginx/sites-available/assessment-platform /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

---

## Step 11: Setup SSL Certificate (Let's Encrypt)

```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Get SSL certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Auto-renewal (already configured by certbot)
sudo certbot renew --dry-run
```

---

## Step 12: Configure Lightsail Firewall

1. Go to Lightsail → Networking → Firewall
2. Add rules:
   - HTTP (port 80)
   - HTTPS (port 443)
   - SSH (port 22) - from your IP only

---

## Step 13: Point Domain to Lightsail

1. Get Lightsail static IP (Networking → Create static IP → Attach to instance)
2. Go to your domain registrar
3. Add A record: `@` → `[STATIC_IP]`
4. Add A record: `www` → `[STATIC_IP]`

---

## Step 14: Seed Database (Optional)

```bash
cd /home/bitnami/assessment-platform
npm run seed
```

---

## Step 15: Verify Deployment

1. Visit: `https://yourdomain.com`
2. Check logs: `pm2 logs assessment-platform`
3. Monitor: `pm2 monit`

---

## Environment Variables Reference

| Variable | Description | Where to Get |
|----------|-------------|--------------|
| `MONGODB_URI` | MongoDB Atlas connection string | MongoDB Atlas Dashboard → Connect |
| `NEXTAUTH_SECRET` | Random 32-char string | Generate with `openssl rand -base64 32` |
| `NEXTAUTH_URL` | Your production domain | `https://yourdomain.com` |
| `AWS_ACCESS_KEY_ID` | IAM user access key | AWS IAM → Users → Security credentials |
| `AWS_SECRET_ACCESS_KEY` | IAM user secret | AWS IAM → Users → Security credentials |
| `AWS_REGION` | AWS region | Match Lightsail region (e.g., `us-east-1`) |
| `AWS_SES_FROM_EMAIL` | Verified sender email | AWS SES → Verified identities |
| `AWS_S3_BUCKET` | S3 bucket name | AWS S3 → Bucket name |
| `JUDGE0_API_KEY` | Judge0 API key | judge0.com or RapidAPI dashboard |
| `JUDGE0_API_BASE_URL` | Judge0 API endpoint | `https://api.judge0.com` |
| `HUGGINGFACE_API_KEY` | HF access token | huggingface.co → Settings → Tokens |
| `HUGGINGFACE_MODEL` | Model name | `moonshotai/Kimi-K2-Instruct` |
| `OPENAI_API_KEY` | OpenAI API key | platform.openai.com → API Keys |
| `NODE_ENV` | Environment | `production` |

---

## Useful Commands

```bash
# View logs
pm2 logs assessment-platform

# Restart application
pm2 restart assessment-platform

# Stop application
pm2 stop assessment-platform

# View application status
pm2 status

# Monitor resources
pm2 monit

# Update application
cd /home/bitnami/assessment-platform
git pull
npm install --production
npm run build
pm2 restart assessment-platform
```

---

## Troubleshooting

**Application won't start:**
- Check `.env` file exists and has all variables
- Check logs: `pm2 logs assessment-platform`
- Verify MongoDB connection: Check `MONGODB_URI`

**502 Bad Gateway:**
- Check if app is running: `pm2 status`
- Check Nginx config: `sudo nginx -t`
- Check app logs: `pm2 logs`

**Can't connect to MongoDB:**
- Verify MongoDB Atlas network access allows Lightsail IP
- Check connection string format
- Verify database user credentials

**API errors:**
- Verify all API keys are correct
- Check API rate limits
- Review application logs for specific errors

