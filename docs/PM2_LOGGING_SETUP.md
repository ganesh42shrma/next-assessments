# PM2 Logging Setup for Winston Logs

## Problem
Winston logs are written to files in the `logs/` directory, but PM2 only captures stdout/stderr. In production, Winston's console transport was disabled, so PM2 couldn't see the logs.

## Solution
Updated Winston logger to also output to console in production, allowing PM2 to capture all logs.

---

## Configuration

### 1. Winston Logger (`src/lib/logger.ts`)
✅ **Updated**: Console logging is now enabled in production
- Console logs at `info` level and above in production
- File logs still capture everything based on log level
- PM2 can now capture all Winston logs via stdout/stderr

### 2. PM2 Ecosystem Config (`ecosystem.config.js`)
✅ **Created**: PM2 configuration file for proper log management

---

## Viewing Logs in Lightsail

### Option 1: PM2 Logs (Recommended)
PM2 now captures Winston console output:

```bash
# View all logs (real-time)
pm2 logs assessment

# View only errors
pm2 logs assessment --err

# View only output
pm2 logs assessment --out

# View last 100 lines
pm2 logs assessment --lines 100

# Follow logs (like tail -f)
pm2 logs assessment --raw
```

### Option 2: Winston File Logs
Winston still writes to files in the `logs/` directory:

```bash
# View today's combined logs
tail -f logs/combined-$(date +%Y-%m-%d).log

# View today's API logs
tail -f logs/api-$(date +%Y-%m-%d).log

# View today's error logs
tail -f logs/error-$(date +%Y-%m-%d).log

# View all logs
tail -f logs/*.log

# Search logs
grep "ERROR" logs/combined-*.log
grep "userId.*507f1f77bcf86cd799439011" logs/api-*.log
```

### Option 3: PM2 Log Files
PM2 also writes its own log files:

```bash
# PM2 combined logs
tail -f logs/pm2-combined.log

# PM2 error logs
tail -f logs/pm2-error.log

# PM2 output logs
tail -f logs/pm2-out.log
```

---

## Starting the Application

### Using PM2 Ecosystem Config
```bash
# Start with ecosystem config
pm2 start ecosystem.config.js

# Save PM2 process list
pm2 save

# Setup PM2 to start on system reboot
pm2 startup
```

### Manual Start
```bash
# Start manually
pm2 start npm --name "assessment" -- start

# Or with custom config
pm2 start npm --name "assessment" -- start -- --port 3000
```

---

## Log Locations

### Winston Logs (Application Logs)
- `logs/combined-YYYY-MM-DD.log` - All application logs
- `logs/api-YYYY-MM-DD.log` - API request/response logs
- `logs/error-YYYY-MM-DD.log` - Error logs only
- `logs/exceptions-YYYY-MM-DD.log` - Uncaught exceptions
- `logs/rejections-YYYY-MM-DD.log` - Unhandled promise rejections

### PM2 Logs (Process Logs)
- `logs/pm2-combined.log` - All PM2 logs (stdout + stderr)
- `logs/pm2-out.log` - PM2 stdout logs
- `logs/pm2-error.log` - PM2 stderr logs

---

## Log Rotation

### Winston Logs
- **Automatic**: Daily rotation with date suffix
- **Retention**: 
  - Combined/API: 14 days
  - Errors/Exceptions: 30 days
- **Max Size**: 20MB per file

### PM2 Logs
- **Manual**: Use PM2 module or logrotate
- **Recommended**: Set up logrotate for PM2 logs

**Logrotate Config** (`/etc/logrotate.d/pm2`):
```
/path/to/your/app/logs/pm2-*.log {
    daily
    rotate 14
    compress
    delaycompress
    notifempty
    missingok
    create 0640 ubuntu ubuntu
}
```

---

## Troubleshooting

### Issue: No logs in PM2
**Solution**: 
1. Check if console transport is enabled (should be after update)
2. Verify PM2 is capturing stdout: `pm2 logs assessment`
3. Check log level: Winston logs `info`+ in production

### Issue: Logs directory doesn't exist
**Solution**:
```bash
# Create logs directory
mkdir -p logs

# Set permissions
chmod 755 logs
```

### Issue: Permission denied writing logs
**Solution**:
```bash
# Fix permissions
chmod -R 755 logs
chown -R $USER:$USER logs

# Or run PM2 as the correct user
pm2 start ecosystem.config.js --user ubuntu
```

### Issue: Logs not rotating
**Solution**:
- Winston handles rotation automatically
- Check disk space: `df -h`
- Check file permissions
- Verify `winston-daily-rotate-file` is installed

---

## Monitoring Logs

### Real-time Monitoring
```bash
# Watch PM2 logs
pm2 logs assessment --lines 0

# Watch Winston file logs
tail -f logs/combined-$(date +%Y-%m-%d).log

# Watch multiple files
tail -f logs/combined-*.log logs/api-*.log
```

### Log Analysis
```bash
# Count errors today
grep -c "ERROR" logs/error-$(date +%Y-%m-%d).log

# Find specific user activity
grep "userId.*507f1f77bcf86cd799439011" logs/api-*.log

# Find slow requests (>1000ms)
grep "duration.*[1-9][0-9][0-9][0-9]" logs/api-*.log

# Count API calls by endpoint
grep -o "pathname.*" logs/api-*.log | sort | uniq -c | sort -rn
```

---

## Best Practices

1. **Use PM2 logs for real-time monitoring**: `pm2 logs assessment`
2. **Use Winston file logs for analysis**: Search and filter file logs
3. **Set up log rotation**: Prevent disk space issues
4. **Monitor disk space**: Logs can grow quickly
5. **Use log aggregation**: Consider CloudWatch, ELK, or Datadog for production

---

## CloudWatch Integration (Optional)

If using AWS Lightsail, consider sending logs to CloudWatch:

```bash
# Install CloudWatch agent
sudo apt-get install -y amazon-cloudwatch-agent

# Configure to send logs
# Edit /opt/aws/amazon-cloudwatch-agent/etc/amazon-cloudwatch-agent.json
```

Or use a Winston CloudWatch transport:
```bash
npm install winston-cloudwatch
```

---

## Quick Reference

```bash
# View PM2 logs
pm2 logs assessment

# View Winston file logs
tail -f logs/combined-$(date +%Y-%m-%d).log

# Restart app
pm2 restart assessment

# Check PM2 status
pm2 status

# View PM2 info
pm2 info assessment

# Clear PM2 logs
pm2 flush
```

---

**Status**: ✅ Winston logs now visible in PM2 via console output!

