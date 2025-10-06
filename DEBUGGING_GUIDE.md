# H4mzaX Debugging Guide - Modern UI

## Quick Fix Checklist

### 🚨 If Extension Shows Old Style UI:

1. **Clear Browser Cache & Reload Extension:**
   ```bash
   # In Chrome Developer Mode:
   # 1. Go to chrome://extensions/
   # 2. Click "Reload" button on H4mzaX extension
   # 3. Clear browser cache (Cmd+Shift+Delete on Mac)
   ```

2. **Verify Manifest Configuration:**
   - Check that `manifest.json` points to `"src/popup/popup-modern.html"`
   - Ensure all modern files exist in the popup directory

3. **Hard Refresh Extension:**
   - Disable and re-enable the extension
   - Or completely remove and re-install from the directory

### 🔍 Debug Console Logging

Open browser DevTools and check for:

```javascript
// These logs should appear in the popup console:
[H4mzaX] Initializing modern popup...
[H4mzaX] Modern popup initialized successfully

// In the background script console:
[H4mzaX] Fetching from same domain: example.com
[H4mzaX] Skipping external domain: cdn.jsdelivr.net (current: example.com)
```

## 🎯 Domain-Focused Scanning

### How It Works Now:

1. **Exact Domain Match**: `example.com` ✅
2. **Direct Subdomains**: `api.example.com`, `cdn.example.com` ✅  
3. **Third-party CDNs**: ❌ (blocked)
4. **External APIs**: ❌ (blocked)

### Verification:
Check the browser console for domain filtering logs when scanning starts.

## 🎨 Modern UI Features

### Visual Elements:
- **Gradient Header**: n8n-inspired blue-purple gradient
- **Glass Effects**: Translucent backgrounds with backdrop blur
- **Modern Toggle**: Animated switch with glow effects
- **Card Layout**: Floating cards with hover animations

### Interactive Elements:
- **Open Overlay Button**: Launches the scanning overlay
- **Rescan Button**: Appears after initial scan completes  
- **Export Button**: Downloads findings as JSON
- **Settings Button**: Opens extension options

## 🔧 Troubleshooting Common Issues

### Issue 1: Popup Shows Old Style
**Cause**: Browser cache or manifest not updated
**Fix**: 
1. Go to `chrome://extensions/`
2. Enable "Developer mode"
3. Click "Reload" on H4mzaX
4. Hard refresh any open tabs (Cmd+Shift+R)

### Issue 2: "Open Overlay" Button Not Working
**Cause**: Background script communication issue
**Fix**:
1. Check browser console for error messages
2. Verify permissions in manifest.json
3. Ensure background.js is loading properly

### Issue 3: Domain Filtering Too Restrictive
**Cause**: Enhanced domain filtering blocking legitimate subdomains
**Fix**:
1. Check console logs for domain filtering messages
2. Verify subdomain format (should be `sub.domain.com`)
3. Adjust filtering logic if needed

### Issue 4: Findings Not Displaying
**Cause**: Storage format mismatch or parsing issue
**Fix**:
1. Force rescan using the rescan button
2. Check browser storage (DevTools > Application > Storage)
3. Verify findings format matches expected structure

## 📁 File Structure Verification

Ensure these files exist:

```
src/popup/
├── popup-modern.html     ✅ Modern HTML structure
├── popup-modern.css      ✅ Modern stylesheet  
├── popup.js             ✅ Enhanced JavaScript
├── popup.html           📁 Original (fallback)
└── popup.css            📁 Original (fallback)
```

## 🧪 Testing Workflow

### 1. Load Extension:
```bash
1. Open chrome://extensions/
2. Enable "Developer mode"  
3. Click "Load unpacked"
4. Select JSRecon-Buddy-Advanced folder
```

### 2. Test Modern UI:
```bash
1. Navigate to any website (e.g., example.com)
2. Click H4mzaX extension icon
3. Verify modern gradient design appears
4. Toggle extension on/off to test states
```

### 3. Test Domain Filtering:
```bash
1. Open DevTools console
2. Click "Open Overlay" 
3. Check console for domain filtering logs
4. Verify only same-domain resources are fetched
```

### 4. Test Findings Display:
```bash
1. Scan a page with potential secrets
2. Check passive findings in popup
3. Use rescan button to force refresh
4. Export findings to verify data format
```

## 🛠️ Advanced Debugging

### Enable Verbose Logging:
Add to background.js for detailed logs:
```javascript
console.log('[H4mzaX DEBUG]', message);
```

### Storage Inspection:
```javascript
// In DevTools console:
chrome.storage.local.get(null, console.log);
chrome.storage.sync.get(null, console.log);
```

### Performance Monitoring:
Check for:
- Memory usage in Task Manager
- CPU usage during scanning
- Network requests in DevTools

## 📊 Expected Behavior

### ✅ Working Correctly:
- Modern gradient UI loads immediately
- Toggle switch animates smoothly
- Domain filtering logs show in console
- Findings display with modern card design
- Export functionality works
- Rescan button appears after scanning

### ❌ Needs Investigation:
- Old-style UI appears
- Toggle switch doesn't respond
- No domain filtering logs
- Findings don't display
- Extension errors in console
- Performance issues during scanning

---

## 🚀 Quick Recovery

If extension is completely broken:

1. **Reset Extension:**
   ```bash
   1. Remove from chrome://extensions/
   2. Clear all browser cache
   3. Restart browser
   4. Re-install extension
   ```

2. **Verify Files:**
   ```bash
   ls -la src/popup/popup-modern.*
   # Should show: popup-modern.html, popup-modern.css
   ```

3. **Check Manifest:**
   ```bash
   grep "popup-modern.html" manifest.json
   # Should show: "default_popup": "src/popup/popup-modern.html"
   ```

---

**Need Help?** Check the browser console first - most issues will show error messages there.