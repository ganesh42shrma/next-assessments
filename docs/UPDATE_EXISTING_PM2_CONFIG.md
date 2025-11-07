# Updating Your Existing PM2 Ecosystem Config

## Quick Answer
**You don't need to change anything!** The logger update works with your existing PM2 setup.

However, if you want to add better log file management, here's what to add to your existing config:

---

## Option 1: Just Add Log File Paths (Minimal Change)

Add these lines to your existing ecosystem config's app section:

```javascript
{
  // ... your existing config ...
  
  // Add these logging lines:
  error_file: './logs/pm2-error.log',
  out_file: './logs/pm2-out.log',
  log_file: './logs/pm2-combined.log',
  time: true,
  log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
  merge_logs: true,
}
```

---

## Option 2: Keep Your Existing Config As-Is

**You can completely ignore the new `ecosystem.config.js` file!**

The important change is in `src/lib/logger.ts` which:
- ✅ Already enabled console logging
- ✅ Works with any PM2 setup
- ✅ Doesn't require config changes

Just restart your app and logs will appear:
```bash
pm2 restart your-app-name
pm2 logs your-app-name
```

---

## What Actually Changed

### ✅ Logger Update (Required - Already Done)
- `src/lib/logger.ts` - Now outputs to console in production
- This works with your existing PM2 setup automatically

### 📄 Ecosystem Config (Optional - You Can Ignore)
- `ecosystem.config.js` - Just a template/reference
- Only used if you run: `pm2 start ecosystem.config.js`
- Your existing config continues to work fine

---

## Verify It's Working

After restarting your app:

```bash
# Check if logs are appearing
pm2 logs your-app-name

# You should see Winston logs like:
# 2025-11-07 12:00:00 info: API Request: GET /api/health
# 2025-11-07 12:00:01 info: API Response: 200 OK
```

---

## Your Existing Config is Safe

- ✅ Your `.env` variables remain unchanged
- ✅ Your app name stays the same
- ✅ Your instance count stays the same
- ✅ Your existing PM2 processes continue running
- ✅ No breaking changes

The new file is just a reference/template. You can:
- Delete it if you don't need it
- Use it as a reference
- Merge parts into your existing config
- Ignore it completely

---

## Summary

**What you need to do:**
1. ✅ Nothing! The logger already works
2. ✅ Just restart your app: `pm2 restart your-app-name`
3. ✅ View logs: `pm2 logs your-app-name`

**What you can ignore:**
- ❌ The new `ecosystem.config.js` file (it's just a template)
- ❌ Changing your existing PM2 config (not required)

The logger update is backward compatible and works with any PM2 setup! 🎉

